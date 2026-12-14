import type { MessageKey } from './pt-BR';

export const en = {
  'app.title': 'Faísca',
  'app.tagline': 'A 2D game engine with visual block programming',
  'app.version': 'Version',
  'phase.badge': 'Phase 0 — Foundation',
  'phase.title': 'The foundation is being built',
  'phase.description':
    'Monorepo, CI, architecture decisions and the editor shell. The game runtime is not part of this phase yet.',
  'status.works': 'What already exists',
  'status.works.monorepo': 'pnpm monorepo with strict TypeScript',
  'status.works.ci': 'CI configured for Windows and Linux',
  'status.works.i18n': 'Interface in Portuguese and English',
  'status.works.a11y': 'Keyboard navigation and accessible layout',
  'status.next': 'Next step',
  'status.next.description': 'Loop, ECS and WebGL2 rendering in Phase 1.',
  'language.label': 'Language',
  'footer.license': 'Open source under the MIT license.',
  'footer.privacy': 'No telemetry. No mandatory account.',
  'a11y.skip': 'Skip to content',
} satisfies Record<MessageKey, string>;
