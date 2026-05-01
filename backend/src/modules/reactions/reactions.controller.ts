import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ReactionsService } from './reactions.service';
import { ToggleReactionDto } from './dto/toggle-reaction.dto';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { RealtimeEventsService } from '../realtime-events/realtime-events.service';

@ApiTags('reactions')
@ApiBearerAuth('bearer')
@Controller('messages/:id/reactions')
export class ReactionsController {
  constructor(
    private readonly reactions: ReactionsService,
    private readonly realtime: RealtimeEventsService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  async add(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) messageId: string,
    @Body() dto: ToggleReactionDto,
  ) {
    const delta = await this.reactions.add(user.id, messageId, dto.emoji);
    this.realtime.emitToChat(delta.chatId, 'reaction:updated', {
      messageId: delta.messageId,
      reactions: delta.reactions,
      change: { type: 'add', userId: delta.userId, emoji: delta.emoji },
    });
    return { messageId: delta.messageId, reactions: delta.reactions };
  }

  @Delete()
  @HttpCode(HttpStatus.OK)
  async remove(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) messageId: string,
    @Body() dto: ToggleReactionDto,
  ) {
    const delta = await this.reactions.remove(user.id, messageId, dto.emoji);
    this.realtime.emitToChat(delta.chatId, 'reaction:updated', {
      messageId: delta.messageId,
      reactions: delta.reactions,
      change: { type: 'remove', userId: delta.userId, emoji: delta.emoji },
    });
    return { messageId: delta.messageId, reactions: delta.reactions };
  }
}
