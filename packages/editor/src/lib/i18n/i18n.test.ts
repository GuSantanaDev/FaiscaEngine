import { describe, expect, it } from 'vitest';

import { en } from './en';
import { detectLocale, messages } from './index';
import { ptBR } from './pt-BR';

const catalogs = { 'pt-BR': ptBR, en } as const;

describe('i18n catalogs', () => {
  it('has the same keys in both locales', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(ptBR).sort());
  });

  it('has no empty messages', () => {
    for (const [locale, catalog] of Object.entries(catalogs)) {
      for (const [key, value] of Object.entries(catalog)) {
        expect(value.trim(), `${locale}:${key}`).not.toBe('');
      }
    }
  });

  it('exposes every message through the locale map', () => {
    expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages['pt-BR']).sort());
  });
});

describe('detectLocale', () => {
  it('prefers Portuguese when it appears first', () => {
    expect(detectLocale(['pt-BR', 'en-US'])).toBe('pt-BR');
  });

  it('accepts language variants', () => {
    expect(detectLocale(['en-GB', 'pt-BR'])).toBe('en');
    expect(detectLocale(['pt-PT'])).toBe('pt-BR');
  });

  it('falls back to English', () => {
    expect(detectLocale(['fr-FR', 'de-DE'])).toBe('en');
    expect(detectLocale([])).toBe('en');
  });
});
