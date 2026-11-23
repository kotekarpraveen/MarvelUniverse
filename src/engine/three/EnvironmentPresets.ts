import type { EnvironmentPresetId } from '../../types/multiverse';

export interface EnvironmentRecipe {
  id: EnvironmentPresetId;
  name: string;
  fogHex: string;
  fogDensity: number;
  nebulaDeep: string;
  nebulaPrimary: string;
  nebulaAccent: string;
  nebulaHighlight: string;
  keyLightHex: string;
  keyIntensity: number;
  hemiSkyHex: string;
  hemiGroundHex: string;
  rimLightHex: string;
  shaftHex: string;
  particleHex: string;
}

export const ENVIRONMENT_RECIPES: Record<EnvironmentPresetId, EnvironmentRecipe> = {
  'cosmic-blue': {
    id: 'cosmic-blue',
    name: 'MCU Cosmic Gateway',
    fogHex: '#040814',
    fogDensity: 0.022,
    nebulaDeep: '#04060B',
    nebulaPrimary: '#0E244E',
    nebulaAccent: '#251A4A',
    nebulaHighlight: '#38BDF8',
    keyLightHex: '#F3E5D0',
    keyIntensity: 1.75,
    hemiSkyHex: '#5FA8E8',
    hemiGroundHex: '#0A1020',
    rimLightHex: '#38BDF8',
    shaftHex: '#38BDF8',
    particleHex: '#93C5FD',
  },
  'golden-celestial': {
    id: 'golden-celestial',
    name: 'X-Men Amber Sanctuary',
    fogHex: '#0D0A06',
    fogDensity: 0.02,
    nebulaDeep: '#070503',
    nebulaPrimary: '#2F2110',
    nebulaAccent: '#1B2542',
    nebulaHighlight: '#E2B76E',
    keyLightHex: '#FFE4B8',
    keyIntensity: 2.0,
    hemiSkyHex: '#E2B76E',
    hemiGroundHex: '#120C06',
    rimLightHex: '#F6C978',
    shaftHex: '#E2B76E',
    particleHex: '#FDE68A',
  },
  'violet-multiverse': {
    id: 'violet-multiverse',
    name: 'Astral Multiverse Nexus',
    fogHex: '#080514',
    fogDensity: 0.023,
    nebulaDeep: '#05030D',
    nebulaPrimary: '#24144C',
    nebulaAccent: '#132850',
    nebulaHighlight: '#A78BFA',
    keyLightHex: '#E9DDFF',
    keyIntensity: 1.7,
    hemiSkyHex: '#818CF8',
    hemiGroundHex: '#0F081E',
    rimLightHex: '#A855F7',
    shaftHex: '#8B5CF6',
    particleHex: '#C4B5FD',
  },
  'dramatic-crimson': {
    id: 'dramatic-crimson',
    name: 'Spider-Man Metropolis Rift',
    fogHex: '#10050A',
    fogDensity: 0.024,
    nebulaDeep: '#080306',
    nebulaPrimary: '#3D0F1E',
    nebulaAccent: '#131D3A',
    nebulaHighlight: '#E11D48',
    keyLightHex: '#FFD5CC',
    keyIntensity: 1.85,
    hemiSkyHex: '#E11D48',
    hemiGroundHex: '#12070C',
    rimLightHex: '#38BDF8',
    shaftHex: '#C81E3A',
    particleHex: '#FDA4AF',
  },
  'celestial-cosmos': {
    id: 'celestial-cosmos',
    name: 'Cosmic & Celestial Expanse',
    fogHex: '#050918',
    fogDensity: 0.019,
    nebulaDeep: '#030612',
    nebulaPrimary: '#172554',
    nebulaAccent: '#3B2810',
    nebulaHighlight: '#FBBF24',
    keyLightHex: '#FFF1D6',
    keyIntensity: 2.05,
    hemiSkyHex: '#60A5FA',
    hemiGroundHex: '#140F08',
    rimLightHex: '#F59E0B',
    shaftHex: '#FDE68A',
    particleHex: '#FDE68A',
  },
  'dark-dimension': {
    id: 'dark-dimension',
    name: 'Dark Dimension Abyss',
    fogHex: '#07040E',
    fogDensity: 0.026,
    nebulaDeep: '#030208',
    nebulaPrimary: '#2A0D36',
    nebulaAccent: '#420B1C',
    nebulaHighlight: '#C81E3A',
    keyLightHex: '#F5C4D4',
    keyIntensity: 1.6,
    hemiSkyHex: '#9333EA',
    hemiGroundHex: '#14050B',
    rimLightHex: '#C81E3A',
    shaftHex: '#9333EA',
    particleHex: '#D8B4FE',
  },
};
