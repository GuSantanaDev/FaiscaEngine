import type { Camera2D } from './camera';
import { SPRITE_INSTANCE_FLOATS, SpriteBuffer, type SpriteQuad } from './sprite-buffer';

export class RenderError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'RenderError';
  }
}

export interface RendererOptions {
  readonly pixelArt?: boolean;
  readonly maxSpritesPerBatch?: number;
  readonly clearColor?: readonly [number, number, number, number];
  /** Device pixel ratio cap. Defaults to 2. */
  readonly maxPixelRatio?: number;
}

export interface TextureOptions {
  readonly pixelArt?: boolean;
  readonly mipmaps?: boolean;
  /** Flips the source vertically on upload. Defaults to true (top-left origin). */
  readonly flipY?: boolean;
}

interface PixelSource {
  readonly data: Uint8Array;
  readonly width: number;
  readonly height: number;
}

export type TextureSource =
  ImageBitmap | HTMLImageElement | HTMLCanvasElement | ImageData | PixelSource;

export function isPixelSource(source: TextureSource): source is PixelSource {
  return 'data' in source;
}

function textureSize(source: TextureSource): { width: number; height: number } {
  if ('naturalWidth' in source) {
    return {
      width: source.naturalWidth || source.width,
      height: source.naturalHeight || source.height,
    };
  }

  return { width: source.width, height: source.height };
}

export class Texture2D {
  disposed = false;

  constructor(
    readonly width: number,
    readonly height: number,
    public handle: WebGLTexture,
    private readonly destroy: (texture: Texture2D) => void,
  ) {}

  dispose(): void {
    if (this.disposed) {
      return;
    }

    this.disposed = true;
    this.destroy(this);
  }
}

export interface RenderStats {
  drawCalls: number;
  sprites: number;
  culled: number;
}

interface TextureRecord {
  readonly source: TextureSource;
  readonly options: TextureOptions;
}

const VERTEX_SHADER = `#version 300 es
layout(location = 0) in vec2 a_corner;
layout(location = 1) in vec4 a_rect;
layout(location = 2) in vec4 a_uv;
layout(location = 3) in vec4 a_color;

uniform vec2 u_viewport;
uniform vec2 u_camera;
uniform vec2 u_scale;

out vec2 v_uv;
out vec4 v_color;

void main() {
  vec2 world = a_rect.xy + a_corner * a_rect.zw;
  vec2 screen = (world - u_camera) * u_scale + u_viewport * 0.5;
  vec2 clip = screen / u_viewport * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  v_uv = mix(a_uv.xy, a_uv.zw, a_corner);
  v_color = a_color;
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision mediump float;

in vec2 v_uv;
in vec4 v_color;
uniform sampler2D u_texture;
out vec4 out_color;

void main() {
  out_color = texture(u_texture, v_uv) * v_color;
}
`;

/**
 * Instanced WebGL2 sprite renderer.
 *
 * Sprites are batched by texture and drawn with one instanced draw call per
 * batch. The renderer owns the camera viewport and caps device pixel ratio.
 */
export class Renderer2D {
  readonly canvas: HTMLCanvasElement;
  readonly gl: WebGL2RenderingContext;
  readonly pixelArt: boolean;
  readonly maxSpritesPerBatch: number;
  readonly clearColor: readonly [number, number, number, number];

  private readonly maxPixelRatio: number;
  private readonly spriteBuffer: SpriteBuffer;
  private readonly textureRecords = new Map<Texture2D, TextureRecord>();
  private program!: WebGLProgram;
  private vao!: WebGLVertexArrayObject;
  private quadBuffer!: WebGLBuffer;
  private instanceBuffer!: WebGLBuffer;
  private viewportLocation!: WebGLUniformLocation;
  private cameraLocation!: WebGLUniformLocation;
  private scaleLocation!: WebGLUniformLocation;
  private textureLocation!: WebGLUniformLocation;
  private camera: Camera2D | null = null;
  private currentTexture: Texture2D | null = null;
  private contextLost = false;
  private disposed = false;
  private pixelRatio = 1;
  private cssWidth = 1;
  private cssHeight = 1;
  private frameStats: RenderStats = { drawCalls: 0, sprites: 0, culled: 0 };
  private readonly onContextLost: EventListener;
  private readonly onContextRestored: EventListener;

