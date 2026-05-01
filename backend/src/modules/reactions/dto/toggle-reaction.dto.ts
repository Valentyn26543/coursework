import { IsString, Length, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ToggleReactionDto {
  @ApiProperty({ example: '👍' })
  @IsString()
  @Length(1, 16)
  // restrict to safe single graphemes / short strings; emoji are 1-4 code points typically
  @Matches(/^[^\s]{1,16}$/u, { message: 'emoji must be a non-whitespace short string' })
  emoji!: string;
}
