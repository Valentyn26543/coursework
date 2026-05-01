import { Body, Controller, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { TranslationsService } from './translations.service';
import { TranslateMessageDto } from './dto/translate.dto';
import { TranslationFeedbackDto } from './dto/feedback.dto';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { RealtimeEventsService } from '../realtime-events/realtime-events.service';

@ApiTags('translations')
@ApiBearerAuth('bearer')
@Controller()
export class TranslationsController {
  constructor(
    private readonly translations: TranslationsService,
    private readonly realtime: RealtimeEventsService,
  ) {}

  @ApiOperation({
    summary: 'Translate a message to target language (defaults to caller primary). Cached per (message, language).',
  })
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Post('messages/:id/translate')
  translate(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: TranslateMessageDto,
  ) {
    return this.translations.translateMessage(user.id, id, dto.targetLanguage);
  }

  @ApiOperation({
    summary: 'Submit thumbs up/down on a cached translation. Pass `rating: null` to retract.',
  })
  @Post('translations/:id/feedback')
  async setFeedback(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) translationId: string,
    @Body() dto: TranslationFeedbackDto,
  ) {
    const result = await this.translations.setFeedback(
      user.id,
      translationId,
      dto.rating ?? null,
    );
    this.realtime.emitToChat(result.chatId, 'translation:feedback', {
      translationId: result.translationId,
      messageId: result.messageId,
      upvotes: result.upvotes,
      downvotes: result.downvotes,
    });
    return result;
  }
}
