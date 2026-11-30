import * as THREE from 'three';
import {
  createPortalDistortionMembraneMaterial,
  createPortalEnergyRingMaterial,
  createPortraitPortalMaterial,
} from '../shaders/portalShaders';
import { toDirectTmdbUrl } from '../../data/visualAssetRegistry';

export type PortalStyleVariant =
  | 'arcane-citadel'
  | 'celestial-obelisk'
  | 'kinetic-rift'
  | 'obsidian-vortex'
  | 'astral-prism'
  | 'gothic-arch';

export interface PortalInstanceConfig {
  id: string;
  label: string;
  sublabel: string;
  meta: string;
  portraitUrl: string;
  primaryHex: string;
  secondaryHex: string;
  radius?: number;
  position: [number, number, number];
  rotationY?: number;
  styleVariant?: PortalStyleVariant;
  entityType: 'universe' | 'character' | 'movie';
  entityId: string;
}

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

export interface PortalAssembly {
  id: string;
  config: PortalInstanceConfig;
  group: THREE.Group;
  outerRing: THREE.Mesh;
  gyroRing: THREE.Group;
  innerArcRing: THREE.Group;
  orbitMonoliths: THREE.Group;
  rimSparks: THREE.Group;
  energyMaterial: THREE.ShaderMaterial;
  portraitMaterial: THREE.ShaderMaterial;
  membraneMaterial: THREE.ShaderMaterial;
  portalLight: THREE.PointLight | null;
  hitProxy: THREE.Mesh;
  hoverAmount: number;
  targetHover: number;
  openProgress: number;
  targetOpen: number;
  setPortraitTexture: (tex: THREE.Texture) => void;
  setColors: (primaryHex: string, secondaryHex: string) => void;
  dispose: () => void;
}

