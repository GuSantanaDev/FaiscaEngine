# @faisca/render

Batching, instancing, textures, cameras, sprites and culling.

**Phase:** 1.
**Status:** implemented for the Phase 1 scope.

- `Renderer2D`: WebGL2 instanced quads, one batch per texture, vertex tint,
  device-pixel-ratio cap and explicit context-loss restoration.
- `Camera2D`: zoom, viewport, world bounds and culling checks.
- `SpriteBuffer`: packed instance data and reusable quad descriptions.
- `Texture2D` and solid-texture creation.

Not implemented yet: multiple textures in one batch, blend-mode and scissor
batching, atlases, animation, layers and a low-quality mode. The editor demo and
the benchmark in `docs/metrics.md` exercise the current path.
