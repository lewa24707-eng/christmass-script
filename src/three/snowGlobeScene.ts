import * as THREE from 'three';
import type { QualityLevel } from '../types';
import type { ProceduralTexturePack } from './textures';
import type { SceneModule } from './villageScene';

export interface SnowGlobeHandle extends SceneModule {
  globePivot: THREE.Group;
  starHitTarget: THREE.Object3D;
  triggerShake: () => void;
  rotateBy: (deltaYaw: number, deltaPitch: number) => void;
}

const FRESNEL_VERT = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FRESNEL_FRAG = `
  uniform vec3 uRimColor;
  uniform float uPower;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vec3 viewDir = normalize(vViewPos);
    float rim = pow(1.0 - max(0.0, dot(viewDir, normalize(vNormal))), uPower);
    float spec = pow(max(0.0, dot(reflect(-normalize(vec3(0.5, 0.85, 0.6)), normalize(vNormal)), viewDir)), 36.0);
    vec3 col = uRimColor * rim * 0.85 + vec3(1.0, 0.98, 0.92) * spec * 0.95;
    float alpha = clamp(rim * 0.42 + spec * 0.72 + 0.04, 0.0, 0.9);
    gl_FragColor = vec4(col, alpha);
  }
`;

export function createSnowGlobeScene(
  textures: ProceduralTexturePack,
  initialQuality: QualityLevel
): SnowGlobeHandle {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Contact shadow grounding beneath pedestal
  const contact = new THREE.Mesh(
    track(new THREE.PlaneGeometry(5.8, 5.8)),
    track(
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
      })
    )
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = -2.18;
  group.add(contact);

  const globePivot = new THREE.Group();
  group.add(globePivot);

  // Turned heirloom wood & brushed gold pedestal using LatheGeometry
  const baseProfile = [
    new THREE.Vector2(0.01, -2.15),
    new THREE.Vector2(1.92, -2.15),
    new THREE.Vector2(1.95, -1.96),
    new THREE.Vector2(1.74, -1.8),
    new THREE.Vector2(1.66, -1.32),
    new THREE.Vector2(1.76, -1.16),
    new THREE.Vector2(1.52, -0.96),
    new THREE.Vector2(1.48, -0.82),
    new THREE.Vector2(0.01, -0.82),
  ];
  const baseGeo = track(new THREE.LatheGeometry(baseProfile, 48));
  const woodMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x261712,
      roughness: 0.42,
      metalness: 0.14,
    })
  );
  const baseMesh = new THREE.Mesh(baseGeo, woodMat);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  globePivot.add(baseMesh);

  // Brushed gold collar trim rings
  const goldMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xe8c77b,
      roughness: 0.18,
      metalness: 0.94,
      roughnessMap: textures.brushedGoldRoughness,
      clearcoat: 0.7,
    })
  );
  const ringTop = new THREE.Mesh(
    track(new THREE.TorusGeometry(1.53, 0.055, 16, 48)),
    goldMat
  );
  ringTop.rotation.x = Math.PI / 2;
  ringTop.position.y = -0.94;
  globePivot.add(ringTop);

  const ringBottom = new THREE.Mesh(
    track(new THREE.TorusGeometry(1.88, 0.045, 16, 48)),
    goldMat
  );
  ringBottom.rotation.x = Math.PI / 2;
  ringBottom.position.y = -2.0;
  globePivot.add(ringBottom);

  // Frosted stone display plinth grounding the heirloom globe in the clearing
  const plinthMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.snowAlbedo,
      color: 0xb8cade,
      roughness: 0.88,
      metalness: 0.06,
    })
  );
  const plinth = new THREE.Mesh(
    track(new THREE.CylinderGeometry(2.15, 2.55, 0.58, 32)),
    plinthMat
  );
  plinth.position.y = -2.44;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Interior snow mound inside the glass sphere (center y=0.65, radius=1.95)
  const sphereCenterY = 0.65;
  const globeRadius = 1.98;
  const moundGeo = track(
    new THREE.SphereGeometry(1.86, 36, 20, 0, Math.PI * 2, Math.PI * 0.54, Math.PI * 0.46)
  );
  const moundMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.snowAlbedo,
      color: 0xebf3fc,
      roughness: 0.85,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );
  const mound = new THREE.Mesh(moundGeo, moundMat);
  mound.position.y = sphereCenterY;
  globePivot.add(mound);

  const capFloor = new THREE.Mesh(
    track(new THREE.CircleGeometry(1.82, 36)),
    track(
      new THREE.MeshStandardMaterial({
        map: textures.snowAlbedo,
        color: 0xe6f0fa,
        roughness: 0.85,
      })
    )
  );
  capFloor.rotation.x = -Math.PI / 2;
  capFloor.position.y = sphereCenterY - 0.22;
  globePivot.add(capFloor);

  // Miniature Christmas village inside the snow globe
  const miniGroup = new THREE.Group();
  miniGroup.position.y = sphereCenterY - 0.22;
  globePivot.add(miniGroup);

  const miniWallMat = track(
    new THREE.MeshStandardMaterial({ color: 0x4b382d, roughness: 0.8 })
  );
  const miniRoofMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf0f6fc, roughness: 0.82 })
  );
  const miniWinMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.windowWarm,
      emissive: 0xf8c367,
      emissiveIntensity: 1.9,
      roughness: 0.25,
    })
  );

  const miniHouses: [number, number, number, number, number][] = [
    [-0.62, -0.35, 0.45, 0.55, 0.45],
    [0.64, -0.25, -0.4, 0.48, 0.42],
    [0.0, -0.78, 0.05, 0.56, 0.68],
  ];
  for (const [hx, hz, rot, sx, sy] of miniHouses) {
    const h = new THREE.Group();
    h.position.set(hx, 0, hz);
    h.rotation.y = rot;

    const body = new THREE.Mesh(
      track(new THREE.BoxGeometry(sx, sy, sx * 0.85)),
      miniWallMat
    );
    body.position.y = sy / 2;
    h.add(body);

    const roof = new THREE.Mesh(
      track(new THREE.ConeGeometry(sx * 0.82, sy * 0.72, 4)),
      miniRoofMat
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = sy + sy * 0.34;
    h.add(roof);

    const win = new THREE.Mesh(
      track(new THREE.PlaneGeometry(sx * 0.36, sy * 0.36)),
      miniWinMat
    );
    win.position.set(0, sy * 0.5, sx * 0.435);
    h.add(win);

    miniGroup.add(h);
  }

  // Miniature frosted pines
  const miniPineMat = track(
    new THREE.MeshStandardMaterial({ color: 0x153b31, roughness: 0.85 })
  );
  const pineCoords: [number, number, number][] = [
    [-1.08, 0.25, 0.65],
    [1.06, 0.3, 0.7],
    [-0.3, 0.78, 0.52],
    [0.42, 0.72, 0.56],
    [-0.95, -0.68, 0.6],
    [0.95, -0.7, 0.58],
  ];
  for (const [px, pz, ps] of pineCoords) {
    const p = new THREE.Group();
    p.position.set(px, 0, pz);
    const c1 = new THREE.Mesh(track(new THREE.ConeGeometry(0.28 * ps, 0.72 * ps, 7)), miniPineMat);
    c1.position.y = 0.36 * ps;
    const c2 = new THREE.Mesh(track(new THREE.ConeGeometry(0.2 * ps, 0.5 * ps, 7)), miniRoofMat);
    c2.position.y = 0.62 * ps;
    p.add(c1, c2);
    miniGroup.add(p);
  }

  // Special interactive glowing golden star floating inside the globe (tap to continue!)
  const starHolder = new THREE.Group();
  starHolder.position.set(0, sphereCenterY + 0.92, 0.22);

  const coreStar = new THREE.Mesh(
    track(new THREE.OctahedronGeometry(0.22, 0)),
    track(
      new THREE.MeshPhysicalMaterial({
        color: 0xffe49c,
        emissive: 0xe8b954,
        emissiveIntensity: 1.45,
        metalness: 0.9,
        roughness: 0.12,
      })
    )
  );
  starHolder.add(coreStar);

  const starHalo = new THREE.Sprite(
    track(
      new THREE.SpriteMaterial({
        map: textures.glow,
        color: 0xffe6a6,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
  );
  starHalo.scale.set(1.25, 1.25, 1);
  starHolder.add(starHalo);

  const starHitTarget = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.65, 10, 10)),
    track(new THREE.MeshBasicMaterial({ visible: false }))
  );
  starHitTarget.userData = { isGlobeStar: true };
  starHitTarget.layers.set(1);
  starHolder.add(starHitTarget);

  globePivot.add(starHolder);

  // Swirling snow particles physically bounded inside the glass sphere
  const maxInnerSnow = 520;
  const innerPos = new Float32Array(maxInnerSnow * 3);
  const innerVel: { vx: number; vy: number; vz: number }[] = [];
  for (let i = 0; i < maxInnerSnow; i += 1) {
    const r = Math.cbrt(Math.random()) * 1.72;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    innerPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    innerPos[i * 3 + 1] = sphereCenterY + Math.max(-0.18, r * Math.cos(phi));
    innerPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    innerVel.push({
      vx: (Math.random() - 0.5) * 0.25,
      vy: -(0.18 + Math.random() * 0.26),
      vz: (Math.random() - 0.5) * 0.25,
    });
  }
  const innerSnowGeo = track(new THREE.BufferGeometry());
  innerSnowGeo.setAttribute('position', new THREE.BufferAttribute(innerPos, 3));
  const innerSnowMat = track(
    new THREE.PointsMaterial({
      map: textures.snowflake,
      color: 0xfffdf5,
      size: 0.085,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    })
  );
  const innerSnow = new THREE.Points(innerSnowGeo, innerSnowMat);
  innerSnow.renderOrder = 2;
  globePivot.add(innerSnow);

  // Realistic glass dome shell using custom Fresnel rim + crisp specular highlight
  const domeGeo = track(new THREE.SphereGeometry(globeRadius, 48, 36));
  const domeMat = track(
    new THREE.ShaderMaterial({
      uniforms: {
        uRimColor: { value: new THREE.Color(0xdcf0ff) },
        uPower: { value: 2.6 },
      },
      vertexShader: FRESNEL_VERT,
      fragmentShader: FRESNEL_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
    })
  );
  const domeMesh = new THREE.Mesh(domeGeo, domeMat);
  domeMesh.position.y = sphereCenterY;
  domeMesh.renderOrder = 4;
  globePivot.add(domeMesh);

  // Warm interior point light painting miniature cottages
  const innerLight = new THREE.PointLight(0xffcb72, 4.5, 8, 1.5);
  innerLight.position.set(0, sphereCenterY + 0.5, 0.35);
  globePivot.add(innerLight);

  let stormEnergy = 0;
  let targetYaw = 0;
  let currentYaw = 0;
  let targetPitch = 0;
  let currentPitch = 0;
  let shakeOffset = 0;

  const applyQuality = (q: QualityLevel) => {
    innerSnowGeo.setDrawRange(0, q === 'high' ? 520 : q === 'medium' ? 320 : 160);
  };
  applyQuality(initialQuality);

  return {
    group,
    globePivot,
    starHitTarget,
    triggerShake: () => {
      stormEnergy = 1.0;
      shakeOffset = 0.25;
      for (const v of innerVel) {
        v.vx = (Math.random() - 0.5) * 2.4;
        v.vy = 0.7 + Math.random() * 1.9;
        v.vz = (Math.random() - 0.5) * 2.4;
      }
    },
    rotateBy: (deltaYaw: number, deltaPitch: number) => {
      targetYaw += deltaYaw;
      targetPitch = THREE.MathUtils.clamp(targetPitch + deltaPitch, -0.35, 0.42);
    },
    update: (time: number, dt: number) => {
      currentYaw = THREE.MathUtils.damp(currentYaw, targetYaw, 6, dt);
      currentPitch = THREE.MathUtils.damp(currentPitch, targetPitch, 6, dt);
      shakeOffset = THREE.MathUtils.damp(shakeOffset, 0, 5.5, dt);
      stormEnergy = Math.max(0, stormEnergy - dt * 0.26);

      globePivot.rotation.y = currentYaw + time * 0.08;
      globePivot.rotation.x = currentPitch;
      globePivot.position.x = Math.sin(time * 36) * shakeOffset;
      globePivot.position.y = Math.sin(time * 1.6) * 0.04;

      coreStar.rotation.y = time * 0.9;
      coreStar.rotation.x = Math.sin(time * 1.2) * 0.25;
      starHalo.scale.setScalar(1.2 + Math.sin(time * 2.8) * 0.12 + stormEnergy * 0.4);

      const count = innerSnowGeo.drawRange.count;
      const arr = innerSnowGeo.attributes.position.array as Float32Array;
      const swirl = stormEnergy * 2.8;
      const maxR = 1.78;
      const minY = sphereCenterY - 0.2;

      for (let i = 0; i < count; i += 1) {
        const i3 = i * 3;
        const v = innerVel[i];
        let x = arr[i3];
        let y = arr[i3 + 1];
        let z = arr[i3 + 2];

        // Gentle vortex swirl when shaken
        if (swirl > 0.05) {
          v.vx += (-z * swirl - v.vx * 0.9) * dt;
          v.vz += (x * swirl - v.vz * 0.9) * dt;
        }
        v.vy = THREE.MathUtils.damp(v.vy, -(0.22 + stormEnergy * 0.1), 0.7, dt);

        x += v.vx * dt;
        y += v.vy * dt;
        z += v.vz * dt;

        // Keep particles inside spherical glass boundary
        const dy = y - sphereCenterY;
        const dist = Math.hypot(x, dy, z);
        if (dist > maxR) {
          const scale = maxR / dist;
          x *= scale;
          y = sphereCenterY + dy * scale;
          z *= scale;
          v.vx *= -0.5;
          v.vz *= -0.5;
        }

        if (y < minY) {
          if (stormEnergy > 0.2) {
            y = minY + 0.05;
            v.vy = 0.8 + Math.random() * 1.2;
          } else {
            y = sphereCenterY + 1.55;
            x = (Math.random() - 0.5) * 1.7;
            z = (Math.random() - 0.5) * 1.7;
          }
        }

        arr[i3] = x;
        arr[i3 + 1] = y;
        arr[i3 + 2] = z;
      }
      innerSnowGeo.attributes.position.needsUpdate = true;
    },
    setQuality: applyQuality,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
