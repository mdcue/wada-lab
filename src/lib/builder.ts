import { allColors } from './data';
import { findClosestInk } from './match';
import type { BuilderSlot } from './harmony';
import type { SavedItem } from './saved';

export type { BuilderSlot } from './harmony';

export const MIN_SLOTS = 2;
export const MAX_SLOTS = 4;
export const MAX_TITLE = 60;
export const MAX_NAME = 40;
export const MAX_CUSTOM = 50;

const newSlot = (): BuilderSlot => ({ hex: '#d96629', name: 'Custom', locked: false });

export function addSlot(slots: BuilderSlot[]): BuilderSlot[] {
  return slots.length >= MAX_SLOTS ? slots : [...slots, newSlot()];
}

export function removeSlot(slots: BuilderSlot[]): BuilderSlot[] {
  return slots.length <= MIN_SLOTS ? slots : slots.slice(0, -1);
}

/**
 * Name a slot after its colour: an exact Wada ink keeps its name, otherwise "Near <closest Wada ink>".
 * A name the user typed (marked with autoName: false) is never overwritten.
 */
export function autoSlotName(slot: BuilderSlot, hex: string): BuilderSlot {
  if (slot.autoName === false) return { ...slot, hex };
  const match = findClosestInk(hex, allColors);
  const name = match.distance === 0 ? match.color.name : `Near ${match.color.name}`;
  return { ...slot, hex, name };
}

export function swapUnlocked(slots: BuilderSlot[]): { slots: BuilderSlot[]; allLocked: boolean } {
  const unlocked = slots.map((slot, index) => (slot.locked ? -1 : index)).filter((index) => index >= 0);
  if (unlocked.length === 0) return { slots, allLocked: true };
  const next = [...slots];
  for (const index of unlocked) {
    const pick = allColors[Math.floor(Math.random() * allColors.length)];
    next[index] = { hex: pick.hex, name: pick.name, locked: false };
  }
  return { slots: next, allLocked: false };
}

export function toSavedCustom(title: string, slots: BuilderSlot[]): Extract<SavedItem, { kind: 'custom' }> {
  return {
    kind: 'custom',
    id: `c-${Math.random().toString(36).slice(2, 10)}`,
    title: title.slice(0, MAX_TITLE),
    colors: slots.slice(0, MAX_SLOTS).map((slot) => ({
      name: slot.name.slice(0, MAX_NAME) || 'Custom',
      hex: slot.hex,
    })),
  };
}
