import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  INFINITY_STONES,
  INFINITY_STONE_BY_ID,
  THANOS_QUEST_STEPS,
} from '../../data/infinityStones';
import { detectWebGLCapabilities } from '../performance/webglCapabilities';
import type {
  InfinityChapterId,
  InfinityStoneId,
  VisualQuality,
} from '../../types/multiverse';

export interface InfinitySceneCallbacks {
  onSelectStone: (stoneId: InfinityStoneId) => void;
  onHoverStone: (stoneId: InfinityStoneId | null) => void;
  onSelectQuestStep: (stepIndex: number) => void;
  onBirthProgress?: (progress01: number) => void;
  onContextLost?: (lost: boolean) => void;
}

export interface InfinitySceneState {
  chapter: InfinityChapterId;
  selectedStoneId: InfinityStoneId | null;
  questStepIndex: number; // 0..5
  collectedStones: InfinityStoneId[];
  birthReplayToken: number;
  reducedMotion: boolean;
  quality: VisualQuality;
}

interface StoneRig {
  id: InfinityStoneId;
  root: THREE.Group;
  crystalGroup: THREE.Group;
  containerGroup: THREE.Group;
  coreMat: THREE.MeshPhysicalMaterial;
  innerMat: THREE.MeshBasicMaterial;
  haloMesh: THREE.Mesh;
  motes: THREE.Points;
  hitMesh: THREE.Mesh;
  baseColor: THREE.Color;
  arcPosition: THREE.Vector3;
  streamCurve: THREE.CatmullRomCurve3;
  streamMesh: THREE.Mesh;
  streamMat: THREE.MeshBasicMaterial;
}

interface QuestPlanetRig {
  stepIndex: number;
  stoneId: InfinityStoneId;
  root: THREE.Group;
  beaconRing: THREE.Mesh;
  beaconMat: THREE.MeshBasicMaterial;
  hitMesh: THREE.Mesh;
  worldPos: THREE.Vector3;
}

interface GauntletSocketRig {
  stoneId: InfinityStoneId;
  socketGroup: THREE.Group;
  stoneMesh: THREE.Mesh;
  stoneMat: THREE.MeshPhysicalMaterial;
  glowSprite: THREE.Mesh;
  glowMat: THREE.MeshBasicMaterial;
  hitMesh: THREE.Mesh;
  localPos: THREE.Vector3;
  pulseScale: number;
}

// Reusable module-scoped math helpers (zero per-frame GC allocations)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _currentLook = new THREE.Vector3(0, 0, 0);
const _ndc = new THREE.Vector2();
const _color = new THREE.Color();

