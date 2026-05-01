import { Module } from '@nestjs/common';
import { ChatGateway } from './chat.gateway';
import { PresenceService } from './presence.service';
import { WsJwtGuard } from '../../common/guards/ws-jwt.guard';
import { AuthModule } from '../auth/auth.module';
import { ChatsModule } from '../chats/chats.module';
import { MessagesModule } from '../messages/messages.module';

@Module({
  imports: [AuthModule, ChatsModule, MessagesModule],
  providers: [ChatGateway, PresenceService, WsJwtGuard],
  exports: [PresenceService],
})
export class RealtimeModule {}
