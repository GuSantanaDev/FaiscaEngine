# Faísca

Faísca é uma engine 2D de código aberto com programação em blocos, construída em
público e por fases. O objetivo é ser acessível para iniciantes, agradável para
equipes e honesta sobre o que suporta.

> **Status: Fase 2 concluída, editor em expansão.** O núcleo do runtime agora
> tem um editor com tipos de objeto, propriedades tipadas e folha de eventos
> visual. Edição de sprites, pintura de tiles, execução de jogabilidade e
> exportação ainda virão; a Fase 3 começa o compilador de blocos. Veja o
> [ROADMAP.md](ROADMAP.md).

Read this in [English](README.md).

## Princípios

- **Sem aprisionamento.** Projetos são arquivos de texto legíveis, com IDs
  estáveis e amigáveis ao Git. Código e blocos convivem.
- **Local-first.** Projetos são arquivos de texto legíveis, guardados na sua
  máquina. Sem conta e sem telemetria; depois que a página carrega, a edição
  funciona sem rede.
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

Abra <http://localhost:5173>. O editor abre em um projeto padrão válido: adicione
objetos, arraste-os no viewport, ajuste posição, tamanho e cor no inspetor e use
**Salvar arquivo** para guardar uma cópia JSON canônica. Alterne para **Eventos**
para montar uma folha de eventos por cena com variáveis, gatilhos, condições e
ações. O projeto é salvo automaticamente no navegador e sobrevive a um
recarregamento. A aba **Demo do runtime** mantém o benchmark de 10.000 sprites da
Fase 1. A folha de eventos ainda não é executada na prévia e jogos exportados
ainda não existem.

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
  project/     schema, validação, IDs e JSON canônico do projeto (sem DOM)
  blocks/      definições de blocos e compilador
  behaviors/   comportamentos reutilizáveis
  editor/      app do editor em Svelte 5
  exporters/   pipeline de exportação web, desktop e mobile
  plugin-sdk/  API pública de extensões
apps/desktop/  shell Tauri 2 (Fase 5)
docs/          arquitetura, formato, métricas e ADRs
tests/         testes de arquitetura e entre pacotes
```

## O que funciona após a Fase 2

- Monorepo TypeScript estrito com pnpm e Turborepo, CI verde em Windows e Linux
  com Node 24 e 26.
- Fronteiras de pacote verificadas por teste: `@faisca/core` e `@faisca/project`
  não usam DOM.
- Loop fixo de 60 Hz com interpolação, IDs de entidade estáveis, mudanças
  estruturais adiadas, RNG com semente e testes de estado determinístico.
- ECS com componentes em objetos e componentes numéricos em colunas
  f32/i32/u32; armazenamento denso com swap-remove.
- Renderizador WebGL2 com instancing, lotes por textura, culling pela câmera,
  limite de alta densidade e recuperação de perda de contexto.
- Mapa de ações de teclado com snapshots de pressionado/held.
- Formato de projeto v3: IDs UUIDv7 com prefixo, JSON canônico com chaves
  ordenadas e newline final, validação de entrada não confiável, portão de
  versão, checagem de referências em todo o documento e migrações automáticas
  v1→v2→v3.
- Tipos de objeto: sprite, jogador, texto, tilemap, som, API, controle e grupo,
  cada um com catálogo de propriedades tipadas. Cenas e camadas também têm
  propriedades tipadas; tipos lógicos continuam selecionáveis sem serem
  desenhados na prévia.
- Folhas de eventos visuais por cena: variáveis tipadas, eventos ordenados,
  gatilhos, condições e 25 ações prontas com parâmetros validados. Gatilhos,
  condições e ações aparecem como blocos; referências a objetos e variáveis usam
  IDs, e o mesmo caminho de desfazer/refazer cobre cada edição.
- Editor: cenas, camadas e instâncias de objetos; seleção e arraste no SVG;
  inspetor de projeto, cena, camada, tipo e instância; adicionar tipos e
  instâncias; duplicar/excluir; setas para ajuste e Delete; desfazer e refazer;
  visibilidade e bloqueio de camadas; alternância entre Cena e Eventos.
- Persistência local: autosave com debounce no localStorage, salvar/importar um
  arquivo `.faisca.json` canônico, recarregar sem perder o projeto e editar com
  a rede desligada depois que a página carregou.
- Pré-visualização WebGL2 com a resolução, o fundo, a opacidade e a tinta da
  camada; tipos não visuais são ignorados.
- Interface bilíngue (pt-BR/en), acessível, com foco de teclado gerenciado,
  modal de pré-visualização com foco preso e Lighthouse de acessibilidade 1,0 no
  Chromium 152.
- 10.000 sprites em movimento com uma chamada de desenho, medidos a 60,0 fps no
  hardware nomeado; resultados de renderização por software também publicados.
- 102 testes de unidade, arquitetura e interface.

## O que ainda não funciona

- Assets de imagem, áudio e fonte; tipos visuais usam apenas cor sólida. Edição
  de animações de sprite e pintura de tiles não existem.
- Folhas de evento são editadas e validadas, mas ainda não são executadas nem
  compiladas; a prévia continua mostrando a cena sem lógica.
- A cópia de trabalho em diretório amigável ao Git; o editor usa um documento
  JSON canônico para armazenamento no navegador e importação/exportação.
- Início offline e instalação como PWA: o editor precisa carregar de um servidor
  uma vez; o cache com service worker é da Fase 5.
- O compilador de blocos, blocos de script e a visão lado a lado bloco/código
  (Fase 3).
- Física, comportamentos de jogo, áudio, animação e partículas (Fase 4).
- Pipeline de exportação, runtime exportado e a medição de 300 KB (Fase 5).
- Depurador, replay e testes de jogo (Fase 6).
- Plugins, efeitos e pathfinding (Fase 7).
- Aplicativos desktop, Android ou iOS e instaladores (Fase 5/9).
- A meta de 3.000 sprites no Android: só a metodologia existe; não foi medida e
  não gera alegação de suporte.

## Documentação

- [Arquitetura](docs/architecture.md)
- [Formato do projeto](docs/format.md)
- [Métricas e benchmarks](docs/metrics.md)
- [Relatório da Fase 2](docs/reports/phase-2.md)
- [Relatório de tipos de objeto](docs/reports/object-kinds-expansion.md)
- [Relatório de folhas de evento](docs/reports/event-sheets-expansion.md)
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
