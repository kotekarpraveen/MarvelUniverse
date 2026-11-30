import type { CSSProperties } from 'react';

export function portalVars(
  primary = '#38BDF8',
  secondary = '#E2B76E',
): CSSProperties {
  return {
    '--portal-primary': primary,
    '--portal-secondary': secondary,
  } as CSSProperties;
}
