# Faísca

Faísca é uma engine 2D de código aberto com programação em blocos, construída em
público e por fases. O objetivo é ser acessível para iniciantes, agradável para
equipes e honesta sobre o que suporta.

> **Status: Fase 0 concluída; Fase 1 em andamento.** O repositório tem o
> monorepo, CI verde em Windows e Linux, registros de arquitetura, skills de
> agente e um shell de editor acessível. O núcleo do runtime está sendo
> construído; ainda não é possível criar ou rodar jogos. Veja o
> [ROADMAP.md](ROADMAP.md).

Read this in [English](README.md).

## Princípios

- **Sem aprisionamento.** Projetos são arquivos de texto legíveis, com IDs
  estáveis e amigáveis ao Git. Código e blocos convivem.
- **Local-first.** A edição funciona offline. Nenhuma conta é obrigatória.
- **Depurável.** O runtime é projetado para replay determinístico e um
  depurador no tempo, não apenas para telas bonitas.
- **Acessível.** Teclado, leitor de tela, alto contraste e dois idiomas desde o
  início.
- **Medido.** Metas de desempenho têm benchmarks reproduzíveis. Publicamos os
  números reais, inclusive quando ficamos abaixo.
- **Sem travas.** Sem marca d'água, sem limite de eventos, sem conta
  obrigatória.

## Requisitos

- Node.js 24 ou mais novo (recomendado: Node 26 LTS)
- pnpm 12

```bash
npm install -g pnpm@12
```

## Início rápido

```bash
pnpm install
pnpm dev
```

Abra <http://localhost:5173>. O shell da Fase 0 mostra o status do projeto e
alterna entre português e inglês.

Verifique tudo:

```bash
pnpm check
```

`pnpm check` roda lint, formatação, tipos, testes e o build de produção.

## Comandos

| Comando          | O que faz                                           |
| ---------------- | --------------------------------------------------- |
| `pnpm dev`       | Abre o shell do editor em desenvolvimento           |
| `pnpm build`     | Compila todos os pacotes e o editor                 |
| `pnpm lint`      | Roda ESLint e confere a formatação                  |
| `pnpm format`    | Formata o repositório com Prettier                  |
| `pnpm typecheck` | Confere tipos dos pacotes, testes e arquivos Svelte |
| `pnpm test`      | Roda a suíte Vitest                                 |
| `pnpm check`     | Portão local completo; os mesmos passos rodam na CI |

## Estrutura

```text
packages/
  core/        loop, ECS, cenas e ciclo de vida (sem DOM)
  render/      renderizador WebGL2
  physics/     colisão e Box2D opcional
  audio/       Web Audio
  input/       teclado, mouse, toque e gamepad
  blocks/      definições de blocos e compilador
  behaviors/   comportamentos reutilizáveis
  editor/      app do editor em Svelte 5
  exporters/   pipeline de exportação web, desktop e mobile
  plugin-sdk/  API pública de extensões
apps/desktop/  shell Tauri 2 (Fase 5)
docs/          arquitetura, formato, métricas e ADRs
tests/         testes de arquitetura e entre pacotes
```

## O que funciona na Fase 0

- Monorepo TypeScript estrito com pnpm e Turborepo.
- Fronteiras de pacote verificadas por teste: `@faisca/core` não usa DOM.
- Shell em Svelte 5, bilíngue e acessível.
- ESLint, Prettier, Vitest e `svelte-check`.
- Workflow de CI preparado para Windows e Linux (ainda não executado).
- Decisões de arquitetura, matriz de plataformas e política de terceiros.

## O que ainda não funciona

- Loop, ECS, renderizador, input, física, áudio e blocos.
- Salvar projetos, pré-visualizar jogos e exportar.
- Aplicativos desktop, Android ou iOS.
- Benchmarks de sprites e de tamanho do runtime.

## Documentação

- [Arquitetura](docs/architecture.md)
- [Carta do formato de projeto](docs/format.md)
- [Métricas e benchmarks](docs/metrics.md)
- [Decisões de arquitetura](docs/adr/)
- [Roadmap](ROADMAP.md)
- [Plataformas](PLATFORMS.md)
- [Licenças de terceiros](THIRD_PARTY.md)

## Contribuindo

Leia [CONTRIBUTING.md](CONTRIBUTING.md) e [AGENTS.md](AGENTS.md). Relatos de
segurança seguem [SECURITY.md](SECURITY.md).

## Licença

MIT. Veja [LICENSE](LICENSE). O nome e a marca Faísca não estão cobertos pela
licença do código; uma política de marca será publicada antes da 1.0.
