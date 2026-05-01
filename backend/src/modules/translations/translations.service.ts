import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { FeedbackRating } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  TRANSLATION_PROVIDER,
  TranslationProvider,
} from './providers/translation.provider';

export interface TranslateResult {
  messageId: string;
  translationId: string | null; // null when target == source (no row stored)
  sourceLanguage: string;
  targetLanguage: string;
  translatedContent: string;
  cached: boolean;
  upvotes: number;
  downvotes: number;
  myRating: FeedbackRating | null;
}

export interface FeedbackResult {
  translationId: string;
  messageId: string;
  chatId: string;
  upvotes: number;
  downvotes: number;
  myRating: FeedbackRating | null;
}

@Injectable()
export class TranslationsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(TRANSLATION_PROVIDER)
    private readonly provider: TranslationProvider,
  ) {}

  async translateMessage(
    requesterId: string,
    messageId: string,
    explicitTarget: string | undefined,
  ): Promise<TranslateResult> {
    const message = await this.prisma.message.findUnique({
      where: { id: messageId },
      include: {
        chat: {
          select: {
            members: { where: { userId: requesterId }, select: { userId: true } },
          },
        },
      },
    });
    if (!message) throw new NotFoundException('Message not found');
    if (message.chat.members.length === 0) {
      throw new ForbiddenException('Not a member of this chat');
    }

    let target = explicitTarget;
    if (!target) {
      const me = await this.prisma.user.findUnique({
        where: { id: requesterId },
        select: { primaryLanguage: true },
      });
      target = me?.primaryLanguage ?? 'en';
    }

    if (target === message.sourceLanguage) {
      return {
        messageId,
        translationId: null,
        sourceLanguage: message.sourceLanguage,
        targetLanguage: target,
        translatedContent: message.content,
        cached: true,
        upvotes: 0,
        downvotes: 0,
        myRating: null,
      };
    }

    const cached = await this.prisma.translation.findUnique({
      where: {
        messageId_targetLanguage: { messageId, targetLanguage: target },
      },
      include: {
        feedback: { select: { userId: true, rating: true } },
      },
    });
    if (cached) {
      const stats = aggregateFeedback(cached.feedback, requesterId);
      return {
        messageId,
        translationId: cached.id,
        sourceLanguage: message.sourceLanguage,
        targetLanguage: target,
        translatedContent: cached.translatedContent,
        cached: true,
        ...stats,
      };
    }

    const translated = await this.provider.translate(
      message.content,
      message.sourceLanguage,
      target,
    );

    const saved = await this.prisma.translation.upsert({
      where: {
        messageId_targetLanguage: { messageId, targetLanguage: target },
      },
      update: { translatedContent: translated, provider: this.provider.name },
      create: {
        messageId,
        targetLanguage: target,
        translatedContent: translated,
        provider: this.provider.name,
      },
    });

    return {
      messageId,
      translationId: saved.id,
      sourceLanguage: message.sourceLanguage,
      targetLanguage: target,
      translatedContent: translated,
      cached: false,
      upvotes: 0,
      downvotes: 0,
      myRating: null,
    };
  }

  async setFeedback(
    requesterId: string,
    translationId: string,
    rating: FeedbackRating | null | undefined,
  ): Promise<FeedbackResult> {
    const translation = await this.prisma.translation.findUnique({
      where: { id: translationId },
      include: {
        message: {
          select: {
            id: true,
            chatId: true,
            chat: {
              select: {
                members: {
                  where: { userId: requesterId },
                  select: { userId: true },
                },
              },
            },
          },
        },
      },
    });
    if (!translation) throw new NotFoundException('Translation not found');
    if (translation.message.chat.members.length === 0) {
      throw new ForbiddenException('Not a member of this chat');
    }

    if (rating == null) {
      await this.prisma.translationFeedback.deleteMany({
        where: { translationId, userId: requesterId },
      });
    } else {
      await this.prisma.translationFeedback.upsert({
        where: {
          translationId_userId: { translationId, userId: requesterId },
        },
        update: { rating },
        create: { translationId, userId: requesterId, rating },
      });
    }

    const all = await this.prisma.translationFeedback.findMany({
      where: { translationId },
      select: { userId: true, rating: true },
    });
    const stats = aggregateFeedback(all, requesterId);

    return {
      translationId,
      messageId: translation.message.id,
      chatId: translation.message.chatId,
      ...stats,
    };
  }
}

function aggregateFeedback(
  rows: { userId: string; rating: FeedbackRating }[],
  viewerId: string,
): { upvotes: number; downvotes: number; myRating: FeedbackRating | null } {
  let upvotes = 0;
  let downvotes = 0;
  let myRating: FeedbackRating | null = null;
  for (const f of rows) {
    if (f.rating === FeedbackRating.UP) upvotes++;
    else downvotes++;
    if (f.userId === viewerId) myRating = f.rating;
  }
  return { upvotes, downvotes, myRating };
}
