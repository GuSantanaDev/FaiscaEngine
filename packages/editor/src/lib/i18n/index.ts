import { en } from './en';
import { ptBR, type MessageKey } from './pt-BR';

export type Locale = 'pt-BR' | 'en';

export const messages = {
  'pt-BR': ptBR,
  en,
} satisfies Record<Locale, Record<MessageKey, string>>;

export type { MessageKey };

export function detectLocale(languages: readonly string[]): Locale {
  for (const language of languages) {
    const normalized = language.toLowerCase();

    if (normalized === 'pt' || normalized.startsWith('pt-')) {
      return 'pt-BR';
    }

    if (normalized === 'en' || normalized.startsWith('en-')) {
      return 'en';
    }
  }

  return 'en';
}
