import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { MessagesService } from './messages.service';
import { SendMessageDto } from './dto/send-message.dto';
import { EditMessageDto } from './dto/edit-message.dto';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { RealtimeEventsService } from '../realtime-events/realtime-events.service';

@ApiTags('messages')
@ApiBearerAuth('bearer')
@Controller('chats/:chatId/messages')
export class MessagesController {
  constructor(
    private readonly messages: MessagesService,
    private readonly realtime: RealtimeEventsService,
  ) {}

  @ApiQuery({ name: 'cursor', required: false, description: 'Opaque keyset cursor from previous page' })
  @ApiQuery({ name: 'limit', required: false, example: 50 })
  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @Param('chatId', new ParseUUIDPipe({ version: '4' })) chatId: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: number,
  ) {
    return this.messages.list(user.id, chatId, cursor, limit);
  }

  @ApiOperation({ summary: 'Search messages within a chat by substring (case-insensitive)' })
  @ApiQuery({ name: 'q', required: true })
  @ApiQuery({ name: 'cursor', required: false })
  @ApiQuery({ name: 'limit', required: false, example: 30 })
  @Get('search')
  search(
    @CurrentUser() user: AuthUser,
    @Param('chatId', new ParseUUIDPipe({ version: '4' })) chatId: string,
    @Query('q') q: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: number,
  ) {
    return this.messages.search(user.id, chatId, q ?? '', cursor, limit);
  }

  @Post()
  async create(
    @CurrentUser() user: AuthUser,
    @Param('chatId', new ParseUUIDPipe({ version: '4' })) chatId: string,
    @Body() dto: SendMessageDto,
  ) {
    const message = await this.messages.create(user.id, chatId, dto, user.primaryLanguage);
    this.realtime.emitToChat(chatId, 'message:new', message);
    return message;
  }

  @Patch(':id')
  async edit(
    @CurrentUser() user: AuthUser,
    @Param('chatId', new ParseUUIDPipe({ version: '4' })) chatId: string,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: EditMessageDto,
  ) {
    const message = await this.messages.edit(user.id, chatId, id, dto);
    this.realtime.emitToChat(chatId, 'message:edited', message);
    return message;
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentUser() user: AuthUser,
    @Param('chatId', new ParseUUIDPipe({ version: '4' })) chatId: string,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    const result = await this.messages.softDelete(user.id, chatId, id);
    this.realtime.emitToChat(chatId, 'message:deleted', {
      id: result.id,
      chatId: result.chatId,
      deletedAt: result.deletedAt,
    });
  }
}
