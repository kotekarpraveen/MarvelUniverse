import * as THREE from 'three';
import {
  createPathwayRibbonMaterial,
  createVolumetricShaftMaterial,
} from '../shaders/portalShaders';
import type { EnvironmentArchetype } from '../../types/multiverse';

export interface TimelineBranchCameraTarget {
  cameraPos: [number, number, number];
  cameraLookAt: [number, number, number];
}

export const TIMELINE_BRANCH_CAMERA_TARGETS: TimelineBranchCameraTarget[] = [
  // 0: Marvel Cinematic Universe (Main Spine)
  { cameraPos: [0, 0.7, 10.6], cameraLookAt: [0, 0.1, -2.5] },
  // 1: X-Men Continuity (Upper Amber Branch)
  { cameraPos: [3.2, 2.7, 9.2], cameraLookAt: [5.5, 2.9, -5.2] },
  // 2: Spider-Man Continuities (Lower Crimson Branch)
  { cameraPos: [3.4, -1.6, 9.2], cameraLookAt: [6.2, -2.5, -5.6] },
  // 3: Sony Spider-Man Universe (Deep Crimson-Violet Branch)
  { cameraPos: [-3.4, -1.8, 9.8], cameraLookAt: [-4.8, -1.5, -5.4] },
  // 4: Alternate Realities & Crossovers (Upper Violet Branch)
  { cameraPos: [4.8, 2.2, 9.6], cameraLookAt: [8.2, 2.8, -6.8] },
  // 5: Other Marvel Continuities (Outer Astral Branch)
  { cameraPos: [-4.2, 1.8, 10.4], cameraLookAt: [-5.6, 1.4, -5.8] },
];

export interface WorldArchitectureRig {
  root: THREE.Group;
  groups: Record<EnvironmentArchetype, THREE.Group>;
  timelineGroup: THREE.Group;
  shaftMaterials: THREE.ShaderMaterial[];
  pathwayMaterials: THREE.ShaderMaterial[];
  darkShards: THREE.InstancedMesh;
  shardMatricesData: {
    basePos: THREE.Vector3;
    rotSpeed: THREE.Vector3;
    scale: THREE.Vector3;
    phase: number;
  }[];
  celestialGroup: THREE.Group;
  cosmicRing: THREE.Mesh;
  nexusCore: THREE.Group;
  wakandaSonicRing: THREE.Group;
  mysticMandalaGroup: THREE.Group;
  setActiveArchetype: (archetype: EnvironmentArchetype | 'timeline') => void;
  dispose: () => void;
}

