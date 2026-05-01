import { IsEnum, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { FeedbackRating } from '@prisma/client';

export class TranslationFeedbackDto {
  @ApiProperty({
    enum: FeedbackRating,
    description: 'Pass null to retract previous rating',
    nullable: true,
  })
  @IsOptional()
  @IsEnum(FeedbackRating)
  rating?: FeedbackRating | null;
}
