import { hexToRgb, rgbToHex } from './color';

export type Lab = readonly [number, number, number];

const EPSILON = 216 / 24389;
const KAPPA = 24389 / 27;
const WHITE_D65 = [0.95047, 1, 1.08883];
const WHITE_D50 = [0.96422, 1, 0.82521];

// Bradford adaptation between the D65 of sRGB and the D50 of Wada's stored Lab.
const BRADFORD = [
  [0.8951, 0.2664, -0.1614],
  [-0.7502, 1.7135, 0.0367],
  [0.0389, -0.0685, 1.0296],
];
const BRADFORD_INVERSE = [
  [0.9869929, -0.1470543, 0.1599627],
  [0.4323053, 0.5183603, 0.0492912],
  [-0.0085287, 0.0400428, 0.9684867],
];
const XYZ_FROM_SRGB = [
  [0.4124564, 0.3575761, 0.1804375],
  [0.2126729, 0.7151522, 0.0721750],
  [0.0193339, 0.1191920, 0.9503041],
];
const SRGB_FROM_XYZ = [
  [3.2404542, -1.5371385, -0.4985314],
  [-0.9692660, 1.8760108, 0.0415560],
  [0.0556434, -0.2040259, 1.0572252],
];

const multiply = (matrix: number[][], vector: number[]) =>
  matrix.map((row) => row.reduce((sum, value, index) => sum + value * vector[index], 0));

const cone = (white: number[]) => multiply(BRADFORD, white);
const SOURCE_CONE = cone(WHITE_D65);
const TARGET_CONE = cone(WHITE_D50);

function adapt(xyz: number[], from: number[], to: number[]): number[] {
  const source = cone(from);
  const target = cone(to);
  const adapted = multiply(BRADFORD, xyz).map((value, index) => (value * target[index]) / source[index]);
  return multiply(BRADFORD_INVERSE, adapted);
}

const decode = (channel: number) => {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
};

const encode = (linear: number) => {
  const value = Math.max(0, Math.min(1, linear));
  return 255 * (value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055);
};

const labF = (value: number) => (value > EPSILON ? Math.cbrt(value) : value / (3 * (6 / 29) ** 2) + 4 / 29);
const labFInverse = (value: number) => {
  const cubed = value ** 3;
  return cubed > EPSILON ? cubed : (value - 4 / 29) * 3 * (6 / 29) ** 2;
};

export function hexToLab(hex: string): Lab {
  const linear = hexToRgb(hex).map(decode);
  const xyz65 = multiply(XYZ_FROM_SRGB, linear);
  const [x, y, z] = adapt(xyz65, WHITE_D65, WHITE_D50);
  const fx = labF(x / WHITE_D50[0]);
  const fy = labF(y / WHITE_D50[1]);
  const fz = labF(z / WHITE_D50[2]);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function labToRgb(lab: Lab): [number, number, number] {
  const [l, a, b] = lab;
  const fy = (l + 16) / 116;
  const fx = fy + a / 500;
  const fz = fy - b / 200;
  const xyz50 = [
    labFInverse(fx) * WHITE_D50[0],
    labFInverse(fy) * WHITE_D50[1],
    labFInverse(fz) * WHITE_D50[2],
  ];
  const xyz65 = adapt(xyz50, WHITE_D50, WHITE_D65);
  return multiply(SRGB_FROM_XYZ, xyz65).map(encode) as [number, number, number];
}

export function labToHex(lab: Lab): string {
  return rgbToHex(labToRgb(lab));
}
