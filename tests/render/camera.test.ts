import { describe, expect, it } from 'vitest';

import { Camera2D } from '@faisca/render';

describe('Camera2D', () => {
  it('computes visible bounds for the default viewport', () => {
    const camera = new Camera2D();

    expect(camera.width).toBe(1280);
    expect(camera.height).toBe(720);
    expect(camera.left).toBe(-640);
    expect(camera.right).toBe(640);
    expect(camera.top).toBe(-360);
    expect(camera.bottom).toBe(360);
  });

  it('scales the visible area with zoom', () => {
    const camera = new Camera2D();
    camera.zoom = 2;

    expect(camera.left).toBe(-320);
    expect(camera.right).toBe(320);
    expect(camera.top).toBe(-180);
    expect(camera.bottom).toBe(180);
  });

  it('culls sprites outside the camera and keeps touching edges', () => {
    const camera = new Camera2D();

    expect(camera.isVisible(0, 0, 10, 10)).toBe(true);
    expect(camera.isVisible(639, 359, 10, 10)).toBe(true);
    expect(camera.isVisible(641, 0, 10, 10)).toBe(false);
    expect(camera.isVisible(0, 361, 10, 10)).toBe(false);
    expect(camera.isVisible(-700, 0, 50, 50)).toBe(false);
  });

  it('round-trips world and screen coordinates', () => {
    const camera = new Camera2D();
    camera.x = 100;
    camera.y = -50;
    camera.zoom = 1.5;

    const screenX = camera.worldToScreenX(250);
    const screenY = camera.worldToScreenY(75);

    expect(camera.screenToWorldX(screenX)).toBeCloseTo(250);
    expect(camera.screenToWorldY(screenY)).toBeCloseTo(75);
  });

  it('validates zoom and viewport', () => {
    const camera = new Camera2D();

    expect(() => (camera.zoom = 0)).toThrow(RangeError);
    expect(() => (camera.zoom = -1)).toThrow(RangeError);
    expect(() => camera.setViewport(0, 720)).toThrow(RangeError);
    expect(() => camera.setViewport(1280, Number.NaN)).toThrow(RangeError);
  });
});
