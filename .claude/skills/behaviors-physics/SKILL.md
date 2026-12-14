---
name: behaviors-physics
description: Use when creating behaviors, collision, platformer logic or physics.
---

# Behaviors and physics

- A behavior is a component with serializable properties, actions, conditions
  and events. It must work from blocks and from code.
- Broadphase first (spatial hash/grid), then a precise AABB/circle/polygon test.
  Layers and masks decide what can collide.
- Platformer behavior must cover coyote time, jump buffering, slopes, moving
  platforms, one-way platforms and step-up. Document the defaults.
- Avoid tunneling for fast movers with swept tests or a capped substep count.
- Physics only runs inside the fixed step. Never integrate in the renderer or
  with wall-clock deltas.
- Use pixels consistently with the runtime conventions; gravity and speeds are
  in world units. Document any conversion.
- Box2D WASM is optional and lazily loaded. It must not enter the base runtime
  bundle. Cross-platform Box2D determinism is not assumed.
- Deterministic iteration order for bodies and contacts. Stable entity IDs.
- Avoid per-frame allocations; reuse contact arrays and query buffers.
- Provide debug draw for shapes, contacts and normals, disabled in release.
- A* pathfinding uses a binary heap and deterministic tie-breaking. Flow fields
  are a later optimization for many agents.
- Each behavior ships with an example scene and a replay test covering edge
  cases (wall, slope, moving platform, one-way, fast fall).
- Benchmark collision-heavy scenes before claiming a performance improvement.
