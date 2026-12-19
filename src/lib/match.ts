import { type WadaColor } from './color';
import { combosByColor } from './data';
import { hexToLab, type Lab } from './lab';

const radians = (degrees: number) => (degrees * Math.PI) / 180;
const degrees = (radiansValue: number) => (radiansValue * 180) / Math.PI;

export function deltaE2000(first: Lab, second: Lab): number {
  const [l1, a1, b1] = first;
  const [l2, a2, b2] = second;
  const c1 = Math.hypot(a1, b1);
  const c2 = Math.hypot(a2, b2);
  const cBar = (c1 + c2) / 2;
  const g = 0.5 * (1 - Math.sqrt(cBar ** 7 / (cBar ** 7 + 25 ** 7)));
  const a1p = (1 + g) * a1;
  const a2p = (1 + g) * a2;
  const c1p = Math.hypot(a1p, b1);
  const c2p = Math.hypot(a2p, b2);
  const h1p = c1p ? (degrees(Math.atan2(b1, a1p)) + 360) % 360 : 0;
  const h2p = c2p ? (degrees(Math.atan2(b2, a2p)) + 360) % 360 : 0;
  const dLp = l2 - l1;
  const dCp = c2p - c1p;
  let dhp = c1p * c2p ? h2p - h1p : 0;
  if (dhp > 180) dhp -= 360;
  if (dhp < -180) dhp += 360;
  const dHp = 2 * Math.sqrt(c1p * c2p) * Math.sin(radians(dhp / 2));
  const lBarp = (l1 + l2) / 2;
  const cBarp = (c1p + c2p) / 2;
  let hBarp = c1p * c2p ? (h1p + h2p) / 2 : h1p + h2p;
  if (c1p * c2p && Math.abs(h1p - h2p) > 180) hBarp += hBarp < 180 ? 180 : -180;
  const t =
    1 -
    0.17 * Math.cos(radians(hBarp - 30)) +
    0.24 * Math.cos(radians(2 * hBarp)) +
    0.32 * Math.cos(radians(3 * hBarp + 6)) -
    0.2 * Math.cos(radians(4 * hBarp - 63));
  const dTheta = 30 * Math.exp(-(((hBarp - 275) / 25) ** 2));
  const rc = 2 * Math.sqrt(cBarp ** 7 / (cBarp ** 7 + 25 ** 7));
  const sl = 1 + (0.015 * (lBarp - 50) ** 2) / Math.sqrt(20 + (lBarp - 50) ** 2);
  const sc = 1 + 0.045 * cBarp;
  const sh = 1 + 0.015 * cBarp * t;
  const rt = -Math.sin(radians(2 * dTheta)) * rc;
  return Math.sqrt(
    (dLp / sl) ** 2 +
      (dCp / sc) ** 2 +
      (dHp / sh) ** 2 +
      rt * (dCp / sc) * (dHp / sh),
  );
}

export function closenessLabel(distance: number): string {
  if (distance <= 3) return 'Very close';
  if (distance <= 6) return 'Close match';
  if (distance <= 10) return 'Nearest ink';
  return 'Nothing close in the book';
}

export function findClosestInk(hex: string, colors: WadaColor[]) {
  const target = hexToLab(hex);
  let color = colors[0];
  let distance = Infinity;
  for (const candidate of colors) {
    const candidateDistance = deltaE2000(target, hexToLab(candidate.hex));
    if (candidateDistance < distance) {
      color = candidate;
      distance = candidateDistance;
    }
  }
  return {
    color,
    distance,
    label: closenessLabel(distance),
    plates: combosByColor.get(color.name) ?? [],
  };
}
