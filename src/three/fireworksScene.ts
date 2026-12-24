import * as THREE from 'three';
import type { QualityLevel } from '../types';
import type { ProceduralTexturePack } from './textures';
import type { SceneModule } from './villageScene';

export interface FireworksHandle extends SceneModule {
  setActive: (active: boolean) => void;
  triggerSalvo: () => void;
  spawnAt: (x: number, y: number, z: number) => void;
}

interface BurstState {
  active: boolean;
  age: number;
  maxAge: number;
  points: THREE.Points;
  geo: THREE.BufferGeometry;
  mat: THREE.PointsMaterial;
  velocities: Float32Array;
}

export function createFireworksScene(
  textures: ProceduralTexturePack,
  initialQuality: QualityLevel,
  onBloomSound: () => void
): FireworksHandle {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Fireworks and confetti float directly above the unified live 3D snowy village

  // Pooled 3D Firework Burst Slots (zero GC in loop)
  const poolSize = 6;
  const sparksPerBurst = 140;
  const palettes = [0xffe7a3, 0xe8c77b, 0xfff8e9, 0xf2c56b];
  const bursts: BurstState[] = [];

  for (let b = 0; b < poolSize; b += 1) {
    const pos = new Float32Array(sparksPerBurst * 3);
    const vel = new Float32Array(sparksPerBurst * 3);
    const geo = track(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = track(
      new THREE.PointsMaterial({
        map: textures.glow,
        color: palettes[b % palettes.length],
        size: 0.42,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const pts = new THREE.Points(geo, mat);
    group.add(pts);
    bursts.push({
      active: false,
      age: 0,
      maxAge: 2.2,
      points: pts,
      geo,
      mat,
      velocities: vel,
    });
  }

  // Tumbling champagne-gold & warm ivory confetti ribbons
  const maxConfetti = 180;
  const confGeo = track(new THREE.PlaneGeometry(0.14, 0.06));
  const confMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xf6e2ae,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    })
  );
  const confettiInst = new THREE.InstancedMesh(confGeo, confMat, maxConfetti);
  confettiInst.frustumCulled = false;
  const confData: {
    x: number;
    y: number;
    z: number;
    vy: number;
    phase: number;
    spin: number;
  }[] = [];
  const tmpColor = new THREE.Color();
  const cHex = [0xe8c77b, 0xfff8e9, 0xf2d388, 0xd4a448];
  for (let i = 0; i < maxConfetti; i += 1) {
    confData.push({
      x: (Math.random() - 0.5) * 20,
      y: Math.random() * 14 - 3,
      z: (Math.random() - 0.5) * 14 - 3,
      vy: 0.65 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
      spin: 1.5 + Math.random() * 2.5,
    });
    tmpColor.setHex(cHex[i % cHex.length]);
    confettiInst.setColorAt(i, tmpColor);
  }
  group.add(confettiInst);

  const dummy = new THREE.Object3D();
  let isActive = false;
  let nextLaunch = 0;
  let currentQuality: QualityLevel = initialQuality;

  const spawnBurst = (cx: number, cy: number, cz: number, sound = true) => {
    const slot = bursts.find((b) => !b.active) || bursts[0];
    slot.active = true;
    slot.age = 0;
    slot.maxAge = 2.0 + Math.random() * 0.8;
    slot.mat.color.setHex(palettes[Math.floor(Math.random() * palettes.length)]);
    slot.mat.opacity = 1;

    const count =
      currentQuality === 'high' ? 140 : currentQuality === 'medium' ? 90 : 52;
    slot.geo.setDrawRange(0, count);

    const pos = slot.geo.attributes.position.array as Float32Array;
    for (let i = 0; i < count; i += 1) {
      const i3 = i * 3;
      pos[i3] = cx;
      pos[i3 + 1] = cy;
      pos[i3 + 2] = cz;

      const u = Math.random();
      const v = Math.random();
      const theta = u * 2 * Math.PI;
      const phi = Math.acos(2 * v - 1);
      const speed = 2.4 + Math.random() * 4.4;
      slot.velocities[i3] = Math.sin(phi) * Math.cos(theta) * speed;
      slot.velocities[i3 + 1] = Math.cos(phi) * speed;
      slot.velocities[i3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
    }
    slot.geo.attributes.position.needsUpdate = true;

    if (sound) onBloomSound();
  };

  const applyQuality = (q: QualityLevel) => {
    currentQuality = q;
    confettiInst.count = q === 'high' ? 180 : q === 'medium' ? 110 : 55;
  };
  applyQuality(initialQuality);

  return {
    group,
    setActive: (active: boolean) => {
      isActive = active;
      if (active) {
        nextLaunch = 0.25;
        spawnBurst(-6.5, 8.2, -16, false);
        spawnBurst(6.8, 9.2, -18, false);
      }
    },
    triggerSalvo: () => {
      spawnBurst(-7.5, 8.0 + Math.random() * 2.8, -16, true);
      spawnBurst(0.0, 9.8 + Math.random() * 2.2, -19, false);
      spawnBurst(7.5, 8.4 + Math.random() * 2.6, -16, false);
    },
    spawnAt: (x: number, y: number, z: number) => {
      spawnBurst(x, y, z, true);
    },
    update: (time: number, dt: number) => {
      if (isActive) {
        nextLaunch -= dt;
        if (nextLaunch <= 0) {
          spawnBurst(
            (Math.random() - 0.5) * 20,
            6.5 + Math.random() * 6.5,
            -14 - Math.random() * 12,
            true
          );
          nextLaunch = 0.95 + Math.random() * 0.9;
        }
      }

      for (const b of bursts) {
        if (!b.active) continue;
        b.age += dt;
        if (b.age >= b.maxAge) {
          b.active = false;
          b.mat.opacity = 0;
          continue;
        }
        const progress = b.age / b.maxAge;
        b.mat.opacity = Math.max(0, 1 - Math.pow(progress, 1.45));

        const count = b.geo.drawRange.count;
        const pos = b.geo.attributes.position.array as Float32Array;
        const drag = Math.pow(0.965, dt * 60);
        for (let i = 0; i < count; i += 1) {
          const i3 = i * 3;
          b.velocities[i3] *= drag;
          b.velocities[i3 + 1] = b.velocities[i3 + 1] * drag - 1.65 * dt;
          b.velocities[i3 + 2] *= drag;

          pos[i3] += b.velocities[i3] * dt;
          pos[i3 + 1] += b.velocities[i3 + 1] * dt;
          pos[i3 + 2] += b.velocities[i3 + 2] * dt;
        }
        b.geo.attributes.position.needsUpdate = true;
      }

      // Tumbling confetti drifting high across the village sky
      const cCount = confettiInst.count;
      for (let i = 0; i < cCount; i += 1) {
        const c = confData[i];
        c.y -= c.vy * dt;
        c.x += Math.sin(time * 0.9 + c.phase) * dt * 0.55;
        if (c.y < 0.5) {
          c.y = 15.5;
          c.x = (Math.random() - 0.5) * 28;
        }
        dummy.position.set(c.x, c.y, c.z - 6);
        dummy.rotation.set(time * c.spin, time * c.spin * 0.7, c.phase);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        confettiInst.setMatrixAt(i, dummy.matrix);
      }
      confettiInst.instanceMatrix.needsUpdate = true;
    },
    setQuality: applyQuality,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