  constructor(canvas: HTMLCanvasElement, options: RendererOptions = {}) {
    this.canvas = canvas;
    this.pixelArt = options.pixelArt ?? false;
    this.maxSpritesPerBatch = options.maxSpritesPerBatch ?? 16_384;
    this.clearColor = options.clearColor ?? [0.06, 0.07, 0.1, 1];
    this.maxPixelRatio = options.maxPixelRatio ?? 2;

    if (!Number.isInteger(this.maxSpritesPerBatch) || this.maxSpritesPerBatch < 1) {
      throw new RenderError('E_BATCH_CAPACITY', 'maxSpritesPerBatch must be a positive integer.');
    }

    this.spriteBuffer = new SpriteBuffer(this.maxSpritesPerBatch);

    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: false,
    });

    if (!gl) {
      throw new RenderError('E_WEBGL2_UNAVAILABLE', 'WebGL2 is not available on this canvas.');
    }

    this.gl = gl;

    this.onContextLost = (event) => {
      event.preventDefault();
      this.contextLost = true;
      this.currentTexture = null;
      this.spriteBuffer.reset();
    };

    this.onContextRestored = () => {
      this.contextLost = false;
      this.initialize();
      this.restoreTextures();
    };

    canvas.addEventListener('webglcontextlost', this.onContextLost);
    canvas.addEventListener('webglcontextrestored', this.onContextRestored);

    this.initialize();
    this.resize(
      canvas.clientWidth || canvas.width || 1,
      canvas.clientHeight || canvas.height || 1,
      typeof window === 'undefined' ? 1 : window.devicePixelRatio,
    );
  }

  get stats(): RenderStats {
    return this.frameStats;
  }

  resize(width: number, height: number, devicePixelRatio = 1): void {
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
      throw new RenderError('E_VIEWPORT', 'Renderer viewport must have positive dimensions.');
    }

    const ratio = Math.min(Math.max(devicePixelRatio, 1), this.maxPixelRatio);

    this.cssWidth = width;
    this.cssHeight = height;
    this.pixelRatio = ratio;
    this.canvas.width = Math.max(1, Math.round(width * ratio));
    this.canvas.height = Math.max(1, Math.round(height * ratio));

    if (!this.contextLost) {
      this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  createTexture(source: TextureSource, options: TextureOptions = {}): Texture2D {
    this.assertUsable();

    const { width, height } = textureSize(source);

    if (width <= 0 || height <= 0) {
      throw new RenderError('E_TEXTURE_SIZE', 'Texture source must have positive dimensions.');
    }

    const handle = this.createTextureHandle(source, options);
    const texture = new Texture2D(width, height, handle, (disposedTexture) =>
      this.destroyTexture(disposedTexture),
    );

    this.textureRecords.set(texture, { source, options });
    return texture;
  }

  createSolidTexture(red: number, green: number, blue: number, alpha = 255): Texture2D {
    return this.createTexture(
      {
        data: new Uint8Array([red, green, blue, alpha]),
        width: 1,
        height: 1,
      },
      { pixelArt: true },
    );
  }

  begin(camera: Camera2D, clear = true): void {
    this.assertUsable();
    this.camera = camera;
    this.currentTexture = null;
    this.spriteBuffer.reset();
    this.frameStats = { drawCalls: 0, sprites: 0, culled: 0 };

    if (this.contextLost) {
      return;
    }

    camera.setViewport(this.cssWidth, this.cssHeight);

    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);
    gl.uniform2f(this.viewportLocation, this.canvas.width, this.canvas.height);
    gl.uniform2f(this.cameraLocation, camera.x, camera.y);

    const scale = camera.zoom * this.pixelRatio;
    gl.uniform2f(this.scaleLocation, scale, scale);
    gl.uniform1i(this.textureLocation, 0);
    gl.activeTexture(gl.TEXTURE0);

    if (clear) {
      gl.clearColor(this.clearColor[0], this.clearColor[1], this.clearColor[2], this.clearColor[3]);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
  }

  draw(texture: Texture2D, sprite: SpriteQuad): void {
    if (this.contextLost || this.camera === null || texture.disposed || this.disposed) {
      return;
    }

    if (!this.camera.isVisible(sprite.x, sprite.y, sprite.width, sprite.height)) {
      this.frameStats.culled += 1;
      return;
    }

    if (this.currentTexture !== texture) {
      this.flush();
    }

    if (!this.spriteBuffer.push(sprite)) {
      this.flush();
      this.spriteBuffer.push(sprite);
    }

    this.currentTexture = texture;
    this.frameStats.sprites += 1;
  }

  end(): void {
    if (!this.disposed) {
      this.flush();
      this.gl.bindVertexArray(null);
    }

    this.camera = null;
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }

    this.disposed = true;

    for (const texture of [...this.textureRecords.keys()]) {
      texture.dispose();
    }

    const gl = this.gl;
    gl.deleteBuffer(this.quadBuffer);
    gl.deleteBuffer(this.instanceBuffer);
    gl.deleteVertexArray(this.vao);
    gl.deleteProgram(this.program);

    this.canvas.removeEventListener('webglcontextlost', this.onContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onContextRestored);
  }

  private flush(): void {
    if (this.contextLost || this.currentTexture === null) {
      return;
    }

    const count = this.spriteBuffer.length;

    if (count === 0) {
      return;
    }

    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.spriteBuffer.data, 0, count * SPRITE_INSTANCE_FLOATS);
    gl.bindTexture(gl.TEXTURE_2D, this.currentTexture.handle);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);

    this.frameStats.drawCalls += 1;
    this.spriteBuffer.reset();
    this.currentTexture = null;
  }

  private initialize(): void {
    const gl = this.gl;

    this.program = this.linkProgram(VERTEX_SHADER, FRAGMENT_SHADER);

    this.viewportLocation = this.getUniform('u_viewport');
    this.cameraLocation = this.getUniform('u_camera');
    this.scaleLocation = this.getUniform('u_scale');
    this.textureLocation = this.getUniform('u_texture');

    this.vao = gl.createVertexArray() ?? this.failResource('vertex array');
    this.quadBuffer = gl.createBuffer() ?? this.failResource('quad buffer');
    this.instanceBuffer = gl.createBuffer() ?? this.failResource('instance buffer');

    gl.bindVertexArray(this.vao);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      this.maxSpritesPerBatch * SPRITE_INSTANCE_FLOATS * Float32Array.BYTES_PER_ELEMENT,
      gl.DYNAMIC_DRAW,
    );

    const stride = SPRITE_INSTANCE_FLOATS * Float32Array.BYTES_PER_ELEMENT;

    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, stride, 0);
    gl.vertexAttribDivisor(1, 1);

    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, stride, 4 * Float32Array.BYTES_PER_ELEMENT);
    gl.vertexAttribDivisor(2, 1);

    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 4, gl.FLOAT, false, stride, 8 * Float32Array.BYTES_PER_ELEMENT);
    gl.vertexAttribDivisor(3, 1);

    gl.bindVertexArray(null);

    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  private restoreTextures(): void {
    const records = [...this.textureRecords.entries()];
    this.textureRecords.clear();

    for (const [texture, record] of records) {
      if (texture.disposed) {
        continue;
      }

      texture.handle = this.createTextureHandle(record.source, record.options);
      this.textureRecords.set(texture, record);
    }
  }

  private createTextureHandle(source: TextureSource, options: TextureOptions): WebGLTexture {
    const gl = this.gl;
    const handle = gl.createTexture() ?? this.failResource('texture');

    gl.bindTexture(gl.TEXTURE_2D, handle);
    this.applyTextureParameters(options);

    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, options.flipY ?? true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);

    if (isPixelSource(source)) {
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        source.width,
        source.height,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        source.data,
      );
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    }

    if (options.mipmaps) {
      gl.generateMipmap(gl.TEXTURE_2D);
    }

    gl.bindTexture(gl.TEXTURE_2D, null);
    return handle;
  }

  private applyTextureParameters(options: TextureOptions): void {
    const gl = this.gl;
    const pixelArt = options.pixelArt ?? this.pixelArt;
    const mipmaps = options.mipmaps ?? false;

    const magFilter = pixelArt ? gl.NEAREST : gl.LINEAR;
    const minFilter = mipmaps
      ? pixelArt
        ? gl.NEAREST_MIPMAP_NEAREST
        : gl.LINEAR_MIPMAP_LINEAR
      : pixelArt
        ? gl.NEAREST
        : gl.LINEAR;

    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, minFilter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, magFilter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  private destroyTexture(texture: Texture2D): void {
    if (!this.textureRecords.has(texture)) {
      return;
    }

    this.gl.deleteTexture(texture.handle);
    this.textureRecords.delete(texture);
  }

  private linkProgram(vertexSource: string, fragmentSource: string): WebGLProgram {
    const gl = this.gl;
    const vertexShader = this.compileShader(gl.VERTEX_SHADER, vertexSource);
    const fragmentShader = this.compileShader(gl.FRAGMENT_SHADER, fragmentSource);
    const program = gl.createProgram() ?? this.failResource('program');

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(program) ?? 'unknown link error';
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
      throw new RenderError('E_PROGRAM_LINK', log);
    }

    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    return program;
  }

  private compileShader(type: number, source: string): WebGLShader {
    const gl = this.gl;
    const shader = gl.createShader(type) ?? this.failResource('shader');

    gl.shaderSource(shader, source);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader) ?? 'unknown compile error';
      gl.deleteShader(shader);
      throw new RenderError('E_SHADER_COMPILE', log);
    }

    return shader;
  }

  private getUniform(name: string): WebGLUniformLocation {
    const location = this.gl.getUniformLocation(this.program, name);

    if (location === null) {
      throw new RenderError('E_UNIFORM', `Uniform "${name}" was not found.`);
    }

    return location;
  }

  private assertUsable(): void {
    if (this.disposed) {
      throw new RenderError('E_DISPOSED', 'Renderer has been disposed.');
    }
  }

  private failResource(resource: string): never {
    throw new RenderError('E_RESOURCE', `Could not create ${resource}.`);
  }
}