export function buildWorldArchitectures(): WorldArchitectureRig {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const shaftMaterials: THREE.ShaderMaterial[] = [];
  const pathwayMaterials: THREE.ShaderMaterial[] = [];

  // Shared PBR architectural materials with strong roughness/metalness contrast
  const brushedTitanMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#182234'),
    metalness: 0.9,
    roughness: 0.24,
    clearcoat: 0.4,
  });
  const warmStoneMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#272017'),
    metalness: 0.25,
    roughness: 0.72,
  });
  const celestialGoldTrimMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#B88B44'),
    emissive: new THREE.Color('#5A3D12'),
    emissiveIntensity: 0.35,
    metalness: 0.94,
    roughness: 0.2,
  });
  const obsidianBasaltMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#0E0A16'),
    emissive: new THREE.Color('#2B091D'),
    emissiveIntensity: 0.25,
    metalness: 0.22,
    roughness: 0.82,
  });
  const vibraniumVioletMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#7C3AED'),
    emissive: new THREE.Color('#9333EA'),
    emissiveIntensity: 0.7,
    metalness: 0.82,
    roughness: 0.18,
    clearcoat: 0.85,
  });
  const skylineGlassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#0E1A2E'),
    emissive: new THREE.Color('#143055'),
    emissiveIntensity: 0.28,
    metalness: 0.85,
    roughness: 0.16,
    clearcoat: 0.9,
  });
  mats.push(
    brushedTitanMat,
    warmStoneMat,
    celestialGoldTrimMat,
    obsidianBasaltMat,
    vibraniumVioletMat,
    skylineGlassMat,
  );

  // Shared volumetric shaft geometry
  const shaftGeo = new THREE.CylinderGeometry(0.6, 4.6, 22, 24, 1, true);
  geos.push(shaftGeo);

  // 1. COSMIC GATEWAY ARCHETYPE — suspended monumental orbital ring & volumetric light shafts
  const cosmicGroup = new THREE.Group();
  const outerHorizonRingGeo = new THREE.TorusGeometry(11.5, 0.14, 16, 120);
  geos.push(outerHorizonRingGeo);
  const cosmicRing = new THREE.Mesh(outerHorizonRingGeo, brushedTitanMat);
  cosmicRing.position.set(0, 0.4, -7.5);
  cosmicRing.rotation.set(0.24, -0.12, 0);
  cosmicGroup.add(cosmicRing);

  const secondaryArchGeo = new THREE.TorusGeometry(8.8, 0.06, 12, 96, Math.PI * 1.45);
  geos.push(secondaryArchGeo);
  const secondaryArch = new THREE.Mesh(secondaryArchGeo, celestialGoldTrimMat);
  secondaryArch.position.set(0, 0.3, -5.8);
  secondaryArch.rotation.set(-0.2, 0.35, 0.8);
  cosmicGroup.add(secondaryArch);

  const shaftMatA = createVolumetricShaftMaterial('#38BDF8');
  const shaftMatB = createVolumetricShaftMaterial('#E2B76E');
  shaftMaterials.push(shaftMatA, shaftMatB);
  mats.push(shaftMatA, shaftMatB);

  const shaftA = new THREE.Mesh(shaftGeo, shaftMatA);
  shaftA.position.set(-4.5, 4.2, -5.5);
  shaftA.rotation.z = -0.34;
  cosmicGroup.add(shaftA);

  const shaftB = new THREE.Mesh(shaftGeo, shaftMatB);
  shaftB.position.set(5.0, 3.8, -6.5);
  shaftB.rotation.z = 0.28;
  cosmicGroup.add(shaftB);
  root.add(cosmicGroup);

  // 2. CELESTIAL REALM ARCHETYPE (X-Men Sanctuary) — floating monumental amphitheater of golden-trimmed monoliths
  const celestialGroup = new THREE.Group();
  const pillarGeo = new THREE.BoxGeometry(0.95, 7.6, 0.95);
  const capGeo = new THREE.BoxGeometry(1.22, 0.28, 1.22);
  geos.push(pillarGeo, capGeo);

  for (let i = 0; i < 6; i++) {
    const t = (i / 5 - 0.5) * Math.PI * 0.92;
    const radius = 10.5;
    const monolith = new THREE.Group();
    const shaftMesh = new THREE.Mesh(pillarGeo, warmStoneMat);
    const capTop = new THREE.Mesh(capGeo, celestialGoldTrimMat);
    capTop.position.y = 3.92;
    const capBot = new THREE.Mesh(capGeo, celestialGoldTrimMat);
    capBot.position.y = -3.92;
    monolith.add(shaftMesh, capTop, capBot);
    monolith.position.set(
      Math.sin(t) * radius,
      -0.8 + Math.cos(i * 1.4) * 1.2,
      -Math.cos(t) * radius + 1.5,
    );
    monolith.lookAt(0, 0, 2);
    celestialGroup.add(monolith);
  }

  const celShaftMat = createVolumetricShaftMaterial('#E2B76E');
  shaftMaterials.push(celShaftMat);
  mats.push(celShaftMat);
  const celShaft = new THREE.Mesh(shaftGeo, celShaftMat);
  celShaft.position.set(0, 5.2, -4.8);
  celShaft.scale.set(1.6, 1.15, 1.6);
  celestialGroup.add(celShaft);
  root.add(celestialGroup);

  // 3. MULTIVERSE NEXUS ARCHETYPE — central luminous core + 6 curved branching dimensional conduits
  const nexusGroup = new THREE.Group();
  const nexusCore = new THREE.Group();
  const coreOctGeo = new THREE.OctahedronGeometry(0.92, 0);
  const coreCageGeo = new THREE.TorusGeometry(1.55, 0.04, 12, 64);
  geos.push(coreOctGeo, coreCageGeo);
  const coreCrystalMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#38BDF8'),
    emissive: new THREE.Color('#38BDF8'),
    emissiveIntensity: 0.65,
    metalness: 0.25,
    roughness: 0.12,
    clearcoat: 1.0,
  });
  mats.push(coreCrystalMat);
  nexusCore.add(new THREE.Mesh(coreOctGeo, coreCrystalMat));
  const cageA = new THREE.Mesh(coreCageGeo, brushedTitanMat);
  const cageB = new THREE.Mesh(coreCageGeo, celestialGoldTrimMat);
  cageB.rotation.x = Math.PI / 2;
  nexusCore.add(cageA, cageB);
  nexusCore.position.set(0, -2.5, -3.2);
  nexusGroup.add(nexusCore);

  const conduitEndpoints: { pos: [number, number, number]; color: string }[] = [
    { pos: [0, 1.15, 0], color: '#38BDF8' },
    { pos: [-5.8, 1.45, -2.4], color: '#E2B76E' },
    { pos: [5.8, 1.35, -2.2], color: '#C81E3A' },
    { pos: [-3.4, 0.55, -6.2], color: '#9333EA' },
    { pos: [3.5, 0.65, -6.4], color: '#818CF8' },
    { pos: [0, 3.1, -6.8], color: '#F43F5E' },
  ];

  conduitEndpoints.forEach((ep, idx) => {
    const start = new THREE.Vector3(0, -2.5, -3.2);
    const end = new THREE.Vector3(...ep.pos);
    const mid = start
      .clone()
      .lerp(end, 0.5)
      .add(new THREE.Vector3(idx % 2 === 0 ? 0.8 : -0.8, -1.2, 0.6));
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    const tubeGeo = new THREE.TubeGeometry(curve, 44, 0.055, 8, false);
    geos.push(tubeGeo);
    const pMat = createPathwayRibbonMaterial(ep.color);
    pathwayMaterials.push(pMat);
    mats.push(pMat);
    nexusGroup.add(new THREE.Mesh(tubeGeo, pMat));
  });
  root.add(nexusGroup);

  // 4. DARK DIMENSION ARCHETYPE (Spider-Man Rift & Dark Worlds) — instanced floating fractured basalt shards
  const darkGroup = new THREE.Group();
  const shardGeo = new THREE.DodecahedronGeometry(0.65, 0);
  geos.push(shardGeo);
  const shardCount = 28;
  const darkShards = new THREE.InstancedMesh(shardGeo, obsidianBasaltMat, shardCount);
  darkShards.frustumCulled = false;

  const shardMatricesData: WorldArchitectureRig['shardMatricesData'] = [];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < shardCount; i++) {
    const angle = (i / shardCount) * Math.PI * 2 + (i % 3) * 0.35;
    const rad = 5.4 + (i % 5) * 1.85;
    const y = ((i % 7) - 3) * 1.45;
    const z = -2.0 - (i % 4) * 2.5 + Math.sin(angle) * 2.2;
    const basePos = new THREE.Vector3(Math.cos(angle) * rad, y, z);
    const scale = new THREE.Vector3(
      0.55 + (i % 3) * 0.45,
      1.1 + (i % 4) * 0.6,
      0.55 + (i % 2) * 0.4,
    );
    const rotSpeed = new THREE.Vector3(
      0.06 + (i % 3) * 0.04,
      0.08 + (i % 4) * 0.03,
      0.05,
    );
    shardMatricesData.push({ basePos, rotSpeed, scale, phase: i * 0.7 });
    dummy.position.copy(basePos);
    dummy.scale.copy(scale);
    dummy.updateMatrix();
    darkShards.setMatrixAt(i, dummy.matrix);
  }
  darkShards.instanceMatrix.needsUpdate = true;
  darkGroup.add(darkShards);
  root.add(darkGroup);

  // 5. ASTRAL FRONTIER ARCHETYPE (Fantastic Four Continuity) — clean minimalist nested astrolabe rings
  const astralGroup = new THREE.Group();
  const astroRadii = [6.4, 8.6, 10.8];
  astroRadii.forEach((r, idx) => {
    const g = new THREE.TorusGeometry(r, 0.045, 12, 96);
    geos.push(g);
    const m = new THREE.Mesh(g, idx === 1 ? celestialGoldTrimMat : brushedTitanMat);
    m.position.set(0, 0, -5.5);
    m.rotation.set(0.35 * (idx + 1), 0.25 * idx, 0.15 * idx);
    astralGroup.add(m);
  });
  root.add(astralGroup);

  // 6. WAKANDA CITADEL ARCHETYPE — stepped obsidian-and-gold highland monoliths + violet vibranium sonic rings
  const wakandaGroup = new THREE.Group();
  const wakandaSpireGeo = new THREE.CylinderGeometry(0.42, 0.92, 9.2, 6);
  const wakandaBandGeo = new THREE.TorusGeometry(0.84, 0.045, 10, 32);
  geos.push(wakandaSpireGeo, wakandaBandGeo);

  for (let i = 0; i < 6; i++) {
    const angle = ((i / 5) - 0.5) * Math.PI * 0.88;
    const dist = 9.4 + (i % 2) * 1.4;
    const tower = new THREE.Group();
    const body = new THREE.Mesh(wakandaSpireGeo, obsidianBasaltMat);
    const bandA = new THREE.Mesh(wakandaBandGeo, vibraniumVioletMat);
    bandA.rotation.x = Math.PI / 2;
    bandA.position.y = 1.6;
    const bandB = new THREE.Mesh(wakandaBandGeo, celestialGoldTrimMat);
    bandB.rotation.x = Math.PI / 2;
    bandB.position.y = -0.8;
    tower.add(body, bandA, bandB);
    tower.position.set(
      Math.sin(angle) * dist,
      -2.2 + (i % 2) * 0.9,
      -Math.cos(angle) * dist + 1.0,
    );
    wakandaGroup.add(tower);
  }

  const wakandaSonicRing = new THREE.Group();
  const sonicGeoA = new THREE.TorusGeometry(6.8, 0.055, 12, 96);
  const sonicGeoB = new THREE.TorusGeometry(8.4, 0.035, 10, 96);
  geos.push(sonicGeoA, sonicGeoB);
  const sonicA = new THREE.Mesh(sonicGeoA, vibraniumVioletMat);
  const sonicB = new THREE.Mesh(sonicGeoB, celestialGoldTrimMat);
  sonicB.rotation.x = 0.25;
  wakandaSonicRing.add(sonicA, sonicB);
  wakandaSonicRing.position.set(0, 0.3, -6.2);
  wakandaGroup.add(wakandaSonicRing);

  const wakShaftMat = createVolumetricShaftMaterial('#A855F7');
  shaftMaterials.push(wakShaftMat);
  mats.push(wakShaftMat);
  const wakShaft = new THREE.Mesh(shaftGeo, wakShaftMat);
  wakShaft.position.set(0, 4.8, -5.8);
  wakShaft.scale.set(1.5, 1.15, 1.5);
  wakandaGroup.add(wakShaft);
  root.add(wakandaGroup);

  // 7. EARTH SKYLINE ARCHETYPE — sleek blue-hour glass & titanium metropolitan towers flanking the horizon
  const earthSkylineGroup = new THREE.Group();
  const towerSpecs: [number, number, number, number, number][] = [
    [-9.2, -3.4, -7.8, 1.5, 11.5],
    [-6.8, -2.6, -9.2, 1.8, 14.0],
    [-4.2, -4.0, -10.5, 1.4, 10.2],
    [4.4, -3.8, -10.2, 1.5, 10.8],
    [7.2, -2.2, -8.8, 1.9, 15.2],
    [9.8, -3.6, -7.4, 1.4, 11.2],
  ];
  towerSpecs.forEach(([x, y, z, w, h], idx) => {
    const tGeo = new THREE.BoxGeometry(w, h, w * 0.9);
    const crownGeo = new THREE.BoxGeometry(w * 1.06, 0.16, w * 0.96);
    geos.push(tGeo, crownGeo);
    const tower = new THREE.Group();
    const shaft = new THREE.Mesh(tGeo, idx % 2 === 0 ? skylineGlassMat : brushedTitanMat);
    const crown = new THREE.Mesh(crownGeo, celestialGoldTrimMat);
    crown.position.y = h * 0.5 + 0.08;
    tower.add(shaft, crown);
    tower.position.set(x, y, z);
    earthSkylineGroup.add(tower);
  });

  const skyShaftMat = createVolumetricShaftMaterial('#60A5FA');
  shaftMaterials.push(skyShaftMat);
  mats.push(skyShaftMat);
  const skyShaft = new THREE.Mesh(shaftGeo, skyShaftMat);
  skyShaft.position.set(-2.6, 5.0, -7.2);
  skyShaft.rotation.z = -0.22;
  earthSkylineGroup.add(skyShaft);
  root.add(earthSkylineGroup);

  // 8. MYSTIC MANDALA ARCHETYPE — nested rotating golden sacred-geometry fractal rings & mirror prism arches
  const mysticGroup = new THREE.Group();
  const mysticMandalaGroup = new THREE.Group();
  const mandalaRadii = [5.2, 7.1, 9.2];
  mandalaRadii.forEach((r, idx) => {
    const ringGeo = new THREE.TorusGeometry(r, 0.05, 8, idx === 1 ? 6 : 8);
    geos.push(ringGeo);
    const ringMesh = new THREE.Mesh(
      ringGeo,
      idx === 2 ? vibraniumVioletMat : celestialGoldTrimMat,
    );
    ringMesh.rotation.z = (idx * Math.PI) / 6;
    mysticMandalaGroup.add(ringMesh);
  });
  mysticMandalaGroup.position.set(0, 0.4, -6.5);
  mysticGroup.add(mysticMandalaGroup);

  const mysticShaftMat = createVolumetricShaftMaterial('#F59E0B');
  shaftMaterials.push(mysticShaftMat);
  mats.push(mysticShaftMat);
  const mysticShaft = new THREE.Mesh(shaftGeo, mysticShaftMat);
  mysticShaft.position.set(0, 4.5, -6.8);
  mysticShaft.scale.set(1.4, 1.1, 1.4);
  mysticGroup.add(mysticShaft);
  root.add(mysticGroup);

  // 9. TIMELINE WORLD — luminous branching dimensional river spanning deep space (6 distinct continuity branches)
  const timelineGroup = new THREE.Group();
  const mainSpineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-14, -1.8, -4.5),
    new THREE.Vector3(-6, -0.7, -2.8),
    new THREE.Vector3(0, 0.1, -2.0),
    new THREE.Vector3(6, 0.8, -3.2),
    new THREE.Vector3(14, 1.8, -5.0),
  ]);
  const spineGeo = new THREE.TubeGeometry(mainSpineCurve, 72, 0.09, 10, false);
  geos.push(spineGeo);
  const spineMat = createPathwayRibbonMaterial('#38BDF8');
  pathwayMaterials.push(spineMat);
  mats.push(spineMat);
  timelineGroup.add(new THREE.Mesh(spineGeo, spineMat));

  const branchSpecs = [
    {
      pts: [
        new THREE.Vector3(-3, -0.3, -2.3),
        new THREE.Vector3(2.5, 2.6, -4.4),
        new THREE.Vector3(11, 4.4, -7.2),
      ],
      color: '#E2B76E',
    },
    {
      pts: [
        new THREE.Vector3(0.5, 0.2, -2.0),
        new THREE.Vector3(5.5, -2.4, -4.6),
        new THREE.Vector3(12.5, -3.6, -7.8),
      ],
      color: '#C81E3A',
    },
    {
      pts: [
        new THREE.Vector3(-5.0, -0.6, -2.6),
        new THREE.Vector3(-3.5, -2.5, -5.2),
        new THREE.Vector3(-8.5, -3.4, -8.0),
      ],
      color: '#F43F5E',
    },
    {
      pts: [
        new THREE.Vector3(3.2, 0.5, -2.6),
        new THREE.Vector3(7.2, 3.2, -5.8),
        new THREE.Vector3(13, 2.2, -9.2),
      ],
      color: '#9333EA',
    },
    {
      pts: [
        new THREE.Vector3(-4.2, -0.4, -2.5),
        new THREE.Vector3(-5.8, 2.4, -5.6),
        new THREE.Vector3(-11.5, 3.6, -8.4),
      ],
      color: '#818CF8',
    },
  ];

  branchSpecs.forEach((b) => {
    const c = new THREE.CatmullRomCurve3(b.pts);
    const bg = new THREE.TubeGeometry(c, 48, 0.055, 8, false);
    geos.push(bg);
    const bm = createPathwayRibbonMaterial(b.color);
    pathwayMaterials.push(bm);
    mats.push(bm);
    timelineGroup.add(new THREE.Mesh(bg, bm));
  });
  timelineGroup.visible = false;
  root.add(timelineGroup);

  const groups: Record<EnvironmentArchetype, THREE.Group> = {
    'cosmic-gateway': cosmicGroup,
    'celestial-realm': celestialGroup,
    'multiverse-nexus': nexusGroup,
    'dark-dimension': darkGroup,
    'astral-frontier': astralGroup,
    'wakanda-citadel': wakandaGroup,
    'earth-skyline': earthSkylineGroup,
    'mystic-mandala': mysticGroup,
  };

  const setActiveArchetype = (archetype: EnvironmentArchetype | 'timeline') => {
    (Object.keys(groups) as EnvironmentArchetype[]).forEach((key) => {
      groups[key].visible = key === archetype;
    });
    timelineGroup.visible = archetype === 'timeline';
  };

  setActiveArchetype('cosmic-gateway');

  return {
    root,
    groups,
    timelineGroup,
    shaftMaterials,
    pathwayMaterials,
    darkShards,
    shardMatricesData,
    celestialGroup,
    cosmicRing,
    nexusCore,
    wakandaSonicRing,
    mysticMandalaGroup,
    setActiveArchetype,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
