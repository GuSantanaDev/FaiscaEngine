export const ptBR = {
  'app.title': 'Faísca',
  'app.tagline': 'Engine 2D com programação em blocos',
  'app.version': 'Versão',
  'phase.badge': 'Fase 0 — Fundação',
  'phase.title': 'A base está sendo construída',
  'phase.description':
    'Monorepo, CI, decisões de arquitetura e o shell do editor. O runtime de jogo ainda não faz parte desta fase.',
  'status.works': 'O que já existe',
  'status.works.monorepo': 'Monorepo pnpm com TypeScript estrito',
  'status.works.ci': 'CI configurada para Windows e Linux',
  'status.works.i18n': 'Interface em português e inglês',
  'status.works.a11y': 'Navegação por teclado e layout acessível',
  'status.next': 'Próximo passo',
  'status.next.description': 'Loop, ECS e renderização WebGL2 na Fase 1.',
  'language.label': 'Idioma',
  'footer.license': 'Código aberto sob a licença MIT.',
  'footer.privacy': 'Sem telemetria. Sem conta obrigatória.',
  'a11y.skip': 'Pular para o conteúdo',
} as const;

export type MessageKey = keyof typeof ptBR;
