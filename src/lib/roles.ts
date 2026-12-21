import { assignRoles, type Mode, type RoleName, type Roles, type WadaColor } from './color';
import type { RoleTokens } from './export';

export const ROLE_NAMES: RoleName[] = ['background', 'surface', 'text', 'accent'];

/** What the user chose by hand, kept separately for each preview mode. Values are hex codes. */
export type RoleOverrides = Record<Mode, Partial<Record<RoleName, string>>>;

export const noOverrides = (): RoleOverrides => ({ light: {}, dark: {} });

const SWAP: Record<RoleName, RoleName> = { background: 'text', text: 'background', surface: 'accent', accent: 'surface' };

/**
 * The colour for each role in one mode: the user's own pick if there is one, otherwise the automatic
 * assignment (section 4.3). "Swap roles" flips background with text and surface with accent.
 * Light and dark are always worked out separately, so an export can never copy one into the other.
 */
export function resolveRoles(colors: WadaColor[], mode: Mode, overrides: RoleOverrides, swapped: boolean): Roles {
  const base = assignRoles(colors, mode);
  return Object.fromEntries(
    ROLE_NAMES.map((name) => {
      const forced = overrides[mode][name];
      const chosen = forced ? colors.find((color) => color.hex === forced) : undefined;
      return [name, chosen ?? base[swapped ? SWAP[name] : name]];
    }),
  ) as Roles;
}

export function tokensFor(colors: WadaColor[], mode: Mode, overrides: RoleOverrides, swapped: boolean): RoleTokens {
  const roles = resolveRoles(colors, mode, overrides, swapped);
  return Object.fromEntries(ROLE_NAMES.map((name) => [name, roles[name].hex])) as RoleTokens;
}
