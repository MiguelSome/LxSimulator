import * as THREE from 'three';

const BEAM_VERTEX = /* glsl */ `
  varying vec3 vNormalView;
  varying vec3 vViewPosition;
  varying float vAxial;

  void main() {
    vAxial = clamp(-position.y, 0.0, 1.0);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const BEAM_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform float uHaze;
  uniform float uFresnelPower;
  uniform float uSoftness;
  uniform float uFogDensity;
  uniform float uGain;

  varying vec3 vNormalView;
  varying vec3 vViewPosition;
  varying float vAxial;

  void main() {
    if (uIntensity <= 0.001) discard;

    // Fresnel suaviza el borde del cono evitando cortes duros
    float facing = abs(dot(normalize(vNormalView), normalize(vViewPosition)));
    float edge = pow(facing, uFresnelPower);
    float radial = mix(1.0, edge, uSoftness);

    // Atenuación por distancia (inverso del cuadrado suavizada) y desvanecimiento en extremos
    float atten = 1.0 / (1.0 + 2.6 * vAxial * vAxial);
    float caps = smoothstep(0.0, 0.035, vAxial) * (1.0 - smoothstep(0.82, 1.0, vAxial));
    float haze = 0.18 + uHaze * 1.35;

    float fogDist = length(vViewPosition);
    float fog = exp(-uFogDensity * uFogDensity * fogDist * fogDist * 0.15);

    float energy = uIntensity * uGain * radial * atten * caps * haze * fog * 0.62;
    gl_FragColor = vec4(uColor * energy, energy);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export interface BeamMaterialOptions {
  fresnelPower: number;
  softness: number;
  gain: number;
}

/** Material aditivo para el haz volumétrico (sin sombras nativas). */
export function createBeamMaterial(options: BeamMaterialOptions): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xffffff) },
      uIntensity: { value: 0 },
      uHaze: { value: 0.35 },
      uFresnelPower: { value: options.fresnelPower },
      uSoftness: { value: options.softness },
      uFogDensity: { value: 0.02 },
      uGain: { value: options.gain },
    },
    vertexShader: BEAM_VERTEX,
    fragmentShader: BEAM_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

const POOL_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const POOL_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec2 vUv;

  void main() {
    float r = length(vUv - 0.5) * 2.0;
    if (r > 1.0) discard;
    float falloff = pow(1.0 - smoothstep(0.0, 1.0, r), 1.8);
    float energy = uIntensity * falloff * 0.32;
    gl_FragColor = vec4(uColor * energy, energy);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Proyección ligera sobre el suelo, alternativa a decenas de SpotLight con sombras. */
export function createPoolMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xffffff) },
      uIntensity: { value: 0 },
    },
    vertexShader: POOL_VERTEX,
    fragmentShader: POOL_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/** Cono truncado unitario: lente en y=0 (radio 0.035), base en y=-1 (radio 1). */
export function createUnitBeamGeometry(): THREE.CylinderGeometry {
  const geometry = new THREE.CylinderGeometry(0.035, 1, 1, 24, 1, true);
  geometry.translate(0, -0.5, 0);
  return geometry;
}
