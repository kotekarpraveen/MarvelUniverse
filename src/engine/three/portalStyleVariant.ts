export type PortalStyleVariant =
  | 'arcane-citadel'
  | 'celestial-obelisk'
  | 'kinetic-rift'
  | 'obsidian-vortex'
  | 'astral-prism'
  | 'gothic-arch';

export function resolvePortalStyleVariant(universeId?: string): PortalStyleVariant {
  switch (universeId) {
    case 'xmen-earth-10005':
      return 'celestial-obelisk';
    case 'spider-continuities':
      return 'kinetic-rift';
    case 'ssu-earth-688':
      return 'obsidian-vortex';
    case 'alternate-realities-nexus':
      return 'astral-prism';
    case 'other-marvel-continuities':
      return 'gothic-arch';
    case 'mcu-earth-199999':
    default:
      return 'arcane-citadel';
  }
}
