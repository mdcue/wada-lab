/** Keep a floating box fully inside the viewport (with a small margin). Pure, so it is easy to test. */
export const EDGE = 4;

export function clampPosition(
  left: number,
  top: number,
  width: number,
  height: number,
  viewportWidth: number,
  viewportHeight: number,
): { left: number; top: number } {
  const maxLeft = Math.max(EDGE, viewportWidth - width - EDGE);
  const maxTop = Math.max(EDGE, viewportHeight - height - EDGE);
  return {
    left: Math.round(Math.min(Math.max(EDGE, left), maxLeft)),
    top: Math.round(Math.min(Math.max(EDGE, top), maxTop)),
  };
}

export function centred(
  width: number,
  height: number,
  viewportWidth: number,
  viewportHeight: number,
): { left: number; top: number } {
  return clampPosition((viewportWidth - width) / 2, (viewportHeight - height) / 2, width, height, viewportWidth, viewportHeight);
}

/** True when a click landed outside the box, i.e. on the dimmed backdrop. */
export function isOutside(rect: { left: number; right: number; top: number; bottom: number }, x: number, y: number): boolean {
  return x < rect.left || x > rect.right || y < rect.top || y > rect.bottom;
}
