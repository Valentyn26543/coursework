import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ChatsService } from '../chats/chats.service';
import type { ReactionGroup } from '../messages/messages.service';

interface ReactionDelta {
  messageId: string;
  chatId: string;
  emoji: string;
  userId: string;
  reactions: ReactionGroup[];
}

@Injectable()
export class ReactionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly chats: ChatsService,
  ) {}

  async add(userId: string, messageId: string, emoji: string): Promise<ReactionDelta> {
    const message = await this.findAccessibleMessage(userId, messageId);
    try {
      await this.prisma.messageReaction.create({
        data: { messageId, userId, emoji },
      });
    } catch (err: unknown) {
      const code = (err as { code?: string }).code;
      // unique violation = already reacted, treat as no-op
      if (code !== 'P2002') throw err;
    }
    return this.buildDelta(message.chatId, messageId, userId, emoji);
  }

  async remove(userId: string, messageId: string, emoji: string): Promise<ReactionDelta> {
    const message = await this.findAccessibleMessage(userId, messageId);
    await this.prisma.messageReaction.deleteMany({
      where: { messageId, userId, emoji },
    });
    return this.buildDelta(message.chatId, messageId, userId, emoji);
  }

  private async buildDelta(
    chatId: string,
    messageId: string,
    actingUserId: string,
    emoji: string,
  ): Promise<ReactionDelta> {
    const rows = await this.prisma.messageReaction.findMany({
      where: { messageId },
      select: { emoji: true, userId: true },
    });
    const grouped = groupReactions(rows, actingUserId);
    return { messageId, chatId, emoji, userId: actingUserId, reactions: grouped };
  }

  private async findAccessibleMessage(userId: string, messageId: string) {
    const message = await this.prisma.message.findUnique({
      where: { id: messageId },
      select: { id: true, chatId: true, deletedAt: true },
    });
    if (!message) throw new NotFoundException('Message not found');
    if (message.deletedAt) {
      throw new ForbiddenException('Cannot react to a deleted message');
    }
    await this.chats.assertMembership(userId, message.chatId);
    return message;
  }
}

function groupReactions(
  rows: { emoji: string; userId: string }[],
  viewerId: string,
): ReactionGroup[] {
  const map = new Map<string, ReactionGroup>();
  for (const r of rows) {
    let group = map.get(r.emoji);
    if (!group) {
      group = { emoji: r.emoji, count: 0, userIds: [], mine: false };
      map.set(r.emoji, group);
    }
    group.count++;
    group.userIds.push(r.userId);
    if (r.userId === viewerId) group.mine = true;
  }
  return Array.from(map.values()).sort((a, b) => b.count - a.count);
}
