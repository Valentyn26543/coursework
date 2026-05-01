import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { FeedbackRating, MemberRole, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { ChatsService } from '../chats/chats.service';
import { SendMessageDto } from './dto/send-message.dto';
import { EditMessageDto } from './dto/edit-message.dto';

const MESSAGE_INCLUDE = {
  sender: { select: { id: true, username: true, avatarUrl: true } },
  parent: {
    select: {
      id: true,
      content: true,
      sourceLanguage: true,
      deletedAt: true,
      sender: { select: { id: true, username: true } },
    },
  },
  translations: {
    include: {
      feedback: { select: { userId: true, rating: true } },
    },
  },
  reactions: {
    select: { id: true, emoji: true, userId: true, createdAt: true },
  },
  deliveries: {
    select: { userId: true, deliveredAt: true },
  },
} satisfies Prisma.MessageInclude;

type RawMessage = Prisma.MessageGetPayload<{ include: typeof MESSAGE_INCLUDE }>;

export interface ReactionGroup {
  emoji: string;
  count: number;
  userIds: string[];
  mine: boolean;
}

export interface TranslationDto {
  id: string;
  messageId: string;
  targetLanguage: string;
  translatedContent: string;
  provider: string;
  createdAt: Date;
  upvotes: number;
  downvotes: number;
  myRating: FeedbackRating | null;
}

export interface MessageDto {
  id: string;
  chatId: string;
  senderId: string | null;
  parentId: string | null;
  content: string;
  sourceLanguage: string;
  createdAt: Date;
  updatedAt: Date;
  editedAt: Date | null;
  deletedAt: Date | null;
  sender: { id: string; username: string; avatarUrl: string | null } | null;
  parent: {
    id: string;
    content: string;
    sourceLanguage: string;
    deletedAt: Date | null;
    sender: { id: string; username: string } | null;
  } | null;
  translations: TranslationDto[];
  reactions: ReactionGroup[];
  deliveredTo: string[];
  readBy: string[];
}

interface PageCursor {
  createdAt: string;
  id: string;
}

@Injectable()
export class MessagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly chats: ChatsService,
  ) {}

  async list(
    userId: string,
    chatId: string,
    cursor?: string,
    rawLimit?: number,
  ): Promise<{ items: MessageDto[]; nextCursor: string | null }> {
    await this.chats.assertMembership(userId, chatId);

    const limit = Number.isFinite(rawLimit) && (rawLimit as number) > 0 ? (rawLimit as number) : 50;
    const take = Math.min(Math.max(limit, 1), 100);
    const where: Prisma.MessageWhereInput = { chatId };

    if (cursor) {
      const decoded = decodeCursor(cursor);
      if (decoded) {
        where.OR = [
          { createdAt: { lt: new Date(decoded.createdAt) } },
          {
            createdAt: new Date(decoded.createdAt),
            id: { lt: decoded.id },
          },
        ];
      }
    }

    const rows = await this.prisma.message.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: take + 1,
      include: MESSAGE_INCLUDE,
    });

    const hasMore = rows.length > take;
    const items = hasMore ? rows.slice(0, take) : rows;
    const tail = items[items.length - 1];
    const nextCursor =
      hasMore && tail
        ? encodeCursor({ createdAt: tail.createdAt.toISOString(), id: tail.id })
        : null;

    const enriched = await this.enrichMany(chatId, items, userId);
    return { items: enriched, nextCursor };
  }

  async search(
    userId: string,
    chatId: string,
    query: string,
    cursor?: string,
    rawLimit?: number,
  ): Promise<{ items: MessageDto[]; nextCursor: string | null }> {
    await this.chats.assertMembership(userId, chatId);
    const q = query.trim();
    if (!q) return { items: [], nextCursor: null };

    const limit = Number.isFinite(rawLimit) && (rawLimit as number) > 0 ? (rawLimit as number) : 30;
    const take = Math.min(Math.max(limit, 1), 50);

    const where: Prisma.MessageWhereInput = {
      chatId,
      deletedAt: null,
      content: { contains: q, mode: 'insensitive' },
    };

    if (cursor) {
      const decoded = decodeCursor(cursor);
      if (decoded) {
        where.OR = [
          { createdAt: { lt: new Date(decoded.createdAt) } },
          {
            createdAt: new Date(decoded.createdAt),
            id: { lt: decoded.id },
          },
        ];
      }
    }

    const rows = await this.prisma.message.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: take + 1,
      include: MESSAGE_INCLUDE,
    });

    const hasMore = rows.length > take;
    const items = hasMore ? rows.slice(0, take) : rows;
    const tail = items[items.length - 1];
    const nextCursor =
      hasMore && tail
        ? encodeCursor({ createdAt: tail.createdAt.toISOString(), id: tail.id })
        : null;

    return { items: await this.enrichMany(chatId, items, userId), nextCursor };
  }

  async create(
    userId: string,
    chatId: string,
    dto: SendMessageDto,
    senderPrimaryLanguage: string,
  ): Promise<MessageDto> {
    await this.chats.assertMembership(userId, chatId);

    if (dto.parentId) {
      const parent = await this.prisma.message.findUnique({
        where: { id: dto.parentId },
        select: { chatId: true, deletedAt: true },
      });
      if (!parent || parent.chatId !== chatId) {
        throw new BadRequestException('Parent message not in this chat');
      }
      if (parent.deletedAt) {
        throw new BadRequestException('Cannot reply to a deleted message');
      }
    }

    const [message] = await this.prisma.$transaction([
      this.prisma.message.create({
        data: {
          chatId,
          senderId: userId,
          parentId: dto.parentId ?? null,
          content: dto.content,
          sourceLanguage: dto.sourceLanguage ?? senderPrimaryLanguage,
        },
        include: MESSAGE_INCLUDE,
      }),
      this.prisma.chat.update({
        where: { id: chatId },
        data: { updatedAt: new Date() },
      }),
    ]);

    return this.enrich(chatId, message, userId);
  }

  async edit(
    userId: string,
    chatId: string,
    messageId: string,
    dto: EditMessageDto,
  ): Promise<MessageDto> {
    await this.chats.assertMembership(userId, chatId);
    const existing = await this.prisma.message.findUnique({
      where: { id: messageId },
      select: { senderId: true, chatId: true, deletedAt: true },
    });
    if (!existing || existing.chatId !== chatId) {
      throw new NotFoundException('Message not found');
    }
    if (existing.deletedAt) {
      throw new BadRequestException('Cannot edit a deleted message');
    }
    if (existing.senderId !== userId) {
      throw new ForbiddenException('Only the sender can edit this message');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      // Content changed → invalidate cached translations
      await tx.translation.deleteMany({ where: { messageId } });
      return tx.message.update({
        where: { id: messageId },
        data: {
          content: dto.content,
          editedAt: new Date(),
        },
        include: MESSAGE_INCLUDE,
      });
    });

    return this.enrich(chatId, updated, userId);
  }

  async softDelete(
    userId: string,
    chatId: string,
    messageId: string,
  ): Promise<{ id: string; chatId: string; deletedAt: Date }> {
    const member = await this.chats.assertMembership(userId, chatId);
    const existing = await this.prisma.message.findUnique({
      where: { id: messageId },
      select: { senderId: true, chatId: true, deletedAt: true },
    });
    if (!existing || existing.chatId !== chatId) {
      throw new NotFoundException('Message not found');
    }
    if (existing.deletedAt) {
      return { id: messageId, chatId, deletedAt: existing.deletedAt };
    }

    const isSender = existing.senderId === userId;
    const isPrivileged = member.role === MemberRole.OWNER || member.role === MemberRole.ADMIN;
    if (!isSender && !isPrivileged) {
      throw new ForbiddenException('Only the sender or chat admins can delete');
    }

    const deletedAt = new Date();
    await this.prisma.message.update({
      where: { id: messageId },
      data: { deletedAt },
    });
    return { id: messageId, chatId, deletedAt };
  }

  async recordDelivery(
    userId: string,
    chatId: string,
    messageId: string,
  ): Promise<{ created: boolean }> {
    const message = await this.prisma.message.findUnique({
      where: { id: messageId },
      select: { chatId: true, senderId: true },
    });
    if (!message || message.chatId !== chatId) return { created: false };
    if (message.senderId === userId) return { created: false };

    try {
      await this.prisma.messageDelivery.create({
        data: { messageId, userId },
      });
      return { created: true };
    } catch {
      return { created: false };
    }
  }

  async bulkRecordDeliveriesForUser(
    userId: string,
    chatId: string,
  ): Promise<string[]> {
    // Find messages in this chat NOT yet delivered to this user, excluding ones the user sent.
    const pending = await this.prisma.message.findMany({
      where: {
        chatId,
        deletedAt: null,
        senderId: { not: userId },
        deliveries: { none: { userId } },
      },
      select: { id: true },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    if (pending.length === 0) return [];

    await this.prisma.messageDelivery.createMany({
      data: pending.map((m) => ({ messageId: m.id, userId })),
      skipDuplicates: true,
    });
    return pending.map((m) => m.id);
  }

  async getEnriched(
    userId: string,
    chatId: string,
    messageId: string,
  ): Promise<MessageDto> {
    await this.chats.assertMembership(userId, chatId);
    const message = await this.prisma.message.findUnique({
      where: { id: messageId },
      include: MESSAGE_INCLUDE,
    });
    if (!message || message.chatId !== chatId) {
      throw new NotFoundException('Message not found');
    }
    return this.enrich(chatId, message, userId);
  }

  private async enrichMany(
    chatId: string,
    rows: RawMessage[],
    viewerId: string,
  ): Promise<MessageDto[]> {
    if (rows.length === 0) return [];
    const cutoffByUserId = await this.fetchReadCutoffs(chatId);
    return rows.map((m) => this.toDto(m, viewerId, cutoffByUserId));
  }

  private async enrich(
    chatId: string,
    raw: RawMessage,
    viewerId: string,
  ): Promise<MessageDto> {
    const cutoffByUserId = await this.fetchReadCutoffs(chatId);
    return this.toDto(raw, viewerId, cutoffByUserId);
  }

  private async fetchReadCutoffs(chatId: string): Promise<Map<string, Date>> {
    const members = await this.prisma.chatMember.findMany({
      where: { chatId },
      select: {
        userId: true,
        lastReadMessage: { select: { createdAt: true } },
      },
    });
    const map = new Map<string, Date>();
    for (const m of members) {
      if (m.lastReadMessage) map.set(m.userId, m.lastReadMessage.createdAt);
    }
    return map;
  }

  private toDto(
    m: RawMessage,
    viewerId: string,
    cutoffByUserId: Map<string, Date>,
  ): MessageDto {
    const reactions = groupReactions(m.reactions, viewerId);
    const translations: TranslationDto[] = m.translations.map((t) => {
      let upvotes = 0;
      let downvotes = 0;
      let myRating: FeedbackRating | null = null;
      for (const f of t.feedback) {
        if (f.rating === FeedbackRating.UP) upvotes++;
        else downvotes++;
        if (f.userId === viewerId) myRating = f.rating;
      }
      return {
        id: t.id,
        messageId: t.messageId,
        targetLanguage: t.targetLanguage,
        translatedContent: t.translatedContent,
        provider: t.provider,
        createdAt: t.createdAt,
        upvotes,
        downvotes,
        myRating,
      };
    });

    const deliveredTo = m.deliveries.map((d) => d.userId);

    const readBy: string[] = [];
    for (const [userId, cutoff] of cutoffByUserId) {
      if (cutoff.getTime() >= m.createdAt.getTime()) readBy.push(userId);
    }

    const isDeleted = !!m.deletedAt;

    return {
      id: m.id,
      chatId: m.chatId,
      senderId: m.senderId,
      parentId: m.parentId,
      content: isDeleted ? '' : m.content,
      sourceLanguage: m.sourceLanguage,
      createdAt: m.createdAt,
      updatedAt: m.updatedAt,
      editedAt: m.editedAt,
      deletedAt: m.deletedAt,
      sender: m.sender,
      parent: m.parent
        ? {
            id: m.parent.id,
            content: m.parent.deletedAt ? '' : m.parent.content,
            sourceLanguage: m.parent.sourceLanguage,
            deletedAt: m.parent.deletedAt,
            sender: m.parent.sender,
          }
        : null,
      translations: isDeleted ? [] : translations,
      reactions: isDeleted ? [] : reactions,
      deliveredTo,
      readBy,
    };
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

function encodeCursor(c: PageCursor): string {
  return Buffer.from(JSON.stringify(c)).toString('base64url');
}

function decodeCursor(raw: string): PageCursor | null {
  try {
    const parsed = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'));
    if (parsed?.createdAt && parsed?.id) return parsed as PageCursor;
    return null;
  } catch {
    return null;
  }
}
