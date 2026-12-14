---
name: render-2d
description: Use when changing rendering, textures, shaders, cameras, sprites or particles.
---

# 2D rendering

- Current Phase 1 renderer batches per texture and instances every quad. Blend
  mode and scissor batching, multi-texture batches and atlases are planned.
- Build atlases with padding (planned: 2 px) and edge extrusion to prevent pixel
  bleeding. Avoid atlases that exceed the device texture limit.
- Cull against the camera AABB before drawing. Keep layer and z-order stable and
  deterministic.
- Handle WebGL context loss and restoration: recreate resources, re-upload
  textures, restore state and resume.
- WebGL state leaks are silent. `Renderer2D.begin()` binds its VAO and
  `end()` unbinds it; a missing VAO bind draws nothing without a GL error. Test
  visual output, not only GL calls.
- Pixel-art mode uses nearest filtering. Integer position snapping and camera
  snapping are planned; do not claim them until implemented.
- Document the color space and alpha convention (planned: sRGB textures,
  premultiplied alpha where appropriate).
- Handle device pixel ratio explicitly, with a cap (2 by default). Low-quality
  mode is planned; recompute on resize.
- No per-frame allocations in the render path. Reuse buffers, typed arrays and
  uniform objects.
- WebGL2 is the baseline. WebGPU is an optional later backend behind a flag and
  capability detection; do not assume it.
- Do not promise a Canvas2D fallback. Low-quality mode stays inside WebGL2.
- Measure draw calls, CPU frame time, GPU frame time when exposed and p50/p95
  frame time before and after a change. WebGL2 does not expose GPU time without
  vendor extensions.
- Tests: buffer/camera/batch math as unit tests; a manual browser run with
  console and visual checks today; Playwright is not a dependency yet.
- Text, particles and effects must not bypass the batch budget silently.
- Keep editor-only helpers (gizmos, grid) out of the game renderer package.
