export type Rgb = readonly [number, number, number];

/** Parses a validated `#rrggbb` color into normalized channels. */
export function hexToRgb(hex: string): Rgb {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) {
    return [0, 0, 0];
  }

  return [
    Number.parseInt(hex.slice(1, 3), 16) / 255,
    Number.parseInt(hex.slice(3, 5), 16) / 255,
    Number.parseInt(hex.slice(5, 7), 16) / 255,
  ];
}

export function hexToRgba(hex: string): readonly [number, number, number, number] {
  const [red, green, blue] = hexToRgb(hex);
  return [red, green, blue, 1];
}
