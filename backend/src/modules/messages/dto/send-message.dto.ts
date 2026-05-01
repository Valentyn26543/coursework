import { IsOptional, IsString, IsUUID, Length } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SendMessageDto {
  @ApiProperty({ example: 'Привіт!', minLength: 1, maxLength: 4000 })
  @IsString()
  @Length(1, 4000)
  content!: string;

  @ApiPropertyOptional({
    example: 'uk',
    description: "Override sender's primary language for this message",
  })
  @IsOptional()
  @IsString()
  @Length(2, 10)
  sourceLanguage?: string;

  @ApiPropertyOptional({
    description: 'ID of message being replied to (must be in the same chat)',
  })
  @IsOptional()
  @IsUUID('4')
  parentId?: string;
}
