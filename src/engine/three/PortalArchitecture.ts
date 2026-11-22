import * as THREE from 'three';
import {
  createPortalDistortionMembraneMaterial,
  createPortalEnergyRingMaterial,
  createPortraitPortalMaterial,
} from '../shaders/portalShaders';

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
  entityType: 'universe' | 'character' | 'movie';
  entityId: string;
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
  const group = new THREE.Group();
  group.position.set(...config.position);
  if (config.rotationY) group.rotation.y = config.rotationY;

  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  // 1. Primary outer beveled metallic dimensional gateway chassis (anisotropic brushed titanium)
  const outerMetalMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#1A2438'),
    metalness: 0.94,
    roughness: 0.2,
    clearcoat: 0.72,
    clearcoatRoughness: 0.18,
  });
  disposableMats.push(outerMetalMat);

  const outerRingGeo = new THREE.TorusGeometry(radius, radius * 0.088, 28, 84);
  disposableGeos.push(outerRingGeo);
  const outerRing = new THREE.Mesh(outerRingGeo, outerMetalMat);
  group.add(outerRing);

  // Cardinal architectural clamp brackets (4 sculpted metallic stabilizers around chassis)
  const clampGeo = new THREE.BoxGeometry(radius * 0.28, radius * 0.14, radius * 0.22);
  disposableGeos.push(clampGeo);
  const warmBronzeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#8F7147'),
    metalness: 0.92,
    roughness: 0.24,
    clearcoat: 0.5,
  });
  disposableMats.push(warmBronzeMat);

  for (let i = 0; i < 4; i++) {
    const theta = (i / 4) * Math.PI * 2;
    const clamp = new THREE.Mesh(clampGeo, i % 2 === 0 ? warmBronzeMat : outerMetalMat);
    clamp.position.set(
      Math.cos(theta) * radius * 1.02,
      Math.sin(theta) * radius * 1.02,
      0.04,
    );
    clamp.rotation.z = theta + Math.PI / 2;
    group.add(clamp);
  }

  // 2. Recessed matte obsidian stone collar (contrast roughness diff >= 0.58)
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#080B13'),
    metalness: 0.12,
    roughness: 0.82,
  });
  disposableMats.push(obsidianMat);

  const innerCollarGeo = new THREE.TorusGeometry(radius * 0.89, radius * 0.056, 18, 64);
  disposableGeos.push(innerCollarGeo);
  const innerCollar = new THREE.Mesh(innerCollarGeo, obsidianMat);
  innerCollar.position.z = -0.1;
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
    emissiveIntensity: 0.08,
    metalness: 0.45,
    roughness: 0.6,
    side: THREE.BackSide,
  });
  disposableMats.push(chamberWallMat);
  const chamberWall = new THREE.Mesh(chamberWallGeo, chamberWallMat);
  chamberWall.position.z = -radius * 0.36;
  group.add(chamberWall);

  // Deep recessed backdrop glowing ring inside the tunnel (creates layered depth parallax behind portrait)
  const innerDepthRingGeo = new THREE.TorusGeometry(radius * 0.68, radius * 0.015, 10, 48);
  disposableGeos.push(innerDepthRingGeo);
  const innerDepthRingMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(config.secondaryHex),
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
  });
  disposableMats.push(innerDepthRingMat);
  const innerDepthRing = new THREE.Mesh(innerDepthRingGeo, innerDepthRingMat);
  innerDepthRing.position.z = -radius * 0.56;
  group.add(innerDepthRing);

  // 4. Counter-rotating segmented architectural gyro-ring with 16 precision radial fins
  const gyroRing = new THREE.Group();
  const accentMetalMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#2B3952'),
    emissive: new THREE.Color(config.primaryHex),
    emissiveIntensity: 0.28,
    metalness: 0.9,
    roughness: 0.24,
  });
  disposableMats.push(accentMetalMat);

  const fineRingGeo = new THREE.TorusGeometry(radius * 1.13, radius * 0.018, 12, 84);
  disposableGeos.push(fineRingGeo);
  gyroRing.add(new THREE.Mesh(fineRingGeo, accentMetalMat));

  const pylonGeo = new THREE.BoxGeometry(radius * 0.048, radius * 0.19, radius * 0.08);
  disposableGeos.push(pylonGeo);
  const pylonCount = 16;
  for (let i = 0; i < pylonCount; i++) {
    const theta = (i / pylonCount) * Math.PI * 2;
    const pylon = new THREE.Mesh(
      pylonGeo,
      i % 4 === 0 ? warmBronzeMat : i % 2 === 0 ? accentMetalMat : outerMetalMat,
    );
    const dist = radius * 1.09;
    pylon.position.set(Math.cos(theta) * dist, Math.sin(theta) * dist, 0.04);
    pylon.rotation.z = theta + Math.PI / 2;
    gyroRing.add(pylon);
  }
  group.add(gyroRing);

  // 5. Inner counter-rotating partial telemetry arcs (refined sci-fi / mystic craftsmanship)
  const innerArcRing = new THREE.Group();
  const arcGeo = new THREE.TorusGeometry(radius * 0.955, radius * 0.01, 10, 40, Math.PI * 0.42);
  disposableGeos.push(arcGeo);
  for (let i = 0; i < 3; i++) {
    const arc = new THREE.Mesh(arcGeo, warmBronzeMat);
    arc.rotation.z = (i / 3) * Math.PI * 2;
    arc.position.z = 0.09;
    innerArcRing.add(arc);
  }
  group.add(innerArcRing);

  // 6. Three orbiting floating basalt/gold anchor monoliths for spatial depth
  const orbitMonoliths = new THREE.Group();
  const shardGeo = new THREE.OctahedronGeometry(radius * 0.085, 0);
  shardGeo.scale(0.62, 1.9, 0.62);
  disposableGeos.push(shardGeo);
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2 + 0.4;
    const shard = new THREE.Mesh(shardGeo, i === 0 ? warmBronzeMat : obsidianMat);
    shard.position.set(
      Math.cos(angle) * radius * 1.32,
      Math.sin(angle) * radius * 1.32,
      (i - 1) * 0.32,
    );
    shard.rotation.set(0.35 * i, 0.5 * i, angle);
    orbitMonoliths.add(shard);
  }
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

  const applyTexture = (tex: THREE.Texture) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    portraitMaterial.uniforms.uMap.value = tex;
    portraitMaterial.uniforms.uHasMap.value = 1.0;
  };

  if (cachedTex) {
    applyTexture(cachedTex);
  } else if (config.portraitUrl) {
    textureLoader.load(
      config.portraitUrl,
      (loaded) => {
        textureCache.set(config.portraitUrl, loaded);
        applyTexture(loaded);
      },
      undefined,
      () => {
        // Fallback stays clean procedural gradient inside shader
      },
    );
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
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
    },
  };
}
