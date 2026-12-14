export class Camera2D {
  x = 0;
  y = 0;

  private _zoom = 1;
  private _width = 1280;
  private _height = 720;

  get zoom(): number {
    return this._zoom;
  }

  set zoom(value: number) {
    if (!Number.isFinite(value) || value <= 0) {
      throw new RangeError('Camera zoom must be a positive finite number.');
    }

    this._zoom = value;
  }

  get width(): number {
    return this._width;
  }

  get height(): number {
    return this._height;
  }

  get left(): number {
    return this.x - this._width / (2 * this._zoom);
  }

  get right(): number {
    return this.x + this._width / (2 * this._zoom);
  }

  get top(): number {
    return this.y - this._height / (2 * this._zoom);
  }

  get bottom(): number {
    return this.y + this._height / (2 * this._zoom);
  }

  setViewport(width: number, height: number): this {
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
      throw new RangeError('Camera viewport must have positive finite dimensions.');
    }

    this._width = width;
    this._height = height;
    return this;
  }

  isVisible(x: number, y: number, width: number, height: number): boolean {
    return x + width >= this.left && x <= this.right && y + height >= this.top && y <= this.bottom;
  }

  worldToScreenX(worldX: number): number {
    return (worldX - this.x) * this._zoom + this._width / 2;
  }

  worldToScreenY(worldY: number): number {
    return (worldY - this.y) * this._zoom + this._height / 2;
  }

  screenToWorldX(screenX: number): number {
    return (screenX - this._width / 2) / this._zoom + this.x;
  }

  screenToWorldY(screenY: number): number {
    return (screenY - this._height / 2) / this._zoom + this.y;
  }
}
