---
name: render-2d
description: Use when changing rendering, textures, shaders, cameras, sprites or particles.
---

# 2D rendering

- Batch draw calls by texture, blend mode and scissor rectangle. Use instancing
  for repeated sprites.
- Build atlases with padding (planned: 2 px) and edge extrusion to prevent pixel
  bleeding. Avoid atlases that exceed the device texture limit.
- Cull against the camera AABB before drawing. Keep layer and z-order stable and
  deterministic.
- Handle WebGL context loss and restoration: recreate resources, re-upload
  textures, restore state and resume.
- Pixel-art mode uses nearest filtering and integer positions; the camera snaps
  to avoid shimmering.
- Document the color space and alpha convention (planned: sRGB textures,
  premultiplied alpha where appropriate).
- Handle device pixel ratio explicitly, with a cap and a low-quality mode on
  weak GPUs. Recompute on resize.
- No per-frame allocations in the render path. Reuse buffers, typed arrays and
  uniform objects.
- WebGL2 is the baseline. WebGPU is an optional later backend behind a flag and
  capability detection; do not assume it.
- Do not promise a Canvas2D fallback. Low-quality mode stays inside WebGL2.
- Measure draw calls, CPU frame time, GPU frame time and p50/p95 frame time
  before and after a change.
- Tests: batching/atlas math as unit tests; a Playwright screenshot and console
  check for visual regressions; context-loss simulation where possible.
- Text, particles and effects must not bypass the batch budget silently.
- Keep editor-only helpers (gizmos, grid) out of the game renderer package.
