import * as THREE from 'three';

const NOISE_GLSL = /* glsl */ `
float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float val = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    val += amp * valueNoise(p);
    p = rot * p * 2.04 + vec2(1.7, 9.2);
    amp *= 0.5;
  }
  return val;
}
`;

export function createNebulaSkyMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uColorDeep: { value: new THREE.Color('#04060B') },
      uColorPrimary: { value: new THREE.Color('#13244A') },
      uColorAccent: { value: new THREE.Color('#3B1D5A') },
      uColorHighlight: { value: new THREE.Color('#E2B76E') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColorDeep;
      uniform vec3 uColorPrimary;
      uniform vec3 uColorAccent;
      uniform vec3 uColorHighlight;
      varying vec3 vWorldDir;
      ${NOISE_GLSL}

      void main() {
        vec3 dir = normalize(vWorldDir);
        vec2 uv = vec2(atan(dir.z, dir.x) * 0.48, dir.y * 1.45);
        float drift = uTime * 0.018;

        float n1 = fbm(uv * 2.2 + vec2(drift, -drift * 0.5));
        float n2 = fbm(uv * 4.1 - vec2(drift * 0.7, drift * 0.4) + n1 * 1.15);
        float galaxyBand = exp(-pow(dir.y * 2.8 + sin(dir.x * 2.2) * 0.35, 2.0));

        vec3 col = uColorDeep;
        col = mix(col, uColorPrimary, smoothstep(0.32, 0.78, n1) * (0.55 + galaxyBand * 0.45));
        col = mix(col, uColorAccent, smoothstep(0.45, 0.88, n2) * 0.55 * galaxyBand);

        float coreGlow = smoothstep(0.68, 0.96, n1 * n2 * 1.65) * galaxyBand;
        col += uColorHighlight * coreGlow * 0.28;

        // Subtle distant pinpoint stars embedded in sky dome
        vec2 starGrid = floor(uv * 110.0);
        float starRand = hash21(starGrid);
        vec2 starCell = fract(uv * 110.0) - 0.5;
        float starDist = length(starCell);
        float starSpark = smoothstep(0.14, 0.01, starDist) * step(0.986, starRand);
        float twinkle = 0.65 + 0.35 * sin(uTime * 1.6 + starRand * 40.0);
        col += vec3(0.82, 0.89, 1.0) * starSpark * twinkle * 0.85;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

export function createPortalEnergyRingMaterial(
  colorA: string,
  colorB: string,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uHover: { value: 0 },
      uOpen: { value: 1 },
      uColorA: { value: new THREE.Color(colorA) },
      uColorB: { value: new THREE.Color(colorB) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uHover;
      uniform float uOpen;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      ${NOISE_GLSL}

      void main() {
        vec2 centered = (vUv - 0.5) * 2.0;
        float r = length(centered);
        float angle = atan(centered.y, centered.x);

        // Swirling radial energy filaments around circumference
        float swirlA = fbm(vec2(angle * 3.0 + uTime * 0.9, r * 6.5 - uTime * 1.4));
        float swirlB = fbm(vec2(angle * 6.0 - uTime * 1.35, r * 10.0 + uTime * 0.8));

        float ringRadius = mix(0.18, 0.78, uOpen);
        float ringDist = abs(r - ringRadius);
        float coreRing = exp(-ringDist * (17.0 - uHover * 4.5));
        float outerHalo = exp(-ringDist * 5.8) * (0.45 + 0.55 * swirlA);

        float sparkArcs = smoothstep(0.54, 0.85, swirlB) * exp(-ringDist * 11.0);
        float alpha = (coreRing * 0.92 + outerHalo * 0.52 + sparkArcs * 0.85) * smoothstep(0.02, 0.2, uOpen);
        alpha *= smoothstep(1.0, 0.82, r);

        vec3 color = mix(uColorA, uColorB, clamp(swirlA * 0.8 + sparkArcs * 0.4, 0.0, 1.0));
        color += vec3(1.0, 0.96, 0.9) * coreRing * (0.35 + uHover * 0.45);
        color *= (1.05 + uHover * 0.65);

        gl_FragColor = vec4(color, clamp(alpha, 0.0, 1.0));
      }
    `,
  });
}

export function createPortraitPortalMaterial(
  texture: THREE.Texture | null,
  rimColor: string,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: {
      uMap: { value: texture },
      uHasMap: { value: texture ? 1.0 : 0.0 },
      uTime: { value: 0 },
      uHover: { value: 0 },
      uOpen: { value: 1 },
      uRimColor: { value: new THREE.Color(rimColor) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uHasMap;
      uniform float uTime;
      uniform float uHover;
      uniform float uOpen;
      uniform vec3 uRimColor;
      varying vec2 vUv;
      ${NOISE_GLSL}

      void main() {
        vec2 centered = (vUv - 0.5) * 2.0;
        float dist = length(centered);
        float maxRadius = mix(0.01, 0.98, uOpen);
        if (dist > maxRadius) discard;

        // Subtle dimensional ripple near the perimeter only, keeping face crystal-clear
        float edgeZone = smoothstep(0.62, 0.98, dist);
        float ripple = (valueNoise(vUv * 8.0 + vec2(uTime * 0.45, -uTime * 0.35)) - 0.5) * 0.032 * edgeZone;

        // Preserve 2:3 portrait aspect ratio framed on head & upper bust inside circular aperture
        vec2 sampleUv = vec2(vUv.x, vUv.y * 0.68 + 0.28) + vec2(ripple);
        sampleUv = clamp(sampleUv, 0.005, 0.995);

        vec3 portraitCol = uHasMap > 0.5
          ? texture2D(uMap, sampleUv).rgb
          : mix(vec3(0.05, 0.09, 0.18), uRimColor * 0.45, 1.0 - dist);

        // Cinematic contrast & subtle rim light reacting to portal energy
        portraitCol *= (0.94 + uHover * 0.22);
        float rimGlow = smoothstep(0.58, 0.98, dist);
        float vignette = smoothstep(1.0, 0.78, dist);

        vec3 finalCol = mix(portraitCol, portraitCol + uRimColor * 0.72, rimGlow * (0.45 + uHover * 0.35));
        float revealEdge = smoothstep(maxRadius, maxRadius - 0.14, dist);
        finalCol += uRimColor * (1.0 - revealEdge) * 1.1;

        float alpha = vignette * smoothstep(0.01, 0.15, uOpen);
        gl_FragColor = vec4(finalCol, alpha);
      }
    `,
  });
}

export function createPortalDistortionMembraneMaterial(
  tintHex: string,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uHover: { value: 0 },
      uOpen: { value: 1 },
      uColor: { value: new THREE.Color(tintHex) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uHover;
      uniform float uOpen;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      ${NOISE_GLSL}

      void main() {
        vec2 c = (vUv - 0.5) * 2.0;
        float dist = length(c);
        if (dist > 0.98) discard;

        float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPos))), 2.2);
        float wave = fbm(c * 3.2 + vec2(uTime * 0.28, -uTime * 0.22));
        float ringMask = smoothstep(0.45, 0.96, dist);

        float alpha = (ringMask * 0.24 * wave + fresnel * 0.16) * (0.75 + uHover * 0.55) * uOpen;
        gl_FragColor = vec4(uColor * (1.1 + uHover * 0.4), clamp(alpha, 0.0, 0.45));
      }
    `,
  });
}

export function createVolumetricShaftMaterial(colorHex: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: 0.14 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        float verticalFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.12, vUv.y);
        float edgeSoft = pow(abs(dot(vNormal, vViewDir)), 1.6);
        float shimmer = 0.85 + 0.15 * sin(vUv.x * 12.0 + uTime * 0.45);
        float alpha = verticalFade * edgeSoft * uOpacity * shimmer;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
}

export function createPathwayRibbonMaterial(colorHex: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uSpeed: { value: 0.45 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uSpeed;
      varying vec2 vUv;

      void main() {
        float pulse = 0.45 + 0.55 * sin((vUv.x * 18.0) - uTime * uSpeed * 6.0);
        float core = exp(-pow((vUv.y - 0.5) * 3.4, 2.0));
        float ends = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
        float alpha = core * (0.28 + 0.65 * pulse) * ends;
        vec3 col = uColor * (0.9 + 0.6 * pulse);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}
