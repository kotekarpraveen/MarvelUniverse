import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { VignetteShader } from 'three/addons/shaders/VignetteShader.js';
import gsap from 'gsap';
import { detectWebGLCapabilities } from '../performance/webglCapabilities';
import { createNebulaSkyMaterial } from '../shaders/portalShaders';
import {
  createDimensionalPortal,
  type PortalAssembly,
  type PortalInstanceConfig,
} from './PortalArchitecture';
import { ENVIRONMENT_RECIPES, type EnvironmentRecipe } from './EnvironmentPresets';
import {
  buildWorldArchitectures,
  TIMELINE_BRANCH_CAMERA_TARGETS,
  type WorldArchitectureRig,
} from './WorldArchitectures';
import { toDirectTmdbUrl } from '../../data/visualAssetRegistry';
import type {
  EnvironmentArchetype,
  EnvironmentPresetId,
  VisualQuality,
} from '../../types/multiverse';

export interface HoveredPortalInfo {
  id: string;
  label: string;
  sublabel: string;
  meta: string;
  entityType: 'universe' | 'character' | 'movie';
  entityId: string;
  screenX: number;
  screenY: number;
}

export interface SceneCallbacks {
  onHoverPortal?: (info: HoveredPortalInfo | null) => void;
  onSelectPortal?: (portal: PortalInstanceConfig) => void;
  onContextLost?: (lost: boolean) => void;
}

export interface SceneDirectorConfig {
  mode:
    | 'home'
    | 'multiverse-nexus'
    | 'universe-detail'
    | 'character-gallery'
    | 'character-detail'
    | 'movie-stage'
    | 'timeline';
  environment: EnvironmentPresetId;
  archetype: EnvironmentArchetype | 'timeline';
  portals: PortalInstanceConfig[];
  cameraPos: [number, number, number];
  cameraLookAt: [number, number, number];
  introOpen?: boolean;
}

// Pre-allocated module-scope helpers for zero-GC animation loop
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _colorTarget = new THREE.Color();
const _pointerNdc = new THREE.Vector2();
const _dummy = new THREE.Object3D();

export class MultiverseSceneManager {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private raycaster = new THREE.Raycaster();
  private textureLoader = new THREE.TextureLoader();
  private textureCache = new Map<string, THREE.Texture>();

  private nebulaMat: THREE.ShaderMaterial;
  private worldRig: WorldArchitectureRig;
  private portalsGroup = new THREE.Group();
  private portals: PortalAssembly[] = [];

  // Instanced cosmic particle engine
  private dustMesh: THREE.InstancedMesh;
  private dustData: {
    x: number;
    y: number;
    z: number;
    speed: number;
    scale: number;
    phase: number;
  }[] = [];
  private dustMat: THREE.MeshBasicMaterial;
  // Maximum particle pool; active count is scaled to device/quality settings.
  private particleCount = 720;

  // Lighting rig
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private fog: THREE.FogExp2;

  // CameraDirector state
  private cameraBasePos = new THREE.Vector3(0, 0.3, 8.8);
  private cameraLookTarget = new THREE.Vector3(0, 0.1, 0);
  private currentLookAt = new THREE.Vector3(0, 0.1, 0);
  private pointerX = 0;
  private pointerY = 0;
  private isTransitioning = false;
  private hoveredPortalId: string | null = null;
  private lastRaycastMs = 0;

  // Performance & lifecycle state
  private isSoftwareGl: boolean;
  private quality: VisualQuality = 'high';
  private reducedMotion = false;
  private targetRecipe: EnvironmentRecipe = ENVIRONMENT_RECIPES['cosmic-blue'];
  private scrollOffsetX = 0;
  private scrollOffsetY = 0;
  private scrollOffsetZ = 0;
  private particleSpeedFactor = 1.0;
  private targetParticleSpeed = 1.0;
  private frameId = 0;
  private lastFrameTime = 0;
  private sceneReady = false;
  private disposed = false;

