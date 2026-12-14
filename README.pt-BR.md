# Faísca

Faísca é uma engine 2D de código aberto com programação em blocos, construída em
público e por fases. O objetivo é ser acessível para iniciantes, agradável para
equipes e honesta sobre o que suporta.

> **Status: Fase 1 concluída.** O núcleo do runtime roda: loop fixo de 60 Hz,
> ECS determinístico com componentes em objetos e em typed arrays, RNG com
> semente, input de teclado, câmera e renderizador WebGL2 com instancing. O
> editor demonstra 10.000 sprites em movimento com uma chamada de desenho.
> Criar, salvar e exportar jogos ainda está por vir; a Fase 2 inicia o editor
> mínimo. Veja o [ROADMAP.md](ROADMAP.md).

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

Abra <http://localhost:5173>. O editor alterna entre português e inglês e inclui
a demo de runtime da Fase 1: execute ou pause a cena, mova a câmera com WASD ou
as setas e meça uma amostra de 6 s. Ainda não é possível criar ou salvar jogos.

Verifique tudo:

```bash
pnpm check
```

`pnpm check` roda lint, formatação, tipos, testes e o build de produção.

## Comandos

| Comando              | O que faz                                                                        |
| -------------------- | -------------------------------------------------------------------------------- |
| `pnpm dev`           | Abre o shell do editor em desenvolvimento                                        |
| `pnpm build`         | Compila todos os pacotes e o editor                                              |
| `pnpm lint`          | Roda ESLint e confere a formatação                                               |
| `pnpm format`        | Formata o repositório com Prettier                                               |
| `pnpm typecheck`     | Confere tipos dos pacotes, testes e arquivos Svelte                              |
| `pnpm test`          | Roda a suíte Vitest                                                              |
| `pnpm bench:sprites` | Mede a demo de 10.000 sprites no Edge ou Chrome; o preview precisa estar rodando |
| `pnpm check`         | Portão local completo; os mesmos passos rodam na CI                              |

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

## O que funciona após a Fase 1

- Monorepo TypeScript estrito com pnpm e Turborepo, CI verde em Windows e Linux
  com Node 24 e 26.
- Fronteiras de pacote verificadas por teste: `@faisca/core` não usa DOM.
- Loop fixo de 60 Hz com interpolação, IDs de entidade estáveis, mudanças
  estruturais adiadas, RNG com semente e testes de estado determinístico.
- ECS com componentes em objetos e componentes numéricos em colunas
  f32/i32/u32; armazenamento denso com swap-remove.
- Renderizador WebGL2 com instancing, lotes por textura, culling pela câmera,
  limite de alta densidade e recuperação de perda de contexto.
- Mapa de ações de teclado com snapshots de pressionado/held.
- 10.000 sprites em movimento com uma chamada de desenho, medidos a 60,0 fps no
  hardware nomeado; resultados de renderização por software também publicados.
- Shell em Svelte 5, bilíngue e acessível; Lighthouse com acessibilidade e boas
  práticas 1.0 na demo compilada.
- 68 testes de unidade, arquitetura e interface.

## O que ainda não funciona

- Criar cenas e objetos, inspetor, salvar/abrir e autosave (Fase 2).
- Blocos, validação e compilador (Fase 3).
- Física, comportamentos de jogo, áudio, animação e partículas (Fase 4).
- Pipeline de exportação, runtime exportado e a medição de 300 KB (Fase 5).
- Depurador, replay e testes de jogo (Fase 6).
- Plugins, efeitos e pathfinding (Fase 7).
- Aplicativos desktop, Android ou iOS e instaladores (Fase 5/9).
- A meta de 3.000 sprites no Android: só a metodologia existe; não foi medida e
  não gera alegação de suporte.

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
