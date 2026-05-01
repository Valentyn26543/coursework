import { HttpService } from '@nestjs/axios';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { TranslationProvider } from './translation.provider';

interface LibreTranslateResponse {
  translatedText: string;
}

interface LibreDetectResponse {
  language: string;
  confidence: number;
}

@Injectable()
export class LibreTranslateProvider implements TranslationProvider {
  readonly name = 'libre';

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {}

  async translate(text: string, source: string, target: string): Promise<string> {
    const url = `${this.baseUrl()}/translate`;
    try {
      const { data } = await firstValueFrom(
        this.http.post<LibreTranslateResponse>(
          url,
          {
            q: text,
            source: source || 'auto',
            target,
            format: 'text',
            api_key: this.apiKey(),
          },
          { timeout: 8000 },
        ),
      );
      return data.translatedText;
    } catch (err) {
      throw new ServiceUnavailableException(
        `Translation failed: ${errorMessage(err)}`,
      );
    }
  }

  async detect(text: string): Promise<string> {
    const url = `${this.baseUrl()}/detect`;
    try {
      const { data } = await firstValueFrom(
        this.http.post<LibreDetectResponse[]>(
          url,
          { q: text, api_key: this.apiKey() },
          { timeout: 5000 },
        ),
      );
      const top = Array.isArray(data) && data.length > 0 ? data[0] : null;
      return top?.language ?? 'en';
    } catch {
      return 'en';
    }
  }

  private baseUrl(): string {
    return this.config.getOrThrow<string>('LIBRE_TRANSLATE_URL').replace(/\/$/, '');
  }

  private apiKey(): string {
    return this.config.get<string>('LIBRE_TRANSLATE_API_KEY') ?? '';
  }
}

function errorMessage(err: unknown): string {
  if (err && typeof err === 'object' && 'message' in err) {
    return String((err as { message: unknown }).message);
  }
  return 'unknown error';
}
