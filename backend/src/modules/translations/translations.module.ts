import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TranslationsController } from './translations.controller';
import { TranslationsService } from './translations.service';
import { LibreTranslateProvider } from './providers/libre-translate.provider';
import { TRANSLATION_PROVIDER } from './providers/translation.provider';

@Module({
  imports: [HttpModule],
  controllers: [TranslationsController],
  providers: [
    TranslationsService,
    LibreTranslateProvider,
    { provide: TRANSLATION_PROVIDER, useExisting: LibreTranslateProvider },
  ],
  exports: [TranslationsService],
})
export class TranslationsModule {}
