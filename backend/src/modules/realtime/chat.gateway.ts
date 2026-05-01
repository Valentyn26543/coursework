import { Logger, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { Server } from 'socket.io';
import { WsJwtGuard, AuthedSocket } from '../../common/guards/ws-jwt.guard';
import { ChatsService } from '../chats/chats.service';
import { MessagesService } from '../messages/messages.service';
import { PresenceService } from './presence.service';
import { RealtimeEventsService } from '../realtime-events/realtime-events.service';
import { SendMessageDto } from '../messages/dto/send-message.dto';
import { IsOptional, IsString, IsUUID } from 'class-validator';

class RoomPayload {
  @IsUUID('4')
  chatId!: string;
}

class SendViaWsDto extends RoomPayload {
  @IsString()
  content!: string;

  @IsOptional()
  @IsUUID('4')
  parentId?: string;
}

@WebSocketGateway({
  namespace: '/chat',
  cors: { origin: true, credentials: true },
})
@UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
export class ChatGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer() server!: Server;
  private readonly logger = new Logger(ChatGateway.name);

  constructor(
    private readonly wsGuard: WsJwtGuard,
    private readonly chats: ChatsService,
    private readonly messages: MessagesService,
    private readonly presence: PresenceService,
    private readonly events: RealtimeEventsService,
    _config: ConfigService,
  ) {}

  afterInit(server: Server) {
    this.events.setServer(server);
  }

  async handleConnection(socket: AuthedSocket) {
    const session = await this.wsGuard.verify(socket);
    if (!session) {
      socket.emit('auth:error', { message: 'Invalid token' });
      socket.disconnect(true);
      return;
    }
    socket.data = session;

    socket.join(`user:${session.userId}`);
    const memberships = await this.chats.listForUser(session.userId);
    for (const chat of memberships) {
      socket.join(`chat:${chat.id}`);
    }

    const cameOnline = this.presence.register(session.userId, socket.id);
    if (cameOnline) {
      for (const chat of memberships) {
        this.server.to(`chat:${chat.id}`).emit('presence:update', {
          userId: session.userId,
          status: 'online',
        });
      }
    }

    // Bulk-mark previously-undelivered messages as delivered to this user.
    for (const chat of memberships) {
      const newlyDelivered = await this.messages.bulkRecordDeliveriesForUser(
        session.userId,
        chat.id,
      );
      if (newlyDelivered.length > 0) {
        this.server.to(`chat:${chat.id}`).emit('message:delivered', {
          chatId: chat.id,
          userId: session.userId,
          messageIds: newlyDelivered,
          deliveredAt: new Date(),
        });
      }
    }

    socket.emit('auth:ok', { userId: session.userId });
  }

  async handleDisconnect(socket: AuthedSocket) {
    const userId = socket.data?.userId;
    if (!userId) return;
    const wentOffline = await this.presence.unregister(userId, socket.id);
    if (wentOffline) {
      const memberships = await this.chats.listForUser(userId);
      const lastSeenAt = new Date();
      for (const chat of memberships) {
        this.server.to(`chat:${chat.id}`).emit('presence:update', {
          userId,
          status: 'offline',
          lastSeenAt,
        });
      }
    }
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('chat:join')
  handleJoin(
    @ConnectedSocket() socket: AuthedSocket,
    @MessageBody() payload: RoomPayload,
  ) {
    socket.join(`chat:${payload.chatId}`);
    return { joined: payload.chatId };
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('chat:leave')
  handleLeave(
    @ConnectedSocket() socket: AuthedSocket,
    @MessageBody() payload: RoomPayload,
  ) {
    socket.leave(`chat:${payload.chatId}`);
    return { left: payload.chatId };
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('message:send')
  async handleSend(
    @ConnectedSocket() socket: AuthedSocket,
    @MessageBody() payload: SendViaWsDto,
  ) {
    const { userId, primaryLanguage } = socket.data;
    const dto: SendMessageDto = { content: payload.content };
    if (payload.parentId) dto.parentId = payload.parentId;
    try {
      const message = await this.messages.create(
        userId,
        payload.chatId,
        dto,
        primaryLanguage,
      );
      this.server.to(`chat:${payload.chatId}`).emit('message:new', message);

      // Record deliveries for currently-connected members of this chat (excluding sender)
      await this.recordImmediateDeliveries(payload.chatId, message.id, userId);

      return { ok: true, message };
    } catch (err) {
      this.logger.error(`message:send failed ${(err as Error).message}`);
      throw new WsException((err as Error).message);
    }
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('typing:start')
  handleTypingStart(
    @ConnectedSocket() socket: AuthedSocket,
    @MessageBody() payload: RoomPayload,
  ) {
    socket.to(`chat:${payload.chatId}`).emit('typing:update', {
      chatId: payload.chatId,
      userId: socket.data.userId,
      isTyping: true,
    });
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('typing:stop')
  handleTypingStop(
    @ConnectedSocket() socket: AuthedSocket,
    @MessageBody() payload: RoomPayload,
  ) {
    socket.to(`chat:${payload.chatId}`).emit('typing:update', {
      chatId: payload.chatId,
      userId: socket.data.userId,
      isTyping: false,
    });
  }

  private async recordImmediateDeliveries(
    chatId: string,
    messageId: string,
    senderId: string,
  ) {
    const sockets = await this.server.in(`chat:${chatId}`).fetchSockets();
    const recipients = new Set<string>();
    for (const s of sockets) {
      const data = s.data as { userId?: string } | undefined;
      const uid = data?.userId;
      if (uid && uid !== senderId) recipients.add(uid);
    }
    for (const userId of recipients) {
      const { created } = await this.messages.recordDelivery(
        userId,
        chatId,
        messageId,
      );
      if (created) {
        this.server.to(`chat:${chatId}`).emit('message:delivered', {
          chatId,
          userId,
          messageIds: [messageId],
          deliveredAt: new Date(),
        });
      }
    }
  }
}
