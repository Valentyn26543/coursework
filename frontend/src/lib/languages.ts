export const LANGUAGES = [
  { code: 'en', label: 'English', country: 'gb' },
  { code: 'uk', label: 'Українська', country: 'ua' },
  { code: 'pl', label: 'Polski', country: 'pl' },
  { code: 'de', label: 'Deutsch', country: 'de' },
  { code: 'fr', label: 'Français', country: 'fr' },
  { code: 'es', label: 'Español', country: 'es' },
  { code: 'it', label: 'Italiano', country: 'it' },
  { code: 'ru', label: 'Русский', country: 'ru' },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]['code'];

export function languageCountry(code: string | null | undefined): string | null {
  if (!code) return null;
  return LANGUAGES.find((l) => l.code === code)?.country ?? null;
}

export function languageLabel(code: string | null | undefined): string {
  if (!code) return 'Unknown';
  return LANGUAGES.find((l) => l.code === code)?.label ?? code.toUpperCase();
}

const LANG_ACCENTS: Record<string, string> = {
  en: '#1E40AF',
  uk: '#FFD23F',
  pl: '#DC2626',
  de: '#B91C1C',
  fr: '#3B5BDB',
  es: '#F76707',
  it: '#16A34A',
  ru: '#9F1239',
};

export function languageAccent(code: string | null | undefined): string {
  if (!code) return '#6F6453';
  return LANG_ACCENTS[code] ?? '#6F6453';
}

const BCP47: Record<string, string> = {
  en: 'en-US',
  uk: 'uk-UA',
  pl: 'pl-PL',
  de: 'de-DE',
  fr: 'fr-FR',
  es: 'es-ES',
  it: 'it-IT',
  ru: 'ru-RU',
};

export function languageBcp47(code: string | null | undefined): string {
  if (!code) return 'en-US';
  return BCP47[code] ?? code;
}
