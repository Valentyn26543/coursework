import { ChatType } from '@prisma/client';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  Length,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateChatDto {
  @ApiProperty({ enum: ChatType, example: ChatType.DIRECT })
  @IsEnum(ChatType)
  type!: ChatType;

  @ApiPropertyOptional({ example: 'Team Polyglot', description: 'Required for GROUP' })
  @IsOptional()
  @IsString()
  @Length(1, 100)
  name?: string;

  @ApiProperty({
    type: [String],
    description: 'User IDs of other members (self is added automatically)',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @IsUUID('4', { each: true })
  memberIds!: string[];
}