function createRadialGlowTexture(
  innerHex: string,
  midHex: string,
  size = 128,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, innerHex);
    grad.addColorStop(0.32, midHex);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBrushedMetalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const shade = 112 + Math.floor(Math.sin(y * 0.7) * 14 + ((y * 37) % 19));
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, 256, 1);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    for (let i = 0; i < 40; i++) {
      ctx.beginPath();
      ctx.moveTo(0, (i * 19) % 256);
      ctx.lineTo(256, ((i * 19) + 6) % 256);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Creates an organic, faceted asymmetric crystal geometry for each Infinity Stone.
 */
function createFacetedStoneGeometry(
  seed: number,
  radius = 0.56,
  elongation = 1.38,
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const n =
      Math.sin(x * 4.3 + seed * 1.7) * 0.08 +
      Math.cos(y * 3.7 - seed * 2.1) * 0.09 +
      Math.sin(z * 5.1 + seed * 0.9) * 0.06;
    const scale = 1 + n;
    x *= scale * 0.86;
    y *= scale * elongation;
    z *= scale * 0.74;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * MARVELVERSE Dedicated Three.js Scene Manager for the Interactive Infinity Stones Experience.
 *
 * Manages 4 unified interactive 3D chapters on a single WebGL canvas:
 *   1. `birth`    — Cosmic singularity explosion & 6 energy streams forming the stones
 *   2. `explorer` — 6 selectable 3D stones with iconic MCU containers & close-up inspection
 *   3. `quest`    — 3D Thanos Universe Map with 6 planetary worlds, routes & traveling stones
 *   4. `gauntlet` — Sculpted composite 3D Infinity Gauntlet with 6 interactive stone sockets
 */
export class InfinityStonesSceneManager {
  private container: HTMLElement;
  private callbacks: InfinitySceneCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envTex: THREE.Texture | null = null;
  private glowTextures: THREE.CanvasTexture[] = [];
  private brushedTex: THREE.CanvasTexture;

  private starfield!: THREE.Points;
  private nebulaGroup = new THREE.Group();
  private birthGroup = new THREE.Group();
  private stonesGroup = new THREE.Group();
  private questGroup = new THREE.Group();
  private gauntletRoot = new THREE.Group();

  // Birth sequence meshes
  private primordialCore!: THREE.Mesh;
  private primordialRings: THREE.Mesh[] = [];
  private shockwaveRing!: THREE.Mesh;
  private shockwaveMat!: THREE.MeshBasicMaterial;
  private burstPoints!: THREE.Points;
  private burstBaseDirs!: Float32Array;
  private birthElapsed = 0;
  private lastBirthProgressSent = -1;

  // Stones & Quest & Gauntlet rigs
  private stoneRigs = new Map<InfinityStoneId, StoneRig>();
  private questPlanets: QuestPlanetRig[] = [];
  private questRouteLines: THREE.Mesh[] = [];
  private questTravelOrb!: THREE.Group;
  private questTravelMat!: THREE.MeshBasicMaterial;
  private questTravelLight!: THREE.PointLight;
  private questTravelCurve: THREE.QuadraticBezierCurve3 | null = null;
  private questTravelProgress = 1;
  private questShockwave!: THREE.Mesh;
  private questShockwaveMat!: THREE.MeshBasicMaterial;
  private questShockwaveTimer = 1;

  private gauntletSockets = new Map<InfinityStoneId, GauntletSocketRig>();
  private gauntletVeinMat!: THREE.MeshStandardMaterial;
  private gauntletFullAura!: THREE.Mesh;
  private gauntletFullAuraMat!: THREE.MeshBasicMaterial;
  private accentPointLight!: THREE.PointLight;
  private rimLight!: THREE.DirectionalLight;

  // Interaction & camera orbit state
  private raycaster = new THREE.Raycaster();
  private clickableObjects: THREE.Object3D[] = [];
  private hoveredStoneId: InfinityStoneId | null = null;
  private isDragging = false;
  private dragMoved = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerDownX = 0;
  private pointerDownY = 0;
  private inspectYaw = 0;
  private inspectPitch = 0.08;
  private targetInspectYaw = 0;
  private targetInspectPitch = 0.08;
  private lastHoverRaycastMs = 0;

  private state: InfinitySceneState;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private frameId = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver | null = null;

  constructor(
    container: HTMLElement,
    initialState: InfinitySceneState,
    callbacks: InfinitySceneCallbacks,
  ) {
    this.container = container;
    this.state = { ...initialState, collectedStones: [...initialState.collectedStones] };
    this.callbacks = callbacks;

    const caps = detectWebGLCapabilities();
    this.isSoftwareGl = caps.isSoftwareGl;

    const width = Math.max(320, container.clientWidth || window.innerWidth);
    const height = Math.max(320, container.clientHeight || 620);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x04060b);
    this.scene.fog = new THREE.FogExp2(0x04060b, 0.017);

    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 180);
    this.camera.position.set(0, 0.6, 11.5);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'pan-y';
    container.appendChild(this.renderer.domElement);

    // Mandatory studio environment map for metallic Uru Gold & faceted crystals
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTex;
    pmrem.dispose();

    this.brushedTex = createBrushedMetalTexture();
    this.brushedTex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();

    // Raycast strictly against Layer 1 simplified hit spheres
    this.raycaster.layers.set(1);

    this.setupLighting();
    this.buildCosmicBackdrop();
    this.buildBirthSequence();
    this.buildSixStones();
    this.buildQuestUniverseMap();
    this.buildInfinityGauntlet();

    this.scene.add(this.nebulaGroup);
    this.scene.add(this.birthGroup);
    this.scene.add(this.stonesGroup);
    this.scene.add(this.questGroup);
    this.scene.add(this.gauntletRoot);

    this.bindEvents();
    this.applyStateVisibility();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.clock.start();
    this.tick();
  }

  private setupLighting(): void {
    const hemi = new THREE.HemisphereLight(0x8bb8ff, 0x160f24, 0.72);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff1d6, 2.2);
    key.position.set(6, 9, 8);
    if (!this.isSoftwareGl) {
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.bias = -0.0005;
      key.shadow.normalBias = 0.02;
    }
    this.scene.add(key);

    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 1.45);
    this.rimLight.position.set(-7, 4, -7);
    this.scene.add(this.rimLight);

    this.accentPointLight = new THREE.PointLight(0xe2b76e, 3.2, 22, 1.6);
    this.accentPointLight.position.set(0, 1.2, 3.2);
    this.scene.add(this.accentPointLight);
  }

  private buildCosmicBackdrop(): void {
    const starCount = this.state.quality === 'performance' ? 950 : 1900;
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    const palette = [
      new THREE.Color('#ffffff'),
      new THREE.Color('#bae6fd'),
      new THREE.Color('#fde68a'),
      new THREE.Color('#ddd6fe'),
      new THREE.Color('#fed7aa'),
    ];

    for (let i = 0; i < starCount; i++) {
      const r = 18 + Math.random() * 68;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi) - 10;

      const c = palette[i % palette.length];
      const bright = 0.55 + Math.random() * 0.45;
      colors[i * 3] = c.r * bright;
      colors[i * 3 + 1] = c.g * bright;
      colors[i * 3 + 2] = c.b * bright;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const starMat = new THREE.PointsMaterial({
      size: 0.14,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.starfield = new THREE.Points(starGeo, starMat);
    this.scene.add(this.starfield);

    // Volumetric layered cosmic nebula billboards in the deep background
    const nebulaSpecs: { pos: [number, number, number]; scale: number; inner: string; mid: string }[] = [
      { pos: [-14, 5, -28], scale: 26, inner: 'rgba(56,189,248,0.16)', mid: 'rgba(37,99,235,0.06)' },
      { pos: [13, -4, -30], scale: 28, inner: 'rgba(168,85,247,0.16)', mid: 'rgba(126,34,206,0.06)' },
      { pos: [0, 8, -34], scale: 30, inner: 'rgba(226,183,110,0.14)', mid: 'rgba(180,83,9,0.04)' },
      { pos: [-8, -9, -26], scale: 22, inner: 'rgba(239,68,68,0.12)', mid: 'rgba(153,27,27,0.04)' },
    ];
    for (const spec of nebulaSpecs) {
      const tex = createRadialGlowTexture(spec.inner, spec.mid, 128);
      this.glowTextures.push(tex);
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(spec.scale, spec.scale),
        new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          opacity: 0.9,
        }),
      );
      mesh.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
      this.nebulaGroup.add(mesh);
    }
  }

  private buildBirthSequence(): void {
    // Primordial singularity core
    const coreGeo = new THREE.IcosahedronGeometry(0.55, 2);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      emissive: 0xfde68a,
      emissiveIntensity: 2.6,
      roughness: 0.1,
      metalness: 0.2,
      clearcoat: 1,
    });
    this.primordialCore = new THREE.Mesh(coreGeo, coreMat);
    this.birthGroup.add(this.primordialCore);

    // 3 nested gravitational rings around the primordial singularity
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.95 + i * 0.38, 0.018, 12, 64),
        new THREE.MeshBasicMaterial({
          color: i === 0 ? 0xfde68a : i === 1 ? 0x38bdf8 : 0xc084fc,
          transparent: true,
          opacity: 0.65,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      ring.rotation.set(i * 0.8, i * 1.1, 0);
      this.primordialRings.push(ring);
      this.birthGroup.add(ring);
    }

    // Cosmic expansion shockwave torus
    this.shockwaveMat = new THREE.MeshBasicMaterial({
      color: 0xfff7ed,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.shockwaveRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.0, 0.055, 16, 96),
      this.shockwaveMat,
    );
    this.shockwaveRing.rotation.x = Math.PI * 0.44;
    this.birthGroup.add(this.shockwaveRing);

    // Radial cosmic explosion particle cloud
    const burstCount = 420;
    const pos = new Float32Array(burstCount * 3);
    const col = new Float32Array(burstCount * 3);
    this.burstBaseDirs = new Float32Array(burstCount * 3);

    for (let i = 0; i < burstCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 2.6 + Math.random() * 7.8;
      this.burstBaseDirs[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      this.burstBaseDirs[i * 3 + 1] = Math.sin(phi) * Math.sin(theta) * speed * 0.65;
      this.burstBaseDirs[i * 3 + 2] = Math.cos(phi) * speed * 0.85;

      const stoneColor = new THREE.Color(INFINITY_STONES[i % INFINITY_STONES.length].hex);
      col[i * 3] = stoneColor.r;
      col[i * 3 + 1] = stoneColor.g;
      col[i * 3 + 2] = stoneColor.b;
    }
    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    burstGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));

    const burstMat = new THREE.PointsMaterial({
      size: 0.14,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.burstPoints = new THREE.Points(burstGeo, burstMat);
    this.birthGroup.add(this.burstPoints);
  }

  /**
   * Builds a composite procedural MCU artifact housing around each stone
   * (3–8 distinct geometric parts per container).
   */
  private buildStoneContainer(stoneId: InfinityStoneId, hex: string): THREE.Group {
    const group = new THREE.Group();
    const accent = new THREE.Color(hex);

    if (stoneId === 'space') {
      // The Tesseract: translucent crystalline cube + glowing beveled edge cage
      const cubeGeo = new THREE.BoxGeometry(1.72, 1.72, 1.72);
      const cubeMat = new THREE.MeshPhysicalMaterial({
        color: 0x93c5fd,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.45,
        roughness: 0.08,
        metalness: 0.1,
        transparent: true,
        opacity: 0.22,
        clearcoat: 1,
        depthWrite: false,
      });
      const cube = new THREE.Mesh(cubeGeo, cubeMat);
      cube.renderOrder = 4;
      group.add(cube);

      const edges = new THREE.EdgesGeometry(cubeGeo);
      const line = new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({
          color: 0x7dd3fc,
          transparent: true,
          opacity: 0.88,
        }),
      );
      group.add(line);

      const innerCube = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(1.18, 1.18, 1.18)),
        new THREE.LineBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.52,
        }),
      );
      innerCube.rotation.set(0.4, 0.6, 0.2);
      group.add(innerCube);
    } else if (stoneId === 'mind') {
      // Loki's Scepter cradle: sculpted golden curved prongs + neural rings
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xe2b76e,
        metalness: 0.92,
        roughness: 0.22,
        roughnessMap: this.brushedTex,
      });
      for (const side of [-1, 1]) {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.22, -1.35, 0),
          new THREE.Vector3(side * 0.92, -0.42, 0.12),
          new THREE.Vector3(side * 0.86, 0.56, 0),
          new THREE.Vector3(side * 0.34, 1.18, -0.06),
        ]);
        const prong = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.055, 8, false), goldMat);
        group.add(prong);
      }
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 12, 32), goldMat);
      collar.position.y = -1.2;
      collar.rotation.x = Math.PI / 2;
      group.add(collar);

      const neuralRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.06, 0.015, 10, 48),
        new THREE.MeshBasicMaterial({
          color: accent,
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending,
        }),
      );
      neuralRing.rotation.x = Math.PI / 3;
      group.add(neuralRing);
    } else if (stoneId === 'reality') {
      // The Aether: swirling dark crimson liquid tendrils orbiting the stone
      const aetherMat = new THREE.MeshStandardMaterial({
        color: 0x991b1b,
        emissive: 0xef4444,
        emissiveIntensity: 1.35,
        roughness: 0.28,
        metalness: 0.35,
        transparent: true,
        opacity: 0.82,
      });
      for (let i = 0; i < 3; i++) {
        const angleOff = (i * Math.PI * 2) / 3;
        const pts: THREE.Vector3[] = [];
        for (let s = 0; s <= 24; s++) {
          const t = (s / 24) * Math.PI * 2;
          const r = 0.96 + Math.sin(t * 3 + angleOff) * 0.18;
          pts.push(
            new THREE.Vector3(
              Math.cos(t + angleOff) * r,
              Math.sin(t * 2 + angleOff) * 0.62,
              Math.sin(t + angleOff) * r,
            ),
          );
        }
        const tendril = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 48, 0.042, 8, true),
          aetherMat,
        );
        group.add(tendril);
      }
    } else if (stoneId === 'power') {
      // The Orb: split antique silver-titanium containment hemispheres with violet energy seams
      const orbMat = new THREE.MeshStandardMaterial({
        color: 0x6b7280,
        metalness: 0.88,
        roughness: 0.34,
        roughnessMap: this.brushedTex,
      });
      const topShell = new THREE.Mesh(
        new THREE.SphereGeometry(1.12, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.36),
        orbMat,
      );
      topShell.position.y = 0.24;
      group.add(topShell);

      const botShell = new THREE.Mesh(
        new THREE.SphereGeometry(1.12, 24, 16, 0, Math.PI * 2, Math.PI * 0.64, Math.PI * 0.36),
        orbMat,
      );
      botShell.position.y = -0.24;
      group.add(botShell);

      const seamRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.06, 0.024, 10, 48),
        new THREE.MeshBasicMaterial({
          color: 0xc084fc,
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending,
        }),
      );
      seamRing.rotation.x = Math.PI / 2;
      group.add(seamRing);
    } else if (stoneId === 'time') {
      // Eye of Agamotto: concentric bronze-gold mandala rings & mystic runes
      const brassMat = new THREE.MeshStandardMaterial({
        color: 0xd4a44c,
        metalness: 0.9,
        roughness: 0.24,
        roughnessMap: this.brushedTex,
      });
      const outerEye = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.065, 14, 48), brassMat);
      group.add(outerEye);

      const innerEye = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.032, 12, 40), brassMat);
      innerEye.rotation.z = Math.PI / 4;
      group.add(innerEye);

      const runeRing = new THREE.Mesh(
        new THREE.RingGeometry(0.95, 1.09, 6),
        new THREE.MeshBasicMaterial({
          color: 0x4ade80,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      group.add(runeRing);
    } else {
      // Soul Stone: Vormir twin eclipse rings & ascending amber crest
      const eclipseMat = new THREE.MeshBasicMaterial({
        color: 0xfb923c,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.022, 12, 64), eclipseMat);
      ringA.rotation.set(Math.PI * 0.35, 0.4, 0);
      group.add(ringA);

      const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.018, 12, 48), eclipseMat);
      ringB.rotation.set(-Math.PI * 0.32, -0.5, 0.3);
      group.add(ringB);
    }

    return group;
  }

  private buildSixStones(): void {
    INFINITY_STONES.forEach((stone, idx) => {
      const root = new THREE.Group();
      const baseColor = new THREE.Color(stone.hex);
      const emissiveColor = new THREE.Color(stone.emissiveHex);

      // Arc formation facing viewer (cleanly spaced so all 6 are distinct & clickable)
      const norm = idx / (INFINITY_STONES.length - 1) - 0.5; // -0.5 .. +0.5
      const angle = norm * Math.PI * 0.78;
      const radiusX = 5.4;
      const arcPosition = new THREE.Vector3(
        Math.sin(angle) * radiusX,
        Math.cos(angle * 1.4) * 0.55 - 0.15,
        Math.cos(angle) * 2.1 - 1.7,
      );
      root.position.copy(arcPosition);

      const crystalGroup = new THREE.Group();
      const coreGeo = createFacetedStoneGeometry(idx + 1, 0.56, 1.38);
      const coreMat = new THREE.MeshPhysicalMaterial({
        color: baseColor,
        emissive: emissiveColor,
        emissiveIntensity: 1.05,
        roughness: 0.11,
        metalness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        ior: 2.1,
        transmission: this.isSoftwareGl ? 0 : 0.42,
        thickness: 1.4,
        attenuationColor: baseColor,
        attenuationDistance: 1.2,
        transparent: this.isSoftwareGl,
        opacity: this.isSoftwareGl ? 0.92 : 1,
      });
      const crystalMesh = new THREE.Mesh(coreGeo, coreMat);
      crystalGroup.add(crystalMesh);

      // Glowing inner singularity nucleus
      const innerMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
      });
      const innerCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), innerMat);
      crystalGroup.add(innerCore);
      root.add(crystalGroup);

      // Signature MCU container around the stone (revealed prominently on inspection)
      const containerGroup = this.buildStoneContainer(stone.id, stone.hex);
      containerGroup.scale.setScalar(0.68);
      root.add(containerGroup);

      // Soft volumetric halo behind each stone
      const haloTex = createRadialGlowTexture(
        `${stone.hex}cc`,
        `${stone.hex}33`,
        128,
      );
      this.glowTextures.push(haloTex);
      const haloMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.8, 2.8),
        new THREE.MeshBasicMaterial({
          map: haloTex,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          opacity: 0.62,
        }),
      );
      haloMesh.renderOrder = 1;
      root.add(haloMesh);

      // Orbiting stone-specific cosmic motes
      const moteCount = 46;
      const mPos = new Float32Array(moteCount * 3);
      for (let m = 0; m < moteCount; m++) {
        const a = (m / moteCount) * Math.PI * 2;
        const r = 0.85 + (m % 5) * 0.14;
        mPos[m * 3] = Math.cos(a) * r;
        mPos[m * 3 + 1] = Math.sin(a * 2.1) * 0.55;
        mPos[m * 3 + 2] = Math.sin(a) * r;
      }
      const moteGeo = new THREE.BufferGeometry();
      moteGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
      const motes = new THREE.Points(
        moteGeo,
        new THREE.PointsMaterial({
          color: baseColor,
          size: 0.085,
          transparent: true,
          opacity: 0.82,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      root.add(motes);

      // Layer 1 invisible hit proxy sphere for fast raycasting
      const hitMesh = new THREE.Mesh(
        new THREE.SphereGeometry(1.05, 10, 10),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      hitMesh.layers.set(1);
      hitMesh.userData = { kind: 'stone', stoneId: stone.id };
      root.add(hitMesh);
      this.clickableObjects.push(hitMesh);

      // Cosmic Birth energy stream ribbon from primordial center (0,0,0) to stone's arcPosition
      const midA = arcPosition
        .clone()
        .multiplyScalar(0.38)
        .add(new THREE.Vector3(Math.sin(idx * 1.4) * 1.2, Math.cos(idx * 1.9) * 1.35, 1.1));
      const midB = arcPosition
        .clone()
        .multiplyScalar(0.75)
        .add(new THREE.Vector3(-Math.cos(idx * 1.1) * 0.7, Math.sin(idx * 1.3) * 0.8, 0.5));
      const streamCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        midA,
        midB,
        arcPosition.clone(),
      ]);
      const streamMat = new THREE.MeshBasicMaterial({
        color: baseColor,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const streamMesh = new THREE.Mesh(
        new THREE.TubeGeometry(streamCurve, 44, 0.032, 8, false),
        streamMat,
      );
      this.birthGroup.add(streamMesh);

      this.stonesGroup.add(root);
      this.stoneRigs.set(stone.id, {
        id: stone.id,
        root,
        crystalGroup,
        containerGroup,
        coreMat,
        innerMat,
        haloMesh,
        motes,
        hitMesh,
        baseColor,
        arcPosition,
        streamCurve,
        streamMesh,
        streamMat,
      });
    });
  }

  /**
   * Builds composite 3D planetary/location landmarks for Thanos's 6-stop cosmic map.
   */
  private buildQuestUniverseMap(): void {
    const routePoints: THREE.Vector3[] = [];

    THANOS_QUEST_STEPS.forEach((step, idx) => {
      const root = new THREE.Group();
      const worldPos = new THREE.Vector3(
        step.mapPosition[0],
        step.mapPosition[1],
        step.mapPosition[2],
      );
      root.position.copy(worldPos);
      routePoints.push(worldPos);

      const accent = new THREE.Color(step.planetAccentHex);
      const secondary = new THREE.Color(step.planetSecondaryHex);

      if (step.stoneId === 'space') {
        // Composite Asgardian Refugee Vessel (Statesman)
        const hullMat = new THREE.MeshStandardMaterial({
          color: 0xcbd5e1,
          metalness: 0.78,
          roughness: 0.3,
        });
        const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 1.35, 10), hullMat);
        hull.rotation.z = Math.PI / 2;
        root.add(hull);
        const bow = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.42, 10), hullMat);
        bow.rotation.z = -Math.PI / 2;
        bow.position.x = 0.85;
        root.add(bow);
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.06, 0.76), hullMat);
        fin.position.x = -0.15;
        root.add(fin);
        const engine = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 12, 12),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
        );
        engine.position.x = -0.7;
        root.add(engine);
      } else if (step.stoneId === 'reality') {
        // Knowhere: monolithic carved Celestial outpost with amber industrial rings
        const rockMat = new THREE.MeshStandardMaterial({
          color: 0x64748b,
          roughness: 0.72,
          metalness: 0.25,
        });
        const cranium = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 1), rockMat);
        root.add(cranium);
        const collar = new THREE.Mesh(
          new THREE.TorusGeometry(0.84, 0.045, 10, 32),
          new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            emissive: 0xef4444,
            emissiveIntensity: 0.85,
            metalness: 0.7,
            roughness: 0.35,
          }),
        );
        collar.rotation.x = Math.PI * 0.42;
        root.add(collar);
      } else {
        // Distinct composite planetary body (Core + Atmosphere Rim + Planetary Ring/Moon)
        const planetMat = new THREE.MeshStandardMaterial({
          color:
            step.stoneId === 'power'
              ? 0x3b82f6
              : step.stoneId === 'soul'
                ? 0x3f2e4f
                : step.stoneId === 'time'
                  ? 0xb45309
                  : 0x1d4ed8,
          emissive: accent,
          emissiveIntensity: 0.22,
          roughness: 0.56,
          metalness: 0.16,
        });
        const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.64, 24, 24), planetMat);
        root.add(sphere);

        const atmo = new THREE.Mesh(
          new THREE.SphereGeometry(0.72, 20, 20),
          new THREE.MeshBasicMaterial({
            color: secondary,
            transparent: true,
            opacity: 0.18,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        );
        root.add(atmo);

        const orbitRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.95, 0.026, 10, 48),
          new THREE.MeshStandardMaterial({
            color: accent,
            emissive: accent,
            emissiveIntensity: 0.7,
            roughness: 0.3,
            metalness: 0.6,
          }),
        );
        orbitRing.rotation.set(Math.PI * 0.38, idx * 0.5, 0.2);
        root.add(orbitRing);
      }

      // Active location selection beacon ring
      const beaconMat = new THREE.MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const beaconRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.025, 10, 48), beaconMat);
      beaconRing.rotation.x = Math.PI / 2;
      root.add(beaconRing);

      // Layer 1 clickable hit proxy
      const hitMesh = new THREE.Mesh(
        new THREE.SphereGeometry(1.15, 10, 10),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      hitMesh.layers.set(1);
      hitMesh.userData = { kind: 'quest-planet', stepIndex: idx, stoneId: step.stoneId };
      root.add(hitMesh);
      this.clickableObjects.push(hitMesh);

      this.questGroup.add(root);
      this.questPlanets.push({
        stepIndex: idx,
        stoneId: step.stoneId,
        root,
        beaconRing,
        beaconMat,
        hitMesh,
        worldPos,
      });
    });

    // Luminous curved galactic travel routes connecting sequential stops
    for (let i = 0; i < routePoints.length - 1; i++) {
      const a = routePoints[i];
      const b = routePoints[i + 1];
      const mid = a
        .clone()
        .add(b)
        .multiplyScalar(0.5)
        .add(new THREE.Vector3(0, i % 2 === 0 ? 1.15 : -0.95, -0.7));
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      const stepColor = new THREE.Color(THANOS_QUEST_STEPS[i + 1].planetAccentHex);
      const routeMat = new THREE.MeshBasicMaterial({
        color: stepColor,
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const routeMesh = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 36, 0.028, 6, false),
        routeMat,
      );
      this.questRouteLines.push(routeMesh);
      this.questGroup.add(routeMesh);
    }

    // Animated traveling stone orb (flies from active planet -> foreground Gauntlet)
    this.questTravelOrb = new THREE.Group();
    this.questTravelMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
    });
    const orbCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), this.questTravelMat);
    this.questTravelOrb.add(orbCore);
    const orbGlowTex = createRadialGlowTexture('rgba(255,255,255,0.95)', 'rgba(226,183,110,0.45)', 96);
    this.glowTextures.push(orbGlowTex);
    const orbGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.35, 1.35),
      new THREE.MeshBasicMaterial({
        map: orbGlowTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.questTravelOrb.add(orbGlow);
    this.questTravelLight = new THREE.PointLight(0xffffff, 2.8, 10);
    this.questTravelOrb.add(this.questTravelLight);
    this.questTravelOrb.visible = false;
    this.questGroup.add(this.questTravelOrb);

    // Gauntlet impact shockwave ring
    this.questShockwaveMat = new THREE.MeshBasicMaterial({
      color: 0xe2b76e,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.questShockwave = new THREE.Mesh(
      new THREE.TorusGeometry(0.8, 0.045, 12, 64),
      this.questShockwaveMat,
    );
    this.gauntletRoot.add(this.questShockwave);
  }

  /**
   * Builds a sculpted, composite 14+ part Nidavellir Uru-Gold 3D Infinity Gauntlet
   * with exact MCU stone socket layout (Index=Power, Middle=Space, Ring=Reality,
   * Pinky=Soul, Thumb=Time, Center Back-of-Hand Crest=Mind).
   */
  private buildInfinityGauntlet(): void {
    const uruGold = new THREE.MeshPhysicalMaterial({
      color: 0xd9a84e,
      metalness: 0.92,
      roughness: 0.22,
      roughnessMap: this.brushedTex,
      clearcoat: 0.45,
      clearcoatRoughness: 0.25,
    });

    const uruDarkBronze = new THREE.MeshStandardMaterial({
      color: 0x5c431f,
      metalness: 0.85,
      roughness: 0.48,
      roughnessMap: this.brushedTex,
    });

    this.gauntletVeinMat = new THREE.MeshStandardMaterial({
      color: 0x7c5a27,
      emissive: 0xe2b76e,
      emissiveIntensity: 0.18,
      metalness: 0.8,
      roughness: 0.35,
    });

    const gauntletBody = new THREE.Group();

    // 1. Flared Forearm Cuff (LatheGeometry silhouette)
    const cuffPts = [
      new THREE.Vector2(0.82, -2.55),
      new THREE.Vector2(0.76, -2.05),
      new THREE.Vector2(0.68, -1.45),
      new THREE.Vector2(0.64, -0.95),
      new THREE.Vector2(0.72, -0.58),
    ];
    const cuffGeo = new THREE.LatheGeometry(cuffPts, 28);
    const cuffMesh = new THREE.Mesh(cuffGeo, uruGold);
    cuffMesh.scale.set(1.06, 1, 0.78);
    gauntletBody.add(cuffMesh);

    // 2. Sculpted Nidavellir Armor Trim Rings on Forearm
    for (const [y, r] of [
      [-2.42, 0.83],
      [-1.72, 0.72],
      [-0.95, 0.68],
    ]) {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(r, 0.065, 12, 32), uruDarkBronze);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = y;
      collar.scale.set(1.06, 0.78, 1);
      gauntletBody.add(collar);
    }

    // 3. Sculpted Back-of-Hand Dorsal Plate (ExtrudeGeometry with metallic bevels)
    const handShape = new THREE.Shape();
    handShape.moveTo(-0.78, -0.6);
    handShape.quadraticCurveTo(-0.96, 0.15, -0.82, 0.92);
    handShape.lineTo(0.82, 0.92);
    handShape.quadraticCurveTo(0.96, 0.15, 0.78, -0.6);
    handShape.closePath();

    const handGeo = new THREE.ExtrudeGeometry(handShape, {
      depth: 0.54,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.1,
      bevelSegments: 4,
    });
    handGeo.center();
    const handMesh = new THREE.Mesh(handGeo, uruGold);
    handMesh.position.set(0, 0.18, 0);
    gauntletBody.add(handMesh);

    // 4. Recessed Dorsal Energy Vein Frame
    const dorsalFrame = new THREE.Mesh(
      new THREE.TorusGeometry(0.48, 0.05, 10, 28),
      this.gauntletVeinMat,
    );
    dorsalFrame.position.set(0, 0.18, 0.36);
    gauntletBody.add(dorsalFrame);

    // 5. Four Articulated Armored Fingers (Left-handed Gauntlet: Index on right +X, Pinky on left -X when viewing back of hand)
    const fingerSpecs: {
      x: number;
      len: number;
      rad: number;
      tiltZ: number;
    }[] = [
      { x: 0.62, len: 1.38, rad: 0.165, tiltZ: -0.08 }, // Index
      { x: 0.21, len: 1.54, rad: 0.175, tiltZ: -0.02 }, // Middle
      { x: -0.21, len: 1.44, rad: 0.165, tiltZ: 0.03 }, // Ring
      { x: -0.61, len: 1.18, rad: 0.145, tiltZ: 0.1 }, // Pinky
    ];

    fingerSpecs.forEach((f) => {
      const fGroup = new THREE.Group();
      fGroup.position.set(f.x, 0.94, 0.04);
      fGroup.rotation.z = f.tiltZ;

      const proxLen = f.len * 0.56;
      const distLen = f.len * 0.44;

      const prox = new THREE.Mesh(
        new THREE.CylinderGeometry(f.rad * 0.92, f.rad, proxLen, 14),
        uruGold,
      );
      prox.position.y = proxLen / 2;
      fGroup.add(prox);

      const knuckleGuard = new THREE.Mesh(
        new THREE.TorusGeometry(f.rad * 1.04, 0.038, 8, 18),
        uruDarkBronze,
      );
      knuckleGuard.rotation.x = Math.PI / 2;
      knuckleGuard.position.y = proxLen;
      fGroup.add(knuckleGuard);

      const distGroup = new THREE.Group();
      distGroup.position.set(0, proxLen, 0);
      distGroup.rotation.x = -0.26; // Subtle powerful heroic curve inward

      const dist = new THREE.Mesh(
        new THREE.CylinderGeometry(f.rad * 0.72, f.rad * 0.9, distLen, 14),
        uruGold,
      );
      dist.position.y = distLen / 2;
      distGroup.add(dist);

      const tip = new THREE.Mesh(new THREE.SphereGeometry(f.rad * 0.72, 12, 10), uruGold);
      tip.position.y = distLen;
      distGroup.add(tip);

      fGroup.add(distGroup);
      gauntletBody.add(fGroup);
    });

    // 6. Articulated Opposable Thumb (+X side for left-hand back-of-hand view)
    const thumbGroup = new THREE.Group();
    thumbGroup.position.set(0.92, -0.05, 0.14);
    thumbGroup.rotation.set(0.18, 0.15, -0.58);

    const thumbBase = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.76, 14), uruGold);
    thumbBase.position.y = 0.36;
    thumbGroup.add(thumbBase);

    const thumbCollar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.04, 8, 18), uruDarkBronze);
    thumbCollar.rotation.x = Math.PI / 2;
    thumbCollar.position.y = 0.72;
    thumbGroup.add(thumbCollar);

    const thumbTip = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.38, 8, 12), uruGold);
    thumbTip.position.set(-0.08, 1.0, 0.08);
    thumbTip.rotation.z = 0.25;
    thumbGroup.add(thumbTip);
    gauntletBody.add(thumbGroup);

    // 7. Six Recessed Beveled Uru Stone Sockets (Exact MCU Placement)
    const socketSpecs: {
      stoneId: InfinityStoneId;
      pos: [number, number, number];
      scale: number;
    }[] = [
      { stoneId: 'power', pos: [0.62, 0.88, 0.37], scale: 0.185 }, // Index Knuckle
      { stoneId: 'space', pos: [0.21, 0.94, 0.39], scale: 0.185 }, // Middle Knuckle
      { stoneId: 'reality', pos: [-0.21, 0.92, 0.39], scale: 0.185 }, // Ring Knuckle
      { stoneId: 'soul', pos: [-0.61, 0.85, 0.36], scale: 0.175 }, // Pinky Knuckle
      { stoneId: 'time', pos: [1.02, 0.16, 0.38], scale: 0.195 }, // Thumb Mount
      { stoneId: 'mind', pos: [0.0, 0.18, 0.44], scale: 0.32 }, // Center Back-of-Hand Crest
    ];

    socketSpecs.forEach((spec, idx) => {
      const stoneData = INFINITY_STONE_BY_ID[spec.stoneId];
      const stoneColor = new THREE.Color(stoneData.hex);
      const emissiveColor = new THREE.Color(stoneData.emissiveHex);

      const socketGroup = new THREE.Group();
      socketGroup.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);

      // Dark beveled metal bezel ring
      const bezel = new THREE.Mesh(
        new THREE.TorusGeometry(spec.scale * 1.15, spec.scale * 0.24, 10, 24),
        uruDarkBronze,
      );
      socketGroup.add(bezel);

      // Dark empty recess cavity
      const cavity = new THREE.Mesh(
        new THREE.CircleGeometry(spec.scale * 0.96, 20),
        new THREE.MeshBasicMaterial({ color: 0x0b0a0c }),
      );
      cavity.position.z = -0.02;
      socketGroup.add(cavity);

      // Seated faceted Infinity Stone
      const stoneGeo = createFacetedStoneGeometry(idx + 11, spec.scale * 0.92, 1.12);
      const stoneMat = new THREE.MeshPhysicalMaterial({
        color: stoneColor,
        emissive: emissiveColor,
        emissiveIntensity: 1.5,
        roughness: 0.08,
        metalness: 0.05,
        clearcoat: 1,
      });
      const stoneMesh = new THREE.Mesh(stoneGeo, stoneMat);
      stoneMesh.position.z = 0.12;
      stoneMesh.visible = false;
      socketGroup.add(stoneMesh);

      // Radial halo behind active seated stone
      const gTex = createRadialGlowTexture(`${stoneData.hex}ee`, `${stoneData.hex}22`, 96);
      this.glowTextures.push(gTex);
      const glowMat = new THREE.MeshBasicMaterial({
        map: gTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const glowSprite = new THREE.Mesh(
        new THREE.PlaneGeometry(spec.scale * 5.8, spec.scale * 5.8),
        glowMat,
      );
      glowSprite.position.z = 0.12;
      socketGroup.add(glowSprite);

      // Layer 1 clickable socket proxy
      const hitMesh = new THREE.Mesh(
        new THREE.SphereGeometry(spec.scale * 1.85, 10, 10),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      hitMesh.layers.set(1);
      hitMesh.userData = { kind: 'gauntlet-stone', stoneId: spec.stoneId };
      socketGroup.add(hitMesh);
      this.clickableObjects.push(hitMesh);

      gauntletBody.add(socketGroup);
      this.gauntletSockets.set(spec.stoneId, {
        stoneId: spec.stoneId,
        socketGroup,
        stoneMesh,
        stoneMat,
        glowSprite,
        glowMat,
        hitMesh,
        localPos: new THREE.Vector3(spec.pos[0], spec.pos[1], spec.pos[2]),
        pulseScale: 1,
      });
    });

    // Full 6/6 Prismatic Aura behind the completed Gauntlet
    const fullAuraTex = createRadialGlowTexture(
      'rgba(253,224,71,0.55)',
      'rgba(56,189,248,0.18)',
      128,
    );
    this.glowTextures.push(fullAuraTex);
    this.gauntletFullAuraMat = new THREE.MeshBasicMaterial({
      map: fullAuraTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.gauntletFullAura = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 7.2),
      this.gauntletFullAuraMat,
    );
    this.gauntletFullAura.position.set(0, 0.2, -0.75);
    gauntletBody.add(this.gauntletFullAura);

    this.gauntletRoot.add(gauntletBody);
  }

  public updateState(next: InfinitySceneState): void {
    const prevChapter = this.state.chapter;
    const prevQuestStep = this.state.questStepIndex;
    const prevReplay = this.state.birthReplayToken;
    const prevCollected = new Set(this.state.collectedStones);

    this.state = { ...next, collectedStones: [...next.collectedStones] };

    if (next.chapter === 'birth' && (prevChapter !== 'birth' || prevReplay !== next.birthReplayToken)) {
      this.birthElapsed = next.reducedMotion ? 8.0 : 0;
      this.lastBirthProgressSent = -1;
    }

    if (prevChapter !== next.chapter) {
      this.targetInspectYaw = 0;
      this.targetInspectPitch = 0.08;
    }

    // Trigger stone-to-gauntlet travel animation when advancing Quest steps
    if (
      next.chapter === 'quest' &&
      (prevChapter !== 'quest' || prevQuestStep !== next.questStepIndex)
    ) {
      this.triggerQuestStoneTransfer(next.questStepIndex);
    }

    // Pulse any newly seated stone on the Gauntlet
    for (const sId of next.collectedStones) {
      if (!prevCollected.has(sId)) {
        const rig = this.gauntletSockets.get(sId);
        if (rig) {
          rig.pulseScale = next.reducedMotion ? 1.0 : 1.24;
          this.triggerGauntletShockwave(INFINITY_STONE_BY_ID[sId].hex);
        }
      }
    }

    this.applyStateVisibility();
  }

  private triggerQuestStoneTransfer(stepIndex: number): void {
    const step = THANOS_QUEST_STEPS[stepIndex];
    if (!step) return;
    const start = new THREE.Vector3(
      step.mapPosition[0],
      step.mapPosition[1],
      step.mapPosition[2],
    );
    const end = new THREE.Vector3(0, -1.85, 2.35);
    const mid = start
      .clone()
      .add(end)
      .multiplyScalar(0.5)
      .add(new THREE.Vector3(0, 2.1, 1.4));

    this.questTravelCurve = new THREE.QuadraticBezierCurve3(start, mid, end);
    this.questTravelProgress = this.state.reducedMotion ? 1 : 0;
    const hexColor = new THREE.Color(step.planetAccentHex);
    this.questTravelMat.color.copy(hexColor);
    this.questTravelLight.color.copy(hexColor);
    this.questTravelOrb.visible = !this.state.reducedMotion;
    this.triggerGauntletShockwave(step.planetAccentHex);
  }

  private triggerGauntletShockwave(hex: string): void {
    this.questShockwaveMat.color.set(hex);
    this.questShockwaveTimer = this.state.reducedMotion ? 1 : 0;
  }

  private applyStateVisibility(): void {
    const ch = this.state.chapter;
    this.birthGroup.visible = ch === 'birth';
    this.stonesGroup.visible = ch === 'birth' || ch === 'explorer';
    this.questGroup.visible = ch === 'quest';
    this.gauntletRoot.visible = ch === 'gauntlet' || ch === 'quest';

    // Update Gauntlet socket visibility based on collected stones
    const collectedSet = new Set(this.state.collectedStones);
    this.gauntletSockets.forEach((rig, stoneId) => {
      const seated = collectedSet.has(stoneId);
      rig.stoneMesh.visible = seated;
      if (!seated) {
        rig.glowMat.opacity = 0;
      }
    });
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    const onPointerDown = (e: PointerEvent) => {
      this.isDragging = true;
      this.dragMoved = false;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.pointerDownX = e.clientX;
      this.pointerDownY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (this.isDragging) {
        const dx = e.clientX - this.lastPointerX;
        const dy = e.clientY - this.lastPointerY;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;

        if (
          Math.abs(e.clientX - this.pointerDownX) > 5 ||
          Math.abs(e.clientY - this.pointerDownY) > 5
        ) {
          this.dragMoved = true;
        }

        this.targetInspectYaw += dx * 0.008;
        this.targetInspectPitch = THREE.MathUtils.clamp(
          this.targetInspectPitch + dy * 0.006,
          -0.65,
          0.65,
        );
        return;
      }

      // Throttled hover raycast (20fps max)
      const now = performance.now();
      if (now - this.lastHoverRaycastMs < 50) return;
      this.lastHoverRaycastMs = now;

      const hit = this.pickObject(e);
      if (hit) {
        dom.style.cursor = 'pointer';
        const sId = hit.userData.stoneId as InfinityStoneId | undefined;
        if (sId && sId !== this.hoveredStoneId) {
          this.hoveredStoneId = sId;
          this.callbacks.onHoverStone(sId);
        }
      } else {
        dom.style.cursor = this.isDragging ? 'grabbing' : 'grab';
        if (this.hoveredStoneId !== null) {
          this.hoveredStoneId = null;
          this.callbacks.onHoverStone(null);
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      if (this.dragMoved) return;

      const hit = this.pickObject(e);
      if (!hit) return;
      const { kind, stoneId, stepIndex } = hit.userData as {
        kind?: string;
        stoneId?: InfinityStoneId;
        stepIndex?: number;
      };

      if (kind === 'stone' && stoneId && (this.state.chapter === 'explorer' || this.state.chapter === 'birth')) {
        this.callbacks.onSelectStone(stoneId);
      } else if (kind === 'quest-planet' && typeof stepIndex === 'number' && this.state.chapter === 'quest') {
        this.callbacks.onSelectQuestStep(stepIndex);
      } else if (kind === 'gauntlet-stone' && stoneId && this.state.chapter === 'gauntlet') {
        this.callbacks.onSelectStone(stoneId);
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      this.callbacks.onContextLost?.(true);
    };

    const onContextRestored = () => {
      this.callbacks.onContextLost?.(false);
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('webglcontextlost', onContextLost);
    dom.addEventListener('webglcontextrestored', onContextRestored);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);
    window.addEventListener('resize', this.handleResize);

    // Store cleanup reference
    this.unbindEvents = () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('webglcontextlost', onContextLost);
      dom.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('resize', this.handleResize);
      this.resizeObserver?.disconnect();
    };
  }

  private unbindEvents: () => void = () => {};

  private pickObject(e: PointerEvent): THREE.Object3D | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    _ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(_ndc, this.camera);
    const visibleClickables = this.clickableObjects.filter((obj) => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (!cur.visible) return false;
        cur = cur.parent;
      }
      return true;
    });
    const hits = this.raycaster.intersectObjects(visibleClickables, false);
    return hits.length > 0 ? hits[0].object : null;
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(320, this.container.clientWidth || window.innerWidth);
    const height = Math.max(320, this.container.clientHeight || 560);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private updateBirthChapter(dt: number): void {
    const speed = this.state.reducedMotion ? 0 : 1;
    this.birthElapsed = Math.min(12, this.birthElapsed + dt * speed);
    const t = this.state.reducedMotion ? 8.5 : this.birthElapsed;

    const progress01 = THREE.MathUtils.clamp(t / 7.5, 0, 1);
    if (Math.abs(progress01 - this.lastBirthProgressSent) > 0.03 || progress01 >= 1) {
      this.lastBirthProgressSent = progress01;
      this.callbacks.onBirthProgress?.(progress01);
    }

    // Stage 0: Primordial singularity compresses & pulses (0..2.4s)
    // Stage 1: Cosmic explosion & energy stream separation (2.4..6.2s)
    // Stage 2: Six glowing stones materialize & float in orbital crown (6.2s+)
    const explodeT = THREE.MathUtils.smoothstep(t, 2.0, 5.2);
    const formT = THREE.MathUtils.smoothstep(t, 4.2, 7.2);

    const coreScale =
      t < 2.2
        ? 0.65 + Math.sin(this.elapsed * 7) * 0.09 + (t / 2.2) * 0.45
        : Math.max(0.01, (1 - explodeT) * 1.45);
    this.primordialCore.scale.setScalar(coreScale);
    this.primordialCore.visible = coreScale > 0.04;
    this.primordialCore.rotation.y += dt * 1.2 * speed;

    this.primordialRings.forEach((ring, i) => {
      ring.rotation.x += dt * (0.7 + i * 0.35) * speed;
      ring.rotation.y += dt * (0.5 + i * 0.2) * speed;
      const s = t < 2.2 ? 1 + i * 0.1 : 1 + explodeT * (4.5 + i * 1.2);
      ring.scale.setScalar(s);
      (ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.68 * (1 - explodeT * 0.92));
    });

    // Expanding shockwave torus
    const sw = THREE.MathUtils.clamp((t - 2.1) / 2.8, 0, 1);
    this.shockwaveRing.scale.setScalar(0.4 + sw * 13.5);
    this.shockwaveMat.opacity = sw > 0 && sw < 1 ? Math.sin(sw * Math.PI) * 0.85 : 0;

    // Radial explosion particles
    const bPos = this.burstPoints.geometry.attributes.position as THREE.BufferAttribute;
    const expansion = explodeT * 1.35;
    for (let i = 0; i < bPos.count; i++) {
      bPos.setXYZ(
        i,
        this.burstBaseDirs[i * 3] * expansion,
        this.burstBaseDirs[i * 3 + 1] * expansion,
        this.burstBaseDirs[i * 3 + 2] * expansion,
      );
    }
    bPos.needsUpdate = true;
    (this.burstPoints.material as THREE.PointsMaterial).opacity =
      explodeT > 0.01 ? (1 - formT * 0.55) * 0.88 : 0;

    // Six energy streams separating into the six stones
    this.stoneRigs.forEach((rig, stoneId) => {
      const idx = INFINITY_STONES.findIndex((s) => s.id === stoneId);
      const streamFade = explodeT * (1 - formT * 0.62);
      rig.streamMat.opacity = Math.max(0, streamFade * 0.85);
      rig.streamMesh.visible = explodeT > 0.02;

      const travel = THREE.MathUtils.clamp((t - (2.2 + idx * 0.14)) / 3.2, 0, 1);
      const easedTravel = THREE.MathUtils.smoothstep(travel, 0, 1);
      rig.streamCurve.getPoint(easedTravel, _v1);
      _v1.y += Math.sin(this.elapsed * 1.5 + idx) * 0.12 * formT;

      rig.root.position.copy(_v1);
      const stoneScale = Math.max(0.08, easedTravel * 0.95);
      rig.root.scale.setScalar(stoneScale);
      rig.crystalGroup.rotation.y = this.elapsed * (0.6 + idx * 0.08) * speed;
      rig.containerGroup.visible = false;
      rig.haloMesh.lookAt(this.camera.position);
    });

    // Choreographed camera pull-back during Cosmic Birth
    _camTargetPos.set(
      Math.sin(this.elapsed * 0.18 * speed) * 1.2,
      0.7 + formT * 0.25,
      8.5 + formT * 3.8,
    );
    _camTargetLook.set(0, 0, 0);
    this.accentPointLight.color.set('#e2b76e');
    this.accentPointLight.intensity = 3.2 + (1 - explodeT) * 2.2;
  }

  private updateExplorerChapter(dt: number): void {
    const selectedId = this.state.selectedStoneId;
    const motion = this.state.reducedMotion ? 0 : 1;

    this.stoneRigs.forEach((rig, stoneId) => {
      const idx = INFINITY_STONES.findIndex((s) => s.id === stoneId);
      const isSelected = selectedId === stoneId;
      const isHovered = this.hoveredStoneId === stoneId;

      if (selectedId === null) {
        // Semi-circular showcase of all 6 stones
        _v1.copy(rig.arcPosition);
        _v1.y += Math.sin(this.elapsed * 1.6 + idx * 1.1) * 0.14 * motion;
        const targetScale = isHovered ? 1.18 : 0.96;

        rig.root.position.x = THREE.MathUtils.damp(rig.root.position.x, _v1.x, 5.5, dt);
        rig.root.position.y = THREE.MathUtils.damp(rig.root.position.y, _v1.y, 5.5, dt);
        rig.root.position.z = THREE.MathUtils.damp(rig.root.position.z, _v1.z, 5.5, dt);

        const nextS = THREE.MathUtils.damp(rig.root.scale.x, targetScale, 6, dt);
        rig.root.scale.setScalar(nextS);
        rig.containerGroup.visible = isHovered;
        rig.containerGroup.scale.setScalar(0.68);
        rig.coreMat.emissiveIntensity = THREE.MathUtils.damp(
          rig.coreMat.emissiveIntensity,
          isHovered ? 1.7 : 1.05,
          6,
          dt,
        );
        rig.crystalGroup.rotation.y += dt * (isHovered ? 1.1 : 0.45) * motion;
        rig.crystalGroup.rotation.x = THREE.MathUtils.damp(rig.crystalGroup.rotation.x, 0.15, 4, dt);
      } else if (isSelected) {
        // Bring selected stone forward into hero close-up with full artifact container!
        rig.root.position.x = THREE.MathUtils.damp(rig.root.position.x, 0, 5.5, dt);
        rig.root.position.y = THREE.MathUtils.damp(
          rig.root.position.y,
          0.18 + Math.sin(this.elapsed * 1.5) * 0.08 * motion,
          5.5,
          dt,
        );
        rig.root.position.z = THREE.MathUtils.damp(rig.root.position.z, 2.55, 5.5, dt);

        const nextS = THREE.MathUtils.damp(rig.root.scale.x, 1.48, 5.5, dt);
        rig.root.scale.setScalar(nextS);
        rig.containerGroup.visible = true;
        const cS = THREE.MathUtils.damp(rig.containerGroup.scale.x, 0.96, 5, dt);
        rig.containerGroup.scale.setScalar(cS);
        rig.containerGroup.rotation.y = this.inspectYaw + this.elapsed * 0.28 * motion;
        rig.containerGroup.rotation.x = this.inspectPitch * 0.8;

        rig.crystalGroup.rotation.y = this.inspectYaw * 1.2 + this.elapsed * 0.65 * motion;
        rig.crystalGroup.rotation.x = this.inspectPitch;
        rig.coreMat.emissiveIntensity = THREE.MathUtils.damp(
          rig.coreMat.emissiveIntensity,
          1.65,
          5,
          dt,
        );
      } else {
        // Push unselected stones gently back into a deep ambient constellation ring
        const backX = rig.arcPosition.x * 1.38;
        const backY = rig.arcPosition.y + 0.55;
        const backZ = rig.arcPosition.z - 5.2;
        rig.root.position.x = THREE.MathUtils.damp(rig.root.position.x, backX, 4.5, dt);
        rig.root.position.y = THREE.MathUtils.damp(rig.root.position.y, backY, 4.5, dt);
        rig.root.position.z = THREE.MathUtils.damp(rig.root.position.z, backZ, 4.5, dt);

        const nextS = THREE.MathUtils.damp(rig.root.scale.x, 0.54, 5, dt);
        rig.root.scale.setScalar(nextS);
        rig.containerGroup.visible = false;
        rig.coreMat.emissiveIntensity = THREE.MathUtils.damp(
          rig.coreMat.emissiveIntensity,
          0.6,
          5,
          dt,
        );
        rig.crystalGroup.rotation.y += dt * 0.3 * motion;
      }

      rig.motes.rotation.y += dt * (isSelected ? 0.55 : 0.28) * motion;
      rig.haloMesh.lookAt(this.camera.position);
    });

    if (selectedId) {
      const stone = INFINITY_STONE_BY_ID[selectedId];
      _camTargetPos.set(0, 0.35, 8.2);
      _camTargetLook.set(0, 0.15, 2.2);
      _color.set(stone.hex);
      this.accentPointLight.color.lerp(_color, 0.08);
      this.accentPointLight.intensity = 4.2;
      this.rimLight.color.lerp(_color, 0.06);
    } else {
      _camTargetPos.set(
        Math.sin(this.inspectYaw * 0.35) * 1.6,
        0.55 + this.inspectPitch * 0.8,
        11.6,
      );
      _camTargetLook.set(0, 0.05, -0.5);
      _color.set('#e2b76e');
      this.accentPointLight.color.lerp(_color, 0.06);
      this.accentPointLight.intensity = 3.0;
    }
  }

  private updateQuestChapter(dt: number): void {
    const activeIdx = this.state.questStepIndex;
    const activeStep = THANOS_QUEST_STEPS[activeIdx] ?? THANOS_QUEST_STEPS[0];
    const motion = this.state.reducedMotion ? 0 : 1;

    this.questPlanets.forEach((planet, idx) => {
      const isCurrent = idx === activeIdx;
      const isVisited = idx <= activeIdx;
      planet.root.rotation.y += dt * (isCurrent ? 0.55 : 0.22) * motion;
      const targetScale = isCurrent ? 1.24 : isVisited ? 0.92 : 0.78;
      const s = THREE.MathUtils.damp(planet.root.scale.x, targetScale, 5.5, dt);
      planet.root.scale.setScalar(s);

      planet.beaconMat.opacity = isCurrent
        ? 0.65 + Math.sin(this.elapsed * 3.2) * 0.2
        : isVisited
          ? 0.28
          : 0.1;
      planet.beaconRing.rotation.z += dt * 0.8 * motion;
    });

    this.questRouteLines.forEach((mesh, idx) => {
      const mat = mesh.material as THREE.MeshBasicMaterial;
      const activeRoute = idx < activeIdx;
      mat.opacity = THREE.MathUtils.damp(mat.opacity, activeRoute ? 0.75 : 0.16, 4, dt);
    });

    // Position the Infinity Gauntlet cleanly in the lower foreground anchor during Quest
    this.gauntletRoot.position.x = THREE.MathUtils.damp(this.gauntletRoot.position.x, 0, 5, dt);
    this.gauntletRoot.position.y = THREE.MathUtils.damp(this.gauntletRoot.position.y, -2.05, 5, dt);
    this.gauntletRoot.position.z = THREE.MathUtils.damp(this.gauntletRoot.position.z, 2.3, 5, dt);
    const gScale = THREE.MathUtils.damp(this.gauntletRoot.scale.x, 0.66, 5, dt);
    this.gauntletRoot.scale.setScalar(gScale);
    this.gauntletRoot.rotation.y = THREE.MathUtils.damp(
      this.gauntletRoot.rotation.y,
      Math.sin(this.elapsed * 0.45) * 0.24 * motion,
      4,
      dt,
    );
    this.gauntletRoot.rotation.x = THREE.MathUtils.damp(this.gauntletRoot.rotation.x, -0.18, 4, dt);

    // Animate traveling stone orb from active planet into Gauntlet
    if (this.questTravelCurve && this.questTravelProgress < 1) {
      this.questTravelProgress = Math.min(1, this.questTravelProgress + dt * 0.68);
      const eased = THREE.MathUtils.smoothstep(this.questTravelProgress, 0, 1);
      this.questTravelCurve.getPoint(eased, _v2);
      this.questTravelOrb.position.copy(_v2);
      this.questTravelOrb.visible = this.questTravelProgress < 0.99;
      if (this.questTravelProgress >= 0.98) {
        this.triggerGauntletShockwave(activeStep.planetAccentHex);
      }
    }

    // Swoop camera gently toward active planet while keeping Gauntlet & galaxy map framed
    _camTargetPos.set(
      activeStep.mapPosition[0] * 0.42 + Math.sin(this.inspectYaw * 0.4) * 1.4,
      activeStep.mapPosition[1] * 0.25 + 1.15,
      11.8,
    );
    _camTargetLook.set(activeStep.mapPosition[0] * 0.34, activeStep.mapPosition[1] * 0.16 - 0.3, -0.8);

    _color.set(activeStep.planetAccentHex);
    this.accentPointLight.color.lerp(_color, 0.08);
    this.accentPointLight.intensity = 3.8;
    this.updateGauntletVisuals(dt);
  }

  private updateGauntletChapter(dt: number): void {
    const motion = this.state.reducedMotion ? 0 : 1;

    this.gauntletRoot.position.x = THREE.MathUtils.damp(this.gauntletRoot.position.x, 0, 5.5, dt);
    this.gauntletRoot.position.y = THREE.MathUtils.damp(
      this.gauntletRoot.position.y,
      0.1 + Math.sin(this.elapsed * 1.2) * 0.09 * motion,
      5.5,
      dt,
    );
    this.gauntletRoot.position.z = THREE.MathUtils.damp(this.gauntletRoot.position.z, 0.4, 5.5, dt);
    const s = THREE.MathUtils.damp(this.gauntletRoot.scale.x, 1.35, 5.5, dt);
    this.gauntletRoot.scale.setScalar(s);

    const autoYaw = this.isDragging ? 0 : Math.sin(this.elapsed * 0.42) * 0.28 * motion;
    this.gauntletRoot.rotation.y = THREE.MathUtils.damp(
      this.gauntletRoot.rotation.y,
      this.inspectYaw + autoYaw,
      5.5,
      dt,
    );
    this.gauntletRoot.rotation.x = THREE.MathUtils.damp(
      this.gauntletRoot.rotation.x,
      this.inspectPitch * 0.65 - 0.05,
      5.5,
      dt,
    );

    _camTargetPos.set(0, 0.45, 7.8);
    _camTargetLook.set(0, 0.15, 0.4);
    this.updateGauntletVisuals(dt);
  }

  private updateGauntletVisuals(dt: number): void {
    const count = this.state.collectedStones.length;
    const isFull = count >= 6;
    const motion = this.state.reducedMotion ? 0 : 1;

    this.gauntletSockets.forEach((rig) => {
      if (!rig.stoneMesh.visible) return;
      rig.pulseScale = THREE.MathUtils.damp(rig.pulseScale, 1.0, 5, dt);
      const hoverBoost = this.hoveredStoneId === rig.stoneId ? 1.22 : 1.0;
      rig.stoneMesh.scale.setScalar(rig.pulseScale * hoverBoost);
      rig.stoneMesh.rotation.z += dt * 0.7 * motion;

      const baseGlow = isFull ? 0.92 : 0.66;
      rig.glowMat.opacity = baseGlow + Math.sin(this.elapsed * 3.0) * 0.12 * motion;
      rig.glowSprite.lookAt(this.camera.position);
    });

    // Vein energy surge across Gauntlet metal
    const targetVeinGlow = count === 0 ? 0.08 : isFull ? 2.1 + Math.sin(this.elapsed * 3.5) * 0.4 : 0.25 + count * 0.18;
    this.gauntletVeinMat.emissiveIntensity = THREE.MathUtils.damp(
      this.gauntletVeinMat.emissiveIntensity,
      targetVeinGlow,
      5,
      dt,
    );

    if (isFull) {
      // Cycle subtle prismatic cosmic hue across full 6/6 Gauntlet aura
      const hue = (this.elapsed * 0.09 * motion) % 1;
      _color.setHSL(hue, 0.85, 0.62);
      this.gauntletVeinMat.emissive.lerp(_color, 0.08);
      this.accentPointLight.color.lerp(_color, 0.06);
      this.accentPointLight.intensity = 4.6;
      this.gauntletFullAuraMat.opacity = THREE.MathUtils.damp(
        this.gauntletFullAuraMat.opacity,
        0.72 + Math.sin(this.elapsed * 2.4) * 0.1,
        4,
        dt,
      );
      this.gauntletFullAura.lookAt(this.camera.position);
    } else {
      this.gauntletFullAuraMat.opacity = THREE.MathUtils.damp(
        this.gauntletFullAuraMat.opacity,
        0,
        5,
        dt,
      );
      if (count > 0) {
        const latest = INFINITY_STONE_BY_ID[this.state.collectedStones[count - 1]];
        _color.set(latest.hex);
        this.gauntletVeinMat.emissive.lerp(_color, 0.08);
        if (this.state.chapter === 'gauntlet') {
          this.accentPointLight.color.lerp(_color, 0.08);
          this.accentPointLight.intensity = 3.2 + count * 0.2;
        }
      } else if (this.state.chapter === 'gauntlet') {
        _color.set('#e2b76e');
        this.accentPointLight.color.lerp(_color, 0.08);
        this.accentPointLight.intensity = 2.6;
      }
    }

    // Impact shockwave expansion
    if (this.questShockwaveTimer < 1) {
      this.questShockwaveTimer = Math.min(1, this.questShockwaveTimer + dt * 1.4);
      this.questShockwave.scale.setScalar(0.5 + this.questShockwaveTimer * 4.8);
      this.questShockwaveMat.opacity = (1 - this.questShockwaveTimer) * 0.78;
      this.questShockwave.lookAt(this.camera.position);
    } else {
      this.questShockwaveMat.opacity = 0;
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private tick = (): void => {
    if (this.disposed) return;

    const dt = Math.min(this.clock.getDelta(), this.isSoftwareGl ? 0.18 : 0.05);
    this.elapsed += dt;

    // Smoothly damp manual inspect orbit
    this.inspectYaw = THREE.MathUtils.damp(this.inspectYaw, this.targetInspectYaw, 6, dt);
    this.inspectPitch = THREE.MathUtils.damp(this.inspectPitch, this.targetInspectPitch, 6, dt);

    // Subtle cosmic starfield drift
    if (!this.state.reducedMotion) {
      this.starfield.rotation.y += dt * 0.015;
      this.starfield.rotation.x += dt * 0.004;
    }

    if (this.state.chapter === 'birth') {
      this.updateBirthChapter(dt);
    } else if (this.state.chapter === 'explorer') {
      this.updateExplorerChapter(dt);
    } else if (this.state.chapter === 'quest') {
      this.updateQuestChapter(dt);
    } else {
      this.updateGauntletChapter(dt);
    }

    // Smooth exponential camera choreography
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTargetPos.x, 4.5, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTargetPos.y, 4.5, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTargetPos.z, 4.5, dt);

    _currentLook.x = THREE.MathUtils.damp(_currentLook.x, _camTargetLook.x, 4.5, dt);
    _currentLook.y = THREE.MathUtils.damp(_currentLook.y, _camTargetLook.y, 4.5, dt);
    _currentLook.z = THREE.MathUtils.damp(_currentLook.z, _camTargetLook.z, 4.5, dt);
    this.camera.lookAt(_currentLook);

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.unbindEvents();

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.LineSegments) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material?.dispose();
        }
      }
    });

    this.glowTextures.forEach((t) => t.dispose());
    this.brushedTex.dispose();
    this.envTex?.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
