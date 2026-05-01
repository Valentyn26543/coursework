import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ChatType, MemberRole, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateChatDto } from './dto/create-chat.dto';
import { MarkReadDto } from './dto/mark-read.dto';

const CHAT_INCLUDE = {
  members: {
    include: {
      user: {
        select: { id: true, username: true, avatarUrl: true, primaryLanguage: true },
      },
    },
  },
} satisfies Prisma.ChatInclude;

@Injectable()
export class ChatsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateChatDto) {
    const memberIds = Array.from(new Set([userId, ...dto.memberIds]));

    if (dto.type === ChatType.DIRECT) {
      if (memberIds.length !== 2) {
        throw new BadRequestException('Direct chat requires exactly 2 members');
      }
      const existing = await this.findDirectBetween(memberIds[0], memberIds[1]);
      if (existing) return existing;
    } else if (!dto.name?.trim()) {
      throw new BadRequestException('Group chat requires a name');
    }

    return this.prisma.chat.create({
      data: {
        type: dto.type,
        name: dto.type === ChatType.GROUP ? dto.name! : null,
        createdById: userId,
        members: {
          create: memberIds.map((id) => ({
            userId: id,
            role: id === userId ? MemberRole.OWNER : MemberRole.MEMBER,
          })),
        },
      },
      include: CHAT_INCLUDE,
    });
  }

  async listForUser(userId: string) {
    const chats = await this.prisma.chat.findMany({
      where: { members: { some: { userId } } },
      include: {
        ...CHAT_INCLUDE,
        messages: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: {
            sender: { select: { id: true, username: true, avatarUrl: true } },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    const selfMemberships = new Map(
      chats
        .flatMap((c) => c.members)
        .filter((m) => m.userId === userId)
        .map((m) => [m.chatId, m.lastReadMessageId] as const),
    );

    const unreadCounts = await Promise.all(
      chats.map(async (chat) => {
        const lastReadId = selfMemberships.get(chat.id);
        const where: Prisma.MessageWhereInput = {
          chatId: chat.id,
          senderId: { not: userId },
          deletedAt: null,
        };
        if (lastReadId) {
          const lastRead = await this.prisma.message.findUnique({
            where: { id: lastReadId },
            select: { createdAt: true },
          });
          if (lastRead) where.createdAt = { gt: lastRead.createdAt };
        }
        return [chat.id, await this.prisma.message.count({ where })] as const;
      }),
    );
    const unreadMap = new Map(unreadCounts);

    return chats.map((chat) => ({
      ...chat,
      lastMessage: chat.messages[0] ?? null,
      messages: undefined,
      unreadCount: unreadMap.get(chat.id) ?? 0,
    }));
  }

  async findById(userId: string, chatId: string) {
    const chat = await this.prisma.chat.findUnique({
      where: { id: chatId },
      include: CHAT_INCLUDE,
    });
    if (!chat) throw new NotFoundException('Chat not found');
    if (!chat.members.some((m) => m.userId === userId)) {
      throw new ForbiddenException('Not a member of this chat');
    }
    return chat;
  }

  async assertMembership(userId: string, chatId: string) {
    const member = await this.prisma.chatMember.findUnique({
      where: { chatId_userId: { chatId, userId } },
    });
    if (!member) throw new ForbiddenException('Not a member of this chat');
    return member;
  }

  async addMember(userId: string, chatId: string, newUserId: string) {
    const me = await this.assertMembership(userId, chatId);
    if (me.role === MemberRole.MEMBER) {
      throw new ForbiddenException('Only owners/admins can add members');
    }
    const chat = await this.prisma.chat.findUnique({ where: { id: chatId } });
    if (!chat) throw new NotFoundException();
    if (chat.type === ChatType.DIRECT) {
      throw new BadRequestException('Cannot add members to direct chats');
    }
    return this.prisma.chatMember.create({
      data: { chatId, userId: newUserId, role: MemberRole.MEMBER },
      include: {
        user: {
          select: { id: true, username: true, avatarUrl: true, primaryLanguage: true },
        },
      },
    });
  }

  async removeMember(userId: string, chatId: string, targetUserId: string) {
    const me = await this.assertMembership(userId, chatId);
    if (userId !== targetUserId && me.role === MemberRole.MEMBER) {
      throw new ForbiddenException();
    }
    await this.prisma.chatMember.delete({
      where: { chatId_userId: { chatId, userId: targetUserId } },
    });
  }

  async markRead(userId: string, chatId: string, dto: MarkReadDto) {
    await this.assertMembership(userId, chatId);
    return this.prisma.chatMember.update({
      where: { chatId_userId: { chatId, userId } },
      data: { lastReadMessageId: dto.lastMessageId },
    });
  }

  async listMemberUserIds(chatId: string): Promise<string[]> {
    const members = await this.prisma.chatMember.findMany({
      where: { chatId },
      select: { userId: true },
    });
    return members.map((m) => m.userId);
  }

  private async findDirectBetween(a: string, b: string) {
    const chats = await this.prisma.chat.findMany({
      where: {
        type: ChatType.DIRECT,
        AND: [
          { members: { some: { userId: a } } },
          { members: { some: { userId: b } } },
        ],
      },
      include: CHAT_INCLUDE,
    });
    return chats.find((c) => c.members.length === 2) ?? null;
  }
}