  constructor(
    container: HTMLElement,
    callbacks: SceneCallbacks,
    initialQuality: VisualQuality = 'high',
    reducedMotion = false,
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.quality = initialQuality;
    this.reducedMotion = reducedMotion;
    this.textureLoader.setCrossOrigin('anonymous');

    const caps = detectWebGLCapabilities();
    this.isSoftwareGl = caps.isSoftwareGl;

    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);

    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2('#040814', 0.022);
    this.scene.fog = this.fog;
    this.scene.background = new THREE.Color('#04060B');

    this.camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 220);
    this.camera.position.copy(this.cameraBasePos);
    this.camera.lookAt(this.cameraLookTarget);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = false; // Volumetric cosmic scene uses calibrated PBR + IBL
    this.applyPixelRatio();
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Mandatory Studio Environment Reflection (RoomEnvironment PMREM) on all devices
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    pmrem.dispose();

    // Balanced 3-point physically-based lighting rig (warm key, cool hemisphere fill, dramatic rim)
    this.keyLight = new THREE.DirectionalLight('#F3E5D0', 1.75);
    this.keyLight.position.set(6, 9, 10);
    this.scene.add(this.keyLight);

    this.hemiLight = new THREE.HemisphereLight('#5FA8E8', '#0A1020', 0.95);
    this.scene.add(this.hemiLight);

    this.rimLight = new THREE.DirectionalLight('#38BDF8', 1.4);
    this.rimLight.position.set(-8, 4, -9);
    this.scene.add(this.rimLight);

    // Deep cosmic nebula sky dome
    const skyGeo = new THREE.SphereGeometry(95, 36, 24);
    this.nebulaMat = createNebulaSkyMaterial();
    const skyMesh = new THREE.Mesh(skyGeo, this.nebulaMat);
    skyMesh.frustumCulled = false;
    this.scene.add(skyMesh);

    // Distinct 3D World Architectures
    this.worldRig = buildWorldArchitectures();
    this.scene.add(this.worldRig.root);

    // Instanced cosmic particle dust across depth layers
    const isMobileViewport = width < 768;
    this.particleCount = 720;
    const dustGeo = new THREE.OctahedronGeometry(0.032, 0);
    this.dustMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#93C5FD'),
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.dustMesh = new THREE.InstancedMesh(dustGeo, this.dustMat, this.particleCount);
    this.dustMesh.count = this.getParticleCountForQuality(width, initialQuality);
    this.dustMesh.frustumCulled = false;

    for (let i = 0; i < this.particleCount; i++) {
      const x = (Math.random() - 0.5) * 44;
      const y = (Math.random() - 0.5) * 26;
      const z = (Math.random() - 0.5) * 34 - 4;
      const speed = 0.14 + Math.random() * 0.36;
      const scale = 0.5 + Math.random() * 1.65;
      const phase = Math.random() * Math.PI * 2;
      this.dustData.push({ x, y, z, speed, scale, phase });
      _dummy.position.set(x, y, z);
      _dummy.scale.setScalar(scale);
      _dummy.updateMatrix();
      this.dustMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.dustMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.dustMesh);

    this.scene.add(this.portalsGroup);

    // Post-processing composer on real GPUs only (calibrated bloom + subtle vignette)
    if (!this.isSoftwareGl && !isMobileViewport && initialQuality !== 'performance') {
      this.setupComposer(width, height);
    }

    // Raycaster strictly checks Layer 1 invisible portal proxies
    this.raycaster.layers.set(1);

    this.bindEvents();

    // Compile shaders asynchronously where supported. Synchronous renderer.compile()
    // can stall the main thread while the rest of the interface is already usable.
    if (!this.isSoftwareGl && typeof this.renderer.compileAsync === 'function') {
      this.renderer.domElement.style.visibility = 'hidden';
      this.renderer.compileAsync(this.scene, this.camera).then(() => {
        if (this.disposed) return;
        this.sceneReady = true;
        this.renderer.domElement.style.visibility = 'visible';
        if (!document.hidden) this.tick();
      }).catch(() => {
        if (this.disposed) return;
        this.sceneReady = true;
        this.renderer.domElement.style.visibility = 'visible';
        if (!document.hidden) this.tick();
      });
    } else {
      this.sceneReady = true;
      this.tick();
    }
  }

  private setupComposer(width: number, height: number) {
    const composer = new EffectComposer(this.renderer);
    composer.addPass(new RenderPass(this.scene, this.camera));

    const bloom = new UnrealBloomPass(
      new THREE.Vector2(Math.floor(width / 2), Math.floor(height / 2)),
      0.42, // Controlled bloom — never blown-out neon
      0.55,
      0.72,
    );
    composer.addPass(bloom);

    const vignette = new ShaderPass(VignetteShader);
    vignette.uniforms['offset'].value = 1.05;
    vignette.uniforms['darkness'].value = 1.05;
    composer.addPass(vignette);

    this.bloomPass = bloom;
    this.composer = composer;
  }

  private getParticleCountForQuality(width: number, quality: VisualQuality): number {
    if (this.isSoftwareGl) return 180;
    if (width < 768) return quality === 'performance' ? 160 : quality === 'balanced' ? 240 : 320;
    return quality === 'performance' ? 240 : quality === 'balanced' ? 480 : 720;
  }

  private applyPixelRatio() {
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      return;
    }
    const dpr = window.devicePixelRatio || 1;
    // Avoid rendering at native 2x DPR on large desktop displays; it can
    // multiply fill-rate cost without a visible benefit at normal viewing distance.
    const cap =
      this.quality === 'high' ? 1.5 : this.quality === 'balanced' ? 1.25 : 1;
    this.renderer.setPixelRatio(Math.min(dpr, cap));
  }

  public setVisualQuality(quality: VisualQuality) {
    this.quality = quality;
    this.applyPixelRatio();
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.dustMesh.count = this.getParticleCountForQuality(width, quality);

    if (quality === 'performance' || this.isSoftwareGl || width < 768) {
      if (this.composer) {
        this.composer.dispose();
        this.composer = null;
        this.bloomPass = null;
      }
    } else if (!this.composer) {
      this.setupComposer(width, height);
    }
  }

  public setReducedMotion(reduced: boolean) {
    this.reducedMotion = reduced;
  }

  public setEnvironmentPreset(
    env: EnvironmentPresetId,
    archetype?: EnvironmentArchetype | 'timeline',
    particleIntensity?: number,
  ) {
    this.targetRecipe = ENVIRONMENT_RECIPES[env] ?? ENVIRONMENT_RECIPES['cosmic-blue'];
    if (archetype) {
      this.worldRig.setActiveArchetype(archetype);
    }
    if (typeof particleIntensity === 'number') {
      this.targetParticleSpeed = 0.65 + particleIntensity * 1.15;
    }
  }

  public setScrollMotion(progress01: number) {
    if (this.reducedMotion) {
      this.scrollOffsetX = 0;
      this.scrollOffsetY = 0;
      this.scrollOffsetZ = 0;
      return;
    }
    const clamped = Math.max(0, Math.min(1, progress01));
    // Gentle organic S-curve orbital drift coordinated with scroll
    this.scrollOffsetX = Math.sin(clamped * Math.PI * 3.0) * 0.85;
    this.scrollOffsetY = Math.cos(clamped * Math.PI * 2.0) * 0.42;
    this.scrollOffsetZ = -Math.sin(clamped * Math.PI) * 1.1;
  }

  public configureScene(cfg: SceneDirectorConfig) {
    this.setEnvironmentPreset(cfg.environment, cfg.archetype, 0.85);
    this.scrollOffsetX = 0;
    this.scrollOffsetY = 0;
    this.scrollOffsetZ = 0;

    // Clear previous portals cleanly
    this.clearPortals();

    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    const isNarrow = (this.container.clientWidth || window.innerWidth) < 768;

    cfg.portals.forEach((pCfg, idx) => {
      const scaledCfg: PortalInstanceConfig = isNarrow
        ? {
            ...pCfg,
            radius: (pCfg.radius ?? 2.3) * (cfg.portals.length > 1 ? 0.78 : 0.86),
            position: [
              pCfg.position[0] * 0.56,
              pCfg.position[1],
              pCfg.position[2],
            ],
          }
        : pCfg;

      const assembly = createDimensionalPortal(
        scaledCfg,
        this.textureCache,
        this.textureLoader,
        maxAnisotropy,
        idx < 2, // Limit real-time point lights for performance
      );

      if (cfg.introOpen && !this.reducedMotion) {
        assembly.openProgress = 0.04;
        assembly.targetOpen = 1;
        assembly.group.scale.setScalar(0.86);
        gsap.to(assembly.group.scale, {
          x: 1,
          y: 1,
          z: 1,
          duration: 1.65,
          delay: 0.35,
          ease: 'power3.out',
        });
      }

      this.portalsGroup.add(assembly.group);
      this.portals.push(assembly);
    });

    const targetCamPos: [number, number, number] = isNarrow
      ? [cfg.cameraPos[0], cfg.cameraPos[1], cfg.cameraPos[2] * 1.24]
      : cfg.cameraPos;

    this.moveCameraTo(targetCamPos, cfg.cameraLookAt, cfg.introOpen ? 1.9 : 1.15);
  }

  public updateHeroPortal(
    portraitUrl: string,
    primaryHex: string,
    secondaryHex: string,
    meta?: Partial<PortalInstanceConfig>,
  ) {
    const first = this.portals[0];
    if (!first) return;
    first.setColors(primaryHex, secondaryHex);
    if (meta) {
      first.config = { ...first.config, ...meta, portraitUrl, primaryHex, secondaryHex };
    }
    const cached = this.textureCache.get(portraitUrl);
    if (cached) {
      first.setPortraitTexture(cached);
    } else {
      const loadTextureWithFallback = (url: string, allowFallback: boolean) => {
        this.textureLoader.load(
          url,
          (tex) => {
            this.textureCache.set(portraitUrl, tex);
            if (!this.disposed && first.config.portraitUrl === portraitUrl) {
              first.setPortraitTexture(tex);
            }
          },
          undefined,
          () => {
            if (!allowFallback) return;
            const direct = toDirectTmdbUrl(url);
            if (direct && direct !== url) {
              loadTextureWithFallback(direct, false);
            }
          },
        );
      };
      loadTextureWithFallback(portraitUrl, true);
    }
  }

  public focusPortalById(portalId: string | null) {
    this.portals.forEach((p) => {
      p.targetHover = p.id === portalId ? 1 : 0;
    });
    if (!portalId) {
      this.hoveredPortalId = null;
      return;
    }
    const target = this.portals.find((p) => p.id === portalId);
    if (target) {
      this.hoveredPortalId = portalId;
      // Gently pan camera gaze toward the selected universe portal for tactile depth feedback
      if (this.portals.length > 1 && !this.isTransitioning) {
        const tx = target.group.position.x * 0.38;
        const ty = target.group.position.y * 0.35 + 0.85;
        this.moveCameraTo([tx, ty, 13.4], [target.group.position.x * 0.55, target.group.position.y * 0.4, -2.2], 0.95);
      }
    }
  }

  public moveCameraTo(
    pos: [number, number, number],
    lookAt: [number, number, number],
    duration = 1.25,
  ) {
    gsap.killTweensOf(this.cameraBasePos);
    gsap.killTweensOf(this.cameraLookTarget);
    gsap.killTweensOf(this.camera);

    const d = this.reducedMotion ? 0.01 : duration;
    gsap.to(this.cameraBasePos, {
      x: pos[0],
      y: pos[1],
      z: pos[2],
      duration: d,
      ease: 'power3.inOut',
    });
    gsap.to(this.cameraLookTarget, {
      x: lookAt[0],
      y: lookAt[1],
      z: lookAt[2],
      duration: d,
      ease: 'power3.inOut',
    });
    gsap.to(this.camera, {
      fov: 46,
      duration: d * 0.85,
      ease: 'power2.out',
      onUpdate: () => this.camera.updateProjectionMatrix(),
    });
  }

  public playDimensionalTravel(
    targetPosition: [number, number, number] | null,
    onMidpoint: () => void,
    portalId?: string,
  ) {
    if (this.isTransitioning) {
      onMidpoint();
      return;
    }
    if (this.reducedMotion) {
      onMidpoint();
      return;
    }

    this.isTransitioning = true;
    const dest = targetPosition ?? [0, 0.2, 0];

    // Portal energy expansion on selection: surge matching (or closest) portal scale + glow
    const selectedPortal =
      (portalId ? this.portals.find((p) => p.id === portalId) : undefined) ??
      this.portals[0];

    const tl = gsap.timeline({
      onComplete: () => {
        this.isTransitioning = false;
      },
    });

    if (selectedPortal) {
      selectedPortal.targetHover = 1.6;
      tl.to(
        selectedPortal.group.scale,
        {
          x: 1.24,
          y: 1.24,
          z: 1.24,
          duration: 0.56,
          ease: 'power2.out',
        },
        0,
      );
    }

    tl.to(
      this.cameraBasePos,
      {
        x: dest[0],
        y: dest[1],
        z: dest[2] + 0.55,
        duration: 0.72,
        ease: 'power3.in',
      },
      0.06,
    );
    tl.to(
      this.cameraLookTarget,
      {
        x: dest[0],
        y: dest[1],
        z: dest[2] - 2.0,
        duration: 0.65,
        ease: 'power2.in',
      },
      '<',
    );
    tl.to(
      this.camera,
      {
        fov: 68,
        duration: 0.7,
        ease: 'power2.in',
        onUpdate: () => this.camera.updateProjectionMatrix(),
      },
      '<',
    );
    tl.add(() => {
      onMidpoint();
    });
    tl.to(this.camera, {
      fov: 46,
      duration: 0.9,
      ease: 'power3.out',
      onUpdate: () => this.camera.updateProjectionMatrix(),
    });
  }

  public playReverseTransition(onMidpoint: () => void) {
    if (this.isTransitioning || this.reducedMotion) {
      onMidpoint();
      return;
    }

    this.isTransitioning = true;
    const tl = gsap.timeline({
      onComplete: () => {
        this.isTransitioning = false;
      },
    });

    tl.to(this.cameraBasePos, {
      z: this.cameraBasePos.z + 2.6,
      duration: 0.42,
      ease: 'power2.in',
    });
    tl.to(
      this.camera,
      {
        fov: 41,
        duration: 0.4,
        ease: 'power2.in',
        onUpdate: () => this.camera.updateProjectionMatrix(),
      },
      '<',
    );
    tl.add(() => {
      onMidpoint();
    });
    tl.to(this.camera, {
      fov: 46,
      duration: 0.65,
      ease: 'power3.out',
      onUpdate: () => this.camera.updateProjectionMatrix(),
    });
  }

  public focusTimelineBranch(branchIndex: number, preset?: EnvironmentPresetId) {
    const target =
      TIMELINE_BRANCH_CAMERA_TARGETS[
        Math.max(0, Math.min(TIMELINE_BRANCH_CAMERA_TARGETS.length - 1, branchIndex))
      ];
    if (preset) {
      this.setEnvironmentPreset(preset, 'timeline');
    }
    this.moveCameraTo(target.cameraPos, target.cameraLookAt, 1.15);
  }

  private clearPortals() {
    this.portals.forEach((p) => {
      this.portalsGroup.remove(p.group);
      p.dispose();
    });
    this.portals = [];
    this.hoveredPortalId = null;
    this.callbacks.onHoverPortal?.(null);
  }

  private handleResize = () => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.applyPixelRatio();

    if (this.composer) {
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(Math.floor(width / 2), Math.floor(height / 2));
    }
  };

  private handlePointerMove = (ev: PointerEvent) => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const nx = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    this.pointerX = nx;
    this.pointerY = ny;

    // Throttle raycast to ~30Hz so pointer movement never causes frame drops
    const now = performance.now();
    if (now - this.lastRaycastMs < 32 || this.portals.length === 0) return;
    this.lastRaycastMs = now;

    this.performRaycast(nx, ny, ev.clientX, ev.clientY);
  };

  private handleClick = (ev: MouseEvent) => {
    if (this.portals.length === 0 || this.isTransitioning) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((ev.clientY - rect.top) / rect.height) * 2 + 1;

    _pointerNdc.set(nx, ny);
    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const proxies = this.portals.map((p) => p.hitProxy);
    const hits = this.raycaster.intersectObjects(proxies, false);
    if (hits.length > 0) {
      const portalId = hits[0].object.userData.portalId as string;
      const found = this.portals.find((p) => p.id === portalId);
      if (found) {
        this.callbacks.onSelectPortal?.(found.config);
      }
    }
  };

  private performRaycast(nx: number, ny: number, clientX: number, clientY: number) {
    _pointerNdc.set(nx, ny);
    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const proxies = this.portals.map((p) => p.hitProxy);
    const hits = this.raycaster.intersectObjects(proxies, false);

    const hitId = hits.length > 0 ? (hits[0].object.userData.portalId as string) : null;

    this.portals.forEach((p) => {
      p.targetHover = p.id === hitId ? 1 : 0;
    });

    if (hitId) {
      const found = this.portals.find((p) => p.id === hitId);
      this.renderer.domElement.style.cursor = 'pointer';
      if (found) {
        this.hoveredPortalId = hitId;
        this.callbacks.onHoverPortal?.({
          id: found.id,
          label: found.config.label,
          sublabel: found.config.sublabel,
          meta: found.config.meta,
          entityType: found.config.entityType,
          entityId: found.config.entityId,
          screenX: clientX,
          screenY: clientY,
        });
      }
    } else if (this.hoveredPortalId !== null) {
      this.hoveredPortalId = null;
      this.renderer.domElement.style.cursor = 'default';
      this.callbacks.onHoverPortal?.(null);
    }
  }

  private handleContextLost = (ev: Event) => {
    ev.preventDefault();
    this.callbacks.onContextLost?.(true);
  };

  private handleContextRestored = () => {
    this.callbacks.onContextLost?.(false);
  };

  private handleVisibilityChange = () => {
    if (document.hidden) {
      cancelAnimationFrame(this.frameId);
      this.frameId = 0;
      return;
    }
    this.lastFrameTime = 0;
    if (this.sceneReady && !this.disposed) this.tick();
  };

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    this.renderer.domElement.addEventListener('click', this.handleClick);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener(
      'webglcontextrestored',
      this.handleContextRestored,
    );
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 95);
    }
  }

  private tick = () => {
    if (this.disposed || !this.sceneReady || document.hidden) return;

    const now = performance.now();
    const frameInterval = this.quality === 'high' ? 1000 / 60 : this.quality === 'balanced' ? 1000 / 30 : 1000 / 24;
    if (this.lastFrameTime && now - this.lastFrameTime < frameInterval) {
      this.frameId = requestAnimationFrame(this.tick);
      return;
    }
    this.lastFrameTime = now;

    const rawDelta = Math.min(this.clock.getDelta(), 0.05);
    const dt = this.reducedMotion ? rawDelta * 0.12 : rawDelta;
    const elapsed = this.clock.getElapsedTime() * (this.reducedMotion ? 0.15 : 1.0);

    // 1. Smoothly damp environment colors, fog, and lighting rig toward target recipe
    const colorLerp = 1 - Math.exp(-2.4 * rawDelta);
    const r = this.targetRecipe;

    this.fog.color.lerp(_colorTarget.set(r.fogHex), colorLerp);
    this.fog.density = THREE.MathUtils.damp(this.fog.density, r.fogDensity, 2.2, rawDelta);

    this.nebulaMat.uniforms.uTime.value = elapsed;
    this.nebulaMat.uniforms.uColorDeep.value.lerp(_colorTarget.set(r.nebulaDeep), colorLerp);
    this.nebulaMat.uniforms.uColorPrimary.value.lerp(
      _colorTarget.set(r.nebulaPrimary),
      colorLerp,
    );
    this.nebulaMat.uniforms.uColorAccent.value.lerp(
      _colorTarget.set(r.nebulaAccent),
      colorLerp,
    );
    this.nebulaMat.uniforms.uColorHighlight.value.lerp(
      _colorTarget.set(r.nebulaHighlight),
      colorLerp,
    );

    this.keyLight.color.lerp(_colorTarget.set(r.keyLightHex), colorLerp);
    this.keyLight.intensity = THREE.MathUtils.damp(
      this.keyLight.intensity,
      r.keyIntensity,
      2.4,
      rawDelta,
    );
    this.hemiLight.color.lerp(_colorTarget.set(r.hemiSkyHex), colorLerp);
    this.hemiLight.groundColor.lerp(_colorTarget.set(r.hemiGroundHex), colorLerp);
    this.rimLight.color.lerp(_colorTarget.set(r.rimLightHex), colorLerp);
    this.dustMat.color.lerp(_colorTarget.set(r.particleHex), colorLerp);

    // 2. Animate World Architectures
    this.worldRig.shaftMaterials.forEach((m) => {
      m.uniforms.uTime.value = elapsed;
      m.uniforms.uColor.value.lerp(_colorTarget.set(r.shaftHex), colorLerp);
    });
    this.worldRig.pathwayMaterials.forEach((m) => {
      m.uniforms.uTime.value = elapsed;
    });

    if (this.worldRig.groups['cosmic-gateway'].visible) {
      this.worldRig.cosmicRing.rotation.z = elapsed * 0.045;
    }
    if (this.worldRig.groups['multiverse-nexus'].visible) {
      this.worldRig.nexusCore.rotation.y = elapsed * 0.35;
      this.worldRig.nexusCore.rotation.x = Math.sin(elapsed * 0.4) * 0.16;
    }
    if (this.worldRig.groups['dark-dimension'].visible) {
      const shards = this.worldRig.shardMatricesData;
      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];
        _dummy.position.set(
          s.basePos.x,
          s.basePos.y + Math.sin(elapsed * 0.45 + s.phase) * 0.35,
          s.basePos.z,
        );
        _dummy.rotation.set(
          elapsed * s.rotSpeed.x,
          elapsed * s.rotSpeed.y,
          elapsed * s.rotSpeed.z,
        );
        _dummy.scale.copy(s.scale);
        _dummy.updateMatrix();
        this.worldRig.darkShards.setMatrixAt(i, _dummy.matrix);
      }
      this.worldRig.darkShards.instanceMatrix.needsUpdate = true;
    }
    if (this.worldRig.groups['wakanda-citadel'].visible) {
      this.worldRig.wakandaSonicRing.rotation.z = elapsed * 0.14;
      this.worldRig.wakandaSonicRing.rotation.y = Math.sin(elapsed * 0.35) * 0.18;
    }
    if (this.worldRig.groups['mystic-mandala'].visible) {
      this.worldRig.mysticMandalaGroup.children.forEach((child, idx) => {
        child.rotation.z = elapsed * (idx % 2 === 0 ? 0.18 : -0.14) * (1 + idx * 0.2);
      });
    }

    // 3. Animate 3D Portals
    for (let i = 0; i < this.portals.length; i++) {
      const p = this.portals[i];
      p.hoverAmount = THREE.MathUtils.damp(p.hoverAmount, p.targetHover, 5.5, rawDelta);
      p.openProgress = THREE.MathUtils.damp(p.openProgress, p.targetOpen, 2.2, rawDelta);

      p.energyMaterial.uniforms.uTime.value = elapsed;
      p.energyMaterial.uniforms.uHover.value = p.hoverAmount;
      p.energyMaterial.uniforms.uOpen.value = p.openProgress;

      p.portraitMaterial.uniforms.uTime.value = elapsed;
      p.portraitMaterial.uniforms.uHover.value = p.hoverAmount;
      p.portraitMaterial.uniforms.uOpen.value = p.openProgress;

      p.membraneMaterial.uniforms.uTime.value = elapsed;
      p.membraneMaterial.uniforms.uHover.value = p.hoverAmount;
      p.membraneMaterial.uniforms.uOpen.value = p.openProgress;

      // Subtle architectural mechanical rotation + hover boost across all layers
      p.gyroRing.rotation.z -= dt * (0.14 + p.hoverAmount * 0.48);
      p.innerArcRing.rotation.z += dt * (0.11 + p.hoverAmount * 0.34);
      p.orbitMonoliths.rotation.z += dt * (0.08 + p.hoverAmount * 0.24);
      p.rimSparks.rotation.z -= dt * (0.22 + p.hoverAmount * 0.62);
      p.group.position.y =
        p.config.position[1] + Math.sin(elapsed * 0.7 + i * 1.3) * 0.12;

      if (p.portalLight) {
        p.portalLight.intensity = 2.4 + p.hoverAmount * 2.6;
      }
    }

    // 4. Animate instanced depth particles (zero GC) with environment-driven velocity
    this.particleSpeedFactor = THREE.MathUtils.damp(
      this.particleSpeedFactor,
      this.targetParticleSpeed,
      2.4,
      rawDelta,
    );
    for (let i = 0; i < this.dustMesh.count; i++) {
      const d = this.dustData[i];
      d.y += dt * d.speed * this.particleSpeedFactor;
      if (d.y > 13) d.y = -13;
      const swayX = d.x + Math.sin(elapsed * 0.3 + d.phase) * 0.28;
      _dummy.position.set(swayX, d.y, d.z);
      _dummy.rotation.set(elapsed * 0.2, d.phase, 0);
      _dummy.scale.setScalar(d.scale);
      _dummy.updateMatrix();
      this.dustMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.dustMesh.instanceMatrix.needsUpdate = true;

    // 5. CameraDirector subtle pointer parallax + scroll choreography & smooth lookAt damping
    const parallaxStrength = this.isTransitioning || this.reducedMotion ? 0 : 0.45;
    _vec3A.set(
      this.cameraBasePos.x + this.pointerX * parallaxStrength + this.scrollOffsetX,
      this.cameraBasePos.y + this.pointerY * (parallaxStrength * 0.65) + this.scrollOffsetY,
      this.cameraBasePos.z + this.scrollOffsetZ,
    );
    this.camera.position.lerp(_vec3A, 1 - Math.exp(-4.2 * rawDelta));

    // Gently nudge lookTarget toward hovered portal for cinematic focus
    _vec3B.copy(this.cameraLookTarget);
    if (this.hoveredPortalId && !this.isTransitioning) {
      const hovered = this.portals.find((p) => p.id === this.hoveredPortalId);
      if (hovered) {
        _vec3B.lerp(hovered.group.position, 0.22);
      }
    }
    this.currentLookAt.lerp(_vec3B, 1 - Math.exp(-4.2 * rawDelta));
    this.camera.lookAt(this.currentLookAt);

    // 6. Render via GPU EffectComposer or direct renderer on Software WebGL
    if (this.composer && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    gsap.killTweensOf(this.cameraBasePos);
    gsap.killTweensOf(this.cameraLookTarget);
    gsap.killTweensOf(this.camera);

    window.removeEventListener('resize', this.handleResize);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    window.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('click', this.handleClick);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestored,
    );

    this.clearPortals();
    this.worldRig.dispose();
    this.nebulaMat.dispose();
    this.dustMesh.geometry.dispose();
    this.dustMat.dispose();
    this.textureCache.forEach((tex) => tex.dispose());
    this.textureCache.clear();
    if (this.scene.environment) {
      this.scene.environment.dispose();
    }
    if (this.composer) {
      this.composer.dispose();
    }
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