export function createDimensionalPortal(
  config: PortalInstanceConfig,
  textureCache: Map<string, THREE.Texture>,
  textureLoader: THREE.TextureLoader,
  maxAnisotropy: number,
  includePointLight = false,
): PortalAssembly {
  const radius = config.radius ?? 2.28;
  const style: PortalStyleVariant = config.styleVariant ?? 'arcane-citadel';
  const group = new THREE.Group();
  group.position.set(...config.position);
  if (config.rotationY) group.rotation.y = config.rotationY;

  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  // Calibrated PBR chassis materials with distinct finishes per reality
  const chassisColorMap: Record<PortalStyleVariant, string> = {
    'arcane-citadel': '#1A2438',
    'celestial-obelisk': '#382B1E',
    'kinetic-rift': '#1C1429',
    'obsidian-vortex': '#101018',
    'astral-prism': '#1D2D46',
    'gothic-arch': '#16141C',
  };

  const accentFinishMap: Record<PortalStyleVariant, string> = {
    'arcane-citadel': '#9B7B4E',
    'celestial-obelisk': '#B88944',
    'kinetic-rift': '#B02A47',
    'obsidian-vortex': '#554E8C',
    'astral-prism': '#94B8D8',
    'gothic-arch': '#9A253A',
  };

  const outerMetalMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(chassisColorMap[style]),
    metalness: 0.92,
    roughness: style === 'obsidian-vortex' ? 0.14 : 0.22,
    clearcoat: 0.72,
    clearcoatRoughness: 0.18,
  });
  disposableMats.push(outerMetalMat);

  const warmAccentMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(accentFinishMap[style]),
    metalness: 0.9,
    roughness: 0.24,
    clearcoat: 0.55,
  });
  disposableMats.push(warmAccentMat);

  const obsidianMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#080B13'),
    metalness: 0.12,
    roughness: 0.82,
  });
  disposableMats.push(obsidianMat);

  const accentMetalMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#2B3952'),
    emissive: new THREE.Color(config.primaryHex),
    emissiveIntensity: 0.3,
    metalness: 0.9,
    roughness: 0.22,
  });
  disposableMats.push(accentMetalMat);

  // 1. Primary outer beveled chassis — distinct polygon geometry per universe archetype!
  const tubularSegments =
    style === 'celestial-obelisk'
      ? 8
      : style === 'astral-prism'
        ? 6
        : style === 'gothic-arch'
          ? 12
          : 84;
  const outerRingGeo = new THREE.TorusGeometry(
    radius,
    radius * (style === 'celestial-obelisk' ? 0.1 : 0.086),
    style === 'celestial-obelisk' || style === 'astral-prism' ? 12 : 26,
    tubularSegments,
  );
  disposableGeos.push(outerRingGeo);
  const outerRing = new THREE.Mesh(outerRingGeo, outerMetalMat);
  if (style === 'celestial-obelisk') {
    outerRing.rotation.z = Math.PI / 8;
  } else if (style === 'astral-prism') {
    outerRing.rotation.z = Math.PI / 6;
  }
  group.add(outerRing);

  // 2. Recessed matte obsidian collar
  const innerCollarGeo = new THREE.TorusGeometry(
    radius * 0.89,
    radius * 0.054,
    16,
    style === 'astral-prism' ? 6 : style === 'celestial-obelisk' ? 8 : 64,
  );
  disposableGeos.push(innerCollarGeo);
  const innerCollar = new THREE.Mesh(innerCollarGeo, obsidianMat);
  innerCollar.position.z = -0.1;
  if (style === 'celestial-obelisk') innerCollar.rotation.z = Math.PI / 8;
  if (style === 'astral-prism') innerCollar.rotation.z = Math.PI / 6;
  group.add(innerCollar);

  // 3. Deep 3D dimensional tunnel chamber wall behind the ring for real parallax depth
  const chamberWallGeo = new THREE.CylinderGeometry(
    radius * 0.88,
    radius * 0.66,
    radius * 0.72,
    48,
    1,
    true,
  );
  chamberWallGeo.rotateX(Math.PI / 2);
  disposableGeos.push(chamberWallGeo);
  const chamberWallMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#050812'),
    emissive: new THREE.Color(config.primaryHex),
    emissiveIntensity: 0.09,
    metalness: 0.45,
    roughness: 0.6,
    side: THREE.BackSide,
  });
  disposableMats.push(chamberWallMat);
  const chamberWall = new THREE.Mesh(chamberWallGeo, chamberWallMat);
  chamberWall.position.z = -radius * 0.36;
  group.add(chamberWall);

  // Deep recessed backdrop glowing ring inside tunnel
  const innerDepthRingGeo = new THREE.TorusGeometry(radius * 0.68, radius * 0.015, 10, 48);
  disposableGeos.push(innerDepthRingGeo);
  const innerDepthRingMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(config.secondaryHex),
    transparent: true,
    opacity: 0.44,
    blending: THREE.AdditiveBlending,
  });
  disposableMats.push(innerDepthRingMat);
  const innerDepthRing = new THREE.Mesh(innerDepthRingGeo, innerDepthRingMat);
  innerDepthRing.position.z = -radius * 0.56;
  group.add(innerDepthRing);

  // 4. Distinct Architectural Framing Groups per Style Variant
  const gyroRing = new THREE.Group();
  const innerArcRing = new THREE.Group();
  const orbitMonoliths = new THREE.Group();

  if (style === 'arcane-citadel') {
    // MCU: 4 cardinal clamps + 16 radial precision fins + 3 bronze telemetry arcs + 3 basalt monoliths
    const clampGeo = new THREE.BoxGeometry(radius * 0.28, radius * 0.14, radius * 0.22);
    disposableGeos.push(clampGeo);
    for (let i = 0; i < 4; i++) {
      const theta = (i / 4) * Math.PI * 2;
      const clamp = new THREE.Mesh(clampGeo, i % 2 === 0 ? warmAccentMat : outerMetalMat);
      clamp.position.set(Math.cos(theta) * radius * 1.02, Math.sin(theta) * radius * 1.02, 0.04);
      clamp.rotation.z = theta + Math.PI / 2;
      group.add(clamp);
    }

    const fineRingGeo = new THREE.TorusGeometry(radius * 1.13, radius * 0.018, 12, 84);
    disposableGeos.push(fineRingGeo);
    gyroRing.add(new THREE.Mesh(fineRingGeo, accentMetalMat));

    const pylonGeo = new THREE.BoxGeometry(radius * 0.046, radius * 0.19, radius * 0.08);
    disposableGeos.push(pylonGeo);
    for (let i = 0; i < 16; i++) {
      const theta = (i / 16) * Math.PI * 2;
      const pylon = new THREE.Mesh(
        pylonGeo,
        i % 4 === 0 ? warmAccentMat : i % 2 === 0 ? accentMetalMat : outerMetalMat,
      );
      pylon.position.set(Math.cos(theta) * radius * 1.09, Math.sin(theta) * radius * 1.09, 0.04);
      pylon.rotation.z = theta + Math.PI / 2;
      gyroRing.add(pylon);
    }

    const arcGeo = new THREE.TorusGeometry(radius * 0.955, radius * 0.01, 10, 40, Math.PI * 0.42);
    disposableGeos.push(arcGeo);
    for (let i = 0; i < 3; i++) {
      const arc = new THREE.Mesh(arcGeo, warmAccentMat);
      arc.rotation.z = (i / 3) * Math.PI * 2;
      arc.position.z = 0.09;
      innerArcRing.add(arc);
    }

    const shardGeo = new THREE.OctahedronGeometry(radius * 0.082, 0);
    shardGeo.scale(0.62, 1.9, 0.62);
    disposableGeos.push(shardGeo);
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * Math.PI * 2 + 0.4;
      const shard = new THREE.Mesh(shardGeo, i === 0 ? warmAccentMat : obsidianMat);
      shard.position.set(Math.cos(angle) * radius * 1.32, Math.sin(angle) * radius * 1.32, (i - 1) * 0.3);
      shard.rotation.set(0.35 * i, 0.5 * i, angle);
      orbitMonoliths.add(shard);
    }
  } else if (style === 'celestial-obelisk') {
    // Fox X-Men: Octagonal bronze sanctuary frame + 8 bold chevron bastions + twin sentinel pillars
    const bastionGeo = new THREE.BoxGeometry(radius * 0.24, radius * 0.16, radius * 0.26);
    disposableGeos.push(bastionGeo);
    for (let i = 0; i < 8; i++) {
      const theta = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const bastion = new THREE.Mesh(bastionGeo, i % 2 === 0 ? warmAccentMat : outerMetalMat);
      bastion.position.set(Math.cos(theta) * radius * 1.04, Math.sin(theta) * radius * 1.04, 0.02);
      bastion.rotation.z = theta + Math.PI / 2;
      group.add(bastion);
    }

    // Twin vertical flanking monolithic pillars (Cerebro / Sanctuary heritage)
    const pillarGeo = new THREE.BoxGeometry(radius * 0.12, radius * 1.65, radius * 0.18);
    disposableGeos.push(pillarGeo);
    const leftPillar = new THREE.Mesh(pillarGeo, obsidianMat);
    leftPillar.position.set(-radius * 1.24, 0, -0.18);
    const rightPillar = new THREE.Mesh(pillarGeo, obsidianMat);
    rightPillar.position.set(radius * 1.24, 0, -0.18);
    group.add(leftPillar, rightPillar);

    // Outer octagonal telemetry halo
    const octHaloGeo = new THREE.TorusGeometry(radius * 1.17, radius * 0.022, 8, 8);
    disposableGeos.push(octHaloGeo);
    gyroRing.add(new THREE.Mesh(octHaloGeo, warmAccentMat));

    // Inner X-cross axial bars recessed behind rim
    const xArcGeo = new THREE.TorusGeometry(radius * 0.94, radius * 0.014, 8, 32, Math.PI * 0.28);
    disposableGeos.push(xArcGeo);
    for (let i = 0; i < 4; i++) {
      const arc = new THREE.Mesh(xArcGeo, warmAccentMat);
      arc.rotation.z = (i / 4) * Math.PI * 2 + Math.PI / 4;
      arc.position.z = 0.08;
      innerArcRing.add(arc);
    }

    const prismGeo = new THREE.BoxGeometry(radius * 0.09, radius * 0.34, radius * 0.09);
    disposableGeos.push(prismGeo);
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      const orbiter = new THREE.Mesh(prismGeo, warmAccentMat);
      orbiter.position.set(Math.cos(angle) * radius * 1.38, Math.sin(angle) * radius * 1.38, 0.14);
      orbiter.rotation.z = angle;
      orbitMonoliths.add(orbiter);
    }
  } else if (style === 'kinetic-rift') {
    // Spider-Man & Spider-Verse: Dual tilted kinetic rings + 12 luminous web-filament struts
    const tiltedRingGeo = new THREE.TorusGeometry(radius * 1.16, radius * 0.019, 12, 72);
    disposableGeos.push(tiltedRingGeo);
    const ringA = new THREE.Mesh(tiltedRingGeo, warmAccentMat);
    ringA.rotation.x = 0.28;
    ringA.rotation.y = 0.2;
    const ringB = new THREE.Mesh(tiltedRingGeo, accentMetalMat);
    ringB.rotation.x = -0.26;
    ringB.rotation.y = -0.22;
    gyroRing.add(ringA, ringB);

    const strutGeo = new THREE.CylinderGeometry(radius * 0.01, radius * 0.01, radius * 0.42, 6);
    disposableGeos.push(strutGeo);
    for (let i = 0; i < 12; i++) {
      const theta = (i / 12) * Math.PI * 2;
      const strut = new THREE.Mesh(strutGeo, i % 2 === 0 ? warmAccentMat : accentMetalMat);
      strut.position.set(Math.cos(theta) * radius * 1.07, Math.sin(theta) * radius * 1.07, 0.06);
      strut.rotation.z = theta + (i % 2 === 0 ? 0.42 : -0.42);
      innerArcRing.add(strut);
    }

    const diamondGeo = new THREE.OctahedronGeometry(radius * 0.075, 0);
    disposableGeos.push(diamondGeo);
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const node = new THREE.Mesh(diamondGeo, i % 2 === 0 ? warmAccentMat : accentMetalMat);
      node.position.set(
        Math.cos(angle) * radius * 1.32,
        Math.sin(angle) * radius * 1.32,
        Math.sin(angle * 2) * 0.25,
      );
      orbitMonoliths.add(node);
    }
  } else if (style === 'obsidian-vortex') {
    // Sony SSU (Earth-688): Asymmetric jagged obsidian-cobalt vortex blades
    const fangGeo = new THREE.ConeGeometry(radius * 0.075, radius * 0.42, 5);
    disposableGeos.push(fangGeo);
    for (let i = 0; i < 10; i++) {
      const theta = (i / 10) * Math.PI * 2;
      const fang = new THREE.Mesh(fangGeo, i % 2 === 0 ? obsidianMat : warmAccentMat);
      const rDist = radius * (1.06 + (i % 3) * 0.05);
      fang.position.set(Math.cos(theta) * rDist, Math.sin(theta) * rDist, ((i % 2) - 0.5) * 0.14);
      fang.rotation.z = theta - Math.PI / 2 + 0.38;
      gyroRing.add(fang);
    }

    const darkArcGeo = new THREE.TorusGeometry(radius * 0.96, radius * 0.018, 10, 44, Math.PI * 0.6);
    disposableGeos.push(darkArcGeo);
    for (let i = 0; i < 2; i++) {
      const arc = new THREE.Mesh(darkArcGeo, accentMetalMat);
      arc.rotation.z = i * Math.PI + 0.5;
      arc.position.z = 0.08;
      innerArcRing.add(arc);
    }

    const shardGeo = new THREE.TetrahedronGeometry(radius * 0.11, 0);
    disposableGeos.push(shardGeo);
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2 + 0.3;
      const shard = new THREE.Mesh(shardGeo, obsidianMat);
      shard.position.set(Math.cos(angle) * radius * 1.34, Math.sin(angle) * radius * 1.34, 0.18);
      shard.rotation.set(angle, angle * 0.6, 0.4);
      orbitMonoliths.add(shard);
    }
  } else if (style === 'astral-prism') {
    // Fantastic Four & Alternate Realities: Retro-futuristic hexagonal chassis + dual planetary orbital rings
    const hexFrameGeo = new THREE.TorusGeometry(radius * 1.15, radius * 0.02, 10, 6);
    disposableGeos.push(hexFrameGeo);
    const hexFrame = new THREE.Mesh(hexFrameGeo, warmAccentMat);
    hexFrame.rotation.z = Math.PI / 6;
    gyroRing.add(hexFrame);

    // Dual inclined orbital atomic/cosmic rings
    const orbitGeo = new THREE.TorusGeometry(radius * 1.28, radius * 0.012, 10, 84);
    disposableGeos.push(orbitGeo);
    const orbitA = new THREE.Mesh(orbitGeo, accentMetalMat);
    orbitA.rotation.set(0.65, 0.32, 0.2);
    const orbitB = new THREE.Mesh(orbitGeo, warmAccentMat);
    orbitB.rotation.set(-0.62, -0.35, -0.2);
    orbitMonoliths.add(orbitA, orbitB);

    const nodeGeo = new THREE.BoxGeometry(radius * 0.15, radius * 0.07, radius * 0.16);
    disposableGeos.push(nodeGeo);
    for (let i = 0; i < 6; i++) {
      const theta = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const vertexCap = new THREE.Mesh(nodeGeo, warmAccentMat);
      vertexCap.position.set(Math.cos(theta) * radius * 1.02, Math.sin(theta) * radius * 1.02, 0.05);
      vertexCap.rotation.z = theta + Math.PI / 2;
      innerArcRing.add(vertexCap);
    }
  } else {
    // gothic-arch (Blade & Independent): Sharp forged crown spikes + twin obsidian sword pillars
    const spikeGeo = new THREE.ConeGeometry(radius * 0.052, radius * 0.34, 4);
    disposableGeos.push(spikeGeo);
    for (let i = 0; i < 12; i++) {
      const theta = (i / 12) * Math.PI * 2;
      const spike = new THREE.Mesh(spikeGeo, i % 3 === 0 ? warmAccentMat : outerMetalMat);
      spike.position.set(Math.cos(theta) * radius * 1.11, Math.sin(theta) * radius * 1.11, 0.03);
      spike.rotation.z = theta - Math.PI / 2;
      gyroRing.add(spike);
    }

    const bladeGeo = new THREE.BoxGeometry(radius * 0.06, radius * 1.48, radius * 0.1);
    disposableGeos.push(bladeGeo);
    const bladeL = new THREE.Mesh(bladeGeo, warmAccentMat);
    bladeL.position.set(-radius * 1.16, 0, 0.08);
    bladeL.rotation.z = 0.08;
    const bladeR = new THREE.Mesh(bladeGeo, warmAccentMat);
    bladeR.position.set(radius * 1.16, 0, 0.08);
    bladeR.rotation.z = -0.08;
    group.add(bladeL, bladeR);

    const gothicArcGeo = new THREE.TorusGeometry(radius * 0.96, radius * 0.012, 8, 24, Math.PI * 0.5);
    disposableGeos.push(gothicArcGeo);
    for (let i = 0; i < 2; i++) {
      const arc = new THREE.Mesh(gothicArcGeo, accentMetalMat);
      arc.rotation.z = i * Math.PI + Math.PI * 0.25;
      arc.position.z = 0.09;
      innerArcRing.add(arc);
    }

    const shardGeo = new THREE.OctahedronGeometry(radius * 0.08, 0);
    shardGeo.scale(0.5, 2.1, 0.5);
    disposableGeos.push(shardGeo);
    for (let i = 0; i < 2; i++) {
      const shard = new THREE.Mesh(shardGeo, obsidianMat);
      shard.position.set(0, (i === 0 ? 1 : -1) * radius * 1.34, 0.1);
      orbitMonoliths.add(shard);
    }
  }

  group.add(gyroRing);
  group.add(innerArcRing);
  group.add(orbitMonoliths);

  // 7. Circumference luminous energy sparks orbiting the portal edge
  const rimSparks = new THREE.Group();
  const sparkGeo = new THREE.OctahedronGeometry(radius * 0.022, 0);
  disposableGeos.push(sparkGeo);
  const sparkMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(config.primaryHex),
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
  });
  disposableMats.push(sparkMat);
  for (let i = 0; i < 14; i++) {
    const theta = (i / 14) * Math.PI * 2;
    const spark = new THREE.Mesh(sparkGeo, sparkMat);
    const radOffset = radius * (0.94 + (i % 3) * 0.09);
    spark.position.set(
      Math.cos(theta) * radOffset,
      Math.sin(theta) * radOffset,
      ((i % 5) - 2) * 0.14,
    );
    rimSparks.add(spark);
  }
  group.add(rimSparks);

  // 8. Glowing custom GLSL dimensional plasma energy corona
  const energyGeo = new THREE.PlaneGeometry(radius * 2.85, radius * 2.85);
  disposableGeos.push(energyGeo);
  const energyMaterial = createPortalEnergyRingMaterial(
    config.primaryHex,
    config.secondaryHex,
  );
  disposableMats.push(energyMaterial);
  const energyMesh = new THREE.Mesh(energyGeo, energyMaterial);
  energyMesh.position.z = 0.08;
  energyMesh.renderOrder = 3;
  group.add(energyMesh);

  // 9. Recessed Character Portrait Plane sitting physically inside the 3D chamber
  const portraitGeo = new THREE.CircleGeometry(radius * 0.855, 64);
  disposableGeos.push(portraitGeo);
  const cachedTex = textureCache.get(config.portraitUrl) ?? null;
  const portraitMaterial = createPortraitPortalMaterial(cachedTex, config.primaryHex);
  disposableMats.push(portraitMaterial);
  const portraitMesh = new THREE.Mesh(portraitGeo, portraitMaterial);
  portraitMesh.position.z = -radius * 0.2;
  portraitMesh.renderOrder = 1;
  group.add(portraitMesh);

  let isDisposed = false;

  const applyTexture = (tex: THREE.Texture) => {
    if (isDisposed) return;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    portraitMaterial.uniforms.uMap.value = tex;
    portraitMaterial.uniforms.uHasMap.value = 1.0;
  };

  if (cachedTex) {
    applyTexture(cachedTex);
  } else if (config.portraitUrl) {
    const loadInitialTexture = (url: string, allowFallback: boolean) => {
      textureLoader.load(
        url,
        (loaded) => {
          textureCache.set(config.portraitUrl, loaded);
          if (!isDisposed) {
            applyTexture(loaded);
          }
        },
        undefined,
        () => {
          if (!allowFallback || isDisposed) return;
          const direct = toDirectTmdbUrl(url);
          if (direct && direct !== url) {
            loadInitialTexture(direct, false);
          }
        },
      );
    };
    loadInitialTexture(config.portraitUrl, true);
  }

  // 10. Curved refractive dimensional distortion glass membrane in front of portrait
  const membraneGeo = new THREE.SphereGeometry(
    radius * 0.88,
    32,
    24,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.36,
  );
  membraneGeo.rotateX(Math.PI / 2);
  membraneGeo.scale(1, 1, 0.28);
  disposableGeos.push(membraneGeo);
  const membraneMaterial = createPortalDistortionMembraneMaterial(config.primaryHex);
  disposableMats.push(membraneMaterial);
  const membraneMesh = new THREE.Mesh(membraneGeo, membraneMaterial);
  membraneMesh.position.z = -0.02;
  membraneMesh.renderOrder = 2;
  group.add(membraneMesh);

  // 11. Optional localized accent point light reacting to hover energy
  let portalLight: THREE.PointLight | null = null;
  if (includePointLight) {
    portalLight = new THREE.PointLight(new THREE.Color(config.primaryHex), 2.6, 15, 2);
    portalLight.position.set(0, 0, 1.5);
    group.add(portalLight);
  }

  // 12. Dedicated invisible simplified raycast proxy collider on Layer 1
  const hitGeo = new THREE.CylinderGeometry(radius * 1.1, radius * 1.1, 0.55, 24);
  hitGeo.rotateX(Math.PI / 2);
  disposableGeos.push(hitGeo);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  disposableMats.push(hitMat);
  const hitProxy = new THREE.Mesh(hitGeo, hitMat);
  hitProxy.layers.set(1);
  hitProxy.userData = { portalId: config.id };
  group.add(hitProxy);

  const setColors = (primaryHex: string, secondaryHex: string) => {
    energyMaterial.uniforms.uColorA.value.set(primaryHex);
    energyMaterial.uniforms.uColorB.value.set(secondaryHex);
    portraitMaterial.uniforms.uRimColor.value.set(primaryHex);
    membraneMaterial.uniforms.uColor.value.set(primaryHex);
    accentMetalMat.emissive.set(primaryHex);
    chamberWallMat.emissive.set(primaryHex);
    innerDepthRingMat.color.set(secondaryHex);
    sparkMat.color.set(primaryHex);
    if (portalLight) portalLight.color.set(primaryHex);
  };

  return {
    id: config.id,
    config,
    group,
    outerRing,
    gyroRing,
    innerArcRing,
    orbitMonoliths,
    rimSparks,
    energyMaterial,
    portraitMaterial,
    membraneMaterial,
    portalLight,
    hitProxy,
    hoverAmount: 0,
    targetHover: 0,
    openProgress: 1,
    targetOpen: 1,
    setPortraitTexture: applyTexture,
    setColors,
    dispose: () => {
      isDisposed = true;
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
    },
  };
}
