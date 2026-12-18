import { hexToRgb, rgbToHex } from './color';

export type VisionMode = 'normal' | 'protan' | 'deutan' | 'mono';

// Machado, Oliveira & Fernandes (2009), full severity.
export const visionMatrices = {
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
} as const;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

const linearise = (channel: number) => {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

const encode = (value: number) => {
  const c = clamp(value);
  return (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055) * 255;
};

export function simulateHex(hex: string, mode: VisionMode): string {
  const normalised = hex.toLowerCase();
  if (mode === 'normal') return normalised;
  const linear = hexToRgb(normalised).map(linearise);
  let out: number[];
  if (mode === 'mono') {
    const luma = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
    out = [luma, luma, luma];
  } else {
    const matrix = visionMatrices[mode];
    out = matrix.map((row) => row[0] * linear[0] + row[1] * linear[1] + row[2] * linear[2]);
  }
  return rgbToHex(out.map(encode));
}
