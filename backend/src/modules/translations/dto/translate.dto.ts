import { IsOptional, IsString, Length } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class TranslateMessageDto {
  @ApiPropertyOptional({
    example: 'uk',
    description: "Defaults to caller's primary language",
  })
  @IsOptional()
  @IsString()
  @Length(2, 10)
  targetLanguage?: string;
}
