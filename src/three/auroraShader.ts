import * as THREE from 'three';

export interface AuroraHandle {
  group: THREE.Group;
  update: (time: number) => void;
  dispose: () => void;
}

const AURORA_VERTEX = `
  uniform float uTime;
  varying vec2 vUv;
  varying float vWave;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float w1 = sin(uv.x * 9.0 + uTime * 0.28) * 2.2;
    float w2 = cos(uv.x * 5.0 - uTime * 0.19) * 1.4;
    pos.z += w1 + w2;
    vWave = (sin(uv.x * 11.0 + uTime * 0.35) * 0.5 + 0.5);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const AURORA_FRAGMENT = `
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  varying vec2 vUv;
  varying float vWave;

  float hash(float n) {
    return fract(sin(n) * 43758.5453);
  }

  float noise(float x) {
    float i = floor(x);
    float f = fract(x);
    float u = f * f * (3.0 - 2.0 * f);
    return mix(hash(i), hash(i + 1.0), u);
  }

  void main() {
    float edgeFade = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
    float bottomFade = smoothstep(0.0, 0.22, vUv.y);
    float topFade = smoothstep(1.0, 0.32, vUv.y);

    float streaks = 0.55
      + 0.45 * noise(vUv.x * 26.0 + uTime * 0.18)
      * (0.65 + 0.35 * sin(vUv.x * 48.0 - uTime * 0.4));

    vec3 col = mix(uColorA, uColorB, smoothstep(0.1, 0.65, vUv.y));
    col = mix(col, uColorC, smoothstep(0.55, 0.95, vUv.y) * 0.55 + vWave * 0.16);

    float alpha = edgeFade * bottomFade * topFade * streaks * uOpacity;
    gl_FragColor = vec4(col, alpha);
  }
`;

export function createAuroraCurtains(): AuroraHandle {
  const group = new THREE.Group();
  const materials: THREE.ShaderMaterial[] = [];
  const geometries: THREE.BufferGeometry[] = [];

  const ribbons = [
    {
      width: 68,
      height: 15,
      pos: new THREE.Vector3(-4, 17, -34),
      rot: new THREE.Euler(0.12, 0.18, 0.04),
      opacity: 0.32,
      colorA: 0x26d6a0,
      colorB: 0x1d8a88,
      colorC: 0xe8c77b,
    },
    {
      width: 58,
      height: 12,
      pos: new THREE.Vector3(6, 20, -39),
      rot: new THREE.Euler(0.14, -0.14, -0.05),
      opacity: 0.24,
      colorA: 0x1ea896,
      colorB: 0x4b74b8,
      colorC: 0xf4dca0,
    },
  ];

  for (const r of ribbons) {
    const geom = new THREE.PlaneGeometry(r.width, r.height, 48, 8);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: r.opacity },
        uColorA: { value: new THREE.Color(r.colorA) },
        uColorB: { value: new THREE.Color(r.colorB) },
        uColorC: { value: new THREE.Color(r.colorC) },
      },
      vertexShader: AURORA_VERTEX,
      fragmentShader: AURORA_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.copy(r.pos);
    mesh.rotation.copy(r.rot);
    group.add(mesh);

    geometries.push(geom);
    materials.push(mat);
  }

  return {
    group,
    update: (time: number) => {
      for (let i = 0; i < materials.length; i += 1) {
        materials[i].uniforms.uTime.value = time + i * 2.7;
      }
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
