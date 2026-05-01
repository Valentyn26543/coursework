export const TRANSLATION_PROVIDER = Symbol('TRANSLATION_PROVIDER');

export interface TranslationProvider {
  readonly name: string;
  translate(text: string, source: string, target: string): Promise<string>;
  detect(text: string): Promise<string>;
}
