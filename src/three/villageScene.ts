import * as THREE from 'three';
import type { QualityLevel } from '../types';
import type { ProceduralTexturePack } from './textures';
import { createAuroraCurtains } from './auroraShader';

export interface SceneModule {
  group: THREE.Group;
  update: (time: number, dt: number) => void;
  setQuality: (quality: QualityLevel) => void;
  dispose: () => void;
}

const _dummyObj = new THREE.Object3D();
const _tmpColor = new THREE.Color();

export function groundY(x: number, z: number): number {
  const dist = Math.hypot(x, z);
  const valley = Math.min(4.2, Math.pow(Math.max(0, dist - 7.5), 1.38) * 0.14);
  const ripples = Math.sin(x * 0.22) * 0.26 + Math.cos(z * 0.2) * 0.22;
  return valley + ripples - 0.5;
}

export function createVillageScene(
  textures: ProceduralTexturePack,
  initialQuality: QualityLevel
): SceneModule {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Rolling snow terrain extending cleanly to horizon fog
  const terrainGeo = track(new THREE.PlaneGeometry(110, 110, 64, 64));
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i += 1) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    posAttr.setY(i, groundY(x, z));
  }
  terrainGeo.computeVertexNormals();

  const terrainMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.snowAlbedo,
      roughnessMap: textures.snowRoughness,
      color: 0xcfe0f2,
      roughness: 0.88,
      metalness: 0.04,
    })
  );
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = true;
  group.add(terrain);

  // Winding snowy stone-tinted path leading toward the village square
  const pathPoints = [
    new THREE.Vector3(0.4, 0, 11.5),
    new THREE.Vector3(-0.9, 0, 6.5),
    new THREE.Vector3(0.5, 0, 1.5),
    new THREE.Vector3(-0.6, 0, -4.5),
    new THREE.Vector3(0.2, 0, -10),
  ].map((p) => {
    p.y = groundY(p.x, p.z) + 0.04;
    return p;
  });
  const pathCurve = new THREE.CatmullRomCurve3(pathPoints);
  const pathGeo = track(new THREE.TubeGeometry(pathCurve, 40, 0.72, 6, false));
  pathGeo.scale(1, 0.08, 1);
  const pathMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xa6b9ce,
      roughness: 0.94,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const pathMesh = new THREE.Mesh(pathGeo, pathMat);
  pathMesh.position.y = 0.03;
  group.add(pathMesh);

  // Shared materials for composite Alpine cottages
  const wallMat = track(
    new THREE.MeshStandardMaterial({ color: 0x3b2c25, roughness: 0.86, metalness: 0.05 })
  );
  const wallLightMat = track(
    new THREE.MeshStandardMaterial({ color: 0x56463b, roughness: 0.84, metalness: 0.04 })
  );
  const trimMat = track(
    new THREE.MeshStandardMaterial({ color: 0x261a14, roughness: 0.78, metalness: 0.1 })
  );
  const roofSnowMat = track(
    new THREE.MeshStandardMaterial({ color: 0xdce8f4, roughness: 0.82, metalness: 0.02 })
  );
  const chimneyMat = track(
    new THREE.MeshStandardMaterial({ color: 0x4b515c, roughness: 0.92, metalness: 0.05 })
  );
  const winMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.windowWarm,
      emissive: 0xf2b557,
      emissiveMap: textures.windowWarm,
      emissiveIntensity: 1.55,
      roughness: 0.25,
    })
  );
  const lanternBulbMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff0c2,
      emissive: 0xf5c060,
      emissiveIntensity: 2.2,
      roughness: 0.18,
    })
  );
  const lampPostMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1b2029, roughness: 0.42, metalness: 0.8 })
  );

  // Shared cottage geometries
  const bodyGeo = track(new THREE.BoxGeometry(2.2, 1.45, 1.8));
  const roofPrismGeo = track(new THREE.ConeGeometry(1.88, 1.35, 4));
  roofPrismGeo.rotateY(Math.PI / 4);
  const roofCapGeo = track(new THREE.BoxGeometry(2.55, 0.2, 2.15));
  const chimneyGeo = track(new THREE.BoxGeometry(0.36, 1.05, 0.36));
  const doorGeo = track(new THREE.BoxGeometry(0.46, 0.78, 0.08));
  const winGeo = track(new THREE.PlaneGeometry(0.44, 0.46));

  const smokePuffs: { mesh: THREE.Mesh; base: THREE.Vector3; phase: number }[] = [];
  const smokeGeo = track(new THREE.SphereGeometry(0.18, 8, 8));
  const smokeMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xd0dce8,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    })
  );

  const buildCottage = (
    x: number,
    z: number,
    rotY: number,
    scale: number,
    lighterWall: boolean
  ) => {
    const cottage = new THREE.Group();
    const y = groundY(x, z);
    cottage.position.set(x, y, z);
    cottage.rotation.y = rotY;
    cottage.scale.setScalar(scale);

    // Main timber house body sitting flush into terrain
    const body = new THREE.Mesh(bodyGeo, lighterWall ? wallLightMat : wallMat);
    body.position.y = 0.68;
    body.castShadow = true;
    body.receiveShadow = true;
    cottage.add(body);

    // Foundation stone skirt
    const foundation = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.28, 0.28, 1.88)),
      chimneyMat
    );
    foundation.position.y = 0.08;
    cottage.add(foundation);

    // Snow-covered pitched Alpine roof
    const roof = new THREE.Mesh(roofPrismGeo, roofSnowMat);
    roof.position.y = 1.98;
    roof.scale.set(1.06, 1.0, 0.92);
    roof.castShadow = true;
    cottage.add(roof);

    // Dark timber eave trim beneath snow roof
    const eave = new THREE.Mesh(roofCapGeo, trimMat);
    eave.position.y = 1.38;
    cottage.add(eave);

    // Stone chimney + tiny snow rim
    const chimney = new THREE.Mesh(chimneyGeo, chimneyMat);
    chimney.position.set(0.62, 2.02, -0.35);
    cottage.add(chimney);

    // Wooden front door
    const door = new THREE.Mesh(doorGeo, trimMat);
    door.position.set(0, 0.39, 0.91);
    cottage.add(door);

    // Warm glowing windows on front and sides
    const wPositions: [number, number, number, number][] = [
      [-0.64, 0.72, 0.91, 0],
      [0.64, 0.72, 0.91, 0],
      [1.11, 0.72, 0, Math.PI / 2],
      [-1.11, 0.72, 0, -Math.PI / 2],
    ];
    for (const [wx, wy, wz, wr] of wPositions) {
      const wMesh = new THREE.Mesh(winGeo, winMat);
      wMesh.position.set(wx, wy, wz);
      wMesh.rotation.y = wr;
      cottage.add(wMesh);
    }

    // Soft warm glow pool on snow in front of doorway
    const glowSprite = new THREE.Sprite(
      track(
        new THREE.SpriteMaterial({
          map: textures.glow,
          color: 0xffc76e,
          transparent: true,
          opacity: 0.42,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );
    glowSprite.position.set(0, 0.68, 1.4);
    glowSprite.scale.set(2.4, 1.8, 1);
    cottage.add(glowSprite);

    group.add(cottage);

    // Soft rising chimney smoke puff
    const puff = new THREE.Mesh(smokeGeo, smokeMat);
    const puffBase = new THREE.Vector3(
      x + Math.cos(rotY) * 0.62 * scale,
      y + 2.55 * scale,
      z - Math.sin(rotY) * 0.62 * scale
    );
    puff.position.copy(puffBase);
    group.add(puff);
    smokePuffs.push({ mesh: puff, base: puffBase, phase: Math.random() * 6.28 });
  };

  // Curated village composition framing a central winter plaza
  buildCottage(-4.8, -5.8, 0.55, 1.05, false);
  buildCottage(4.6, -6.2, -0.58, 1.0, true);
  buildCottage(-7.8, -1.6, 0.92, 0.92, true);
  buildCottage(7.4, -0.8, -0.95, 1.08, false);
  buildCottage(-1.4, -10.8, 0.14, 0.95, true);
  buildCottage(2.6, -11.4, -0.22, 0.88, false);

  // Plaza center left open for the Hero Interactive 3D Christmas Tree

  // Warm streetlamps lining the snowy path
  const lampPostGeo = track(new THREE.CylinderGeometry(0.045, 0.065, 1.75, 8));
  const lampCapGeo = track(new THREE.ConeGeometry(0.2, 0.18, 6));
  const lampBulbGeo = track(new THREE.SphereGeometry(0.11, 10, 10));
  const lampCoords: [number, number][] = [
    [-1.65, 5.2],
    [1.65, 2.2],
    [-1.85, -1.6],
    [2.05, -4.6],
  ];
  const lampLights: THREE.PointLight[] = [];
  for (const [lx, lz] of lampCoords) {
    const lamp = new THREE.Group();
    lamp.position.set(lx, groundY(lx, lz), lz);

    const post = new THREE.Mesh(lampPostGeo, lampPostMat);
    post.position.y = 0.85;
    lamp.add(post);

    const bulb = new THREE.Mesh(lampBulbGeo, lanternBulbMat);
    bulb.position.y = 1.78;
    lamp.add(bulb);

    const cap = new THREE.Mesh(lampCapGeo, lampPostMat);
    cap.position.y = 1.94;
    lamp.add(cap);

    const halo = new THREE.Sprite(
      track(
        new THREE.SpriteMaterial({
          map: textures.glow,
          color: 0xffd27a,
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );
    halo.position.y = 1.78;
    halo.scale.set(1.55, 1.55, 1);
    lamp.add(halo);

    group.add(lamp);
  }

  // Two soft warm village lights to paint golden glow across snowbanks
  const warmVillageLightA = new THREE.PointLight(0xffb95c, 6.5, 18, 1.6);
  warmVillageLightA.position.set(-1.6, 2.2, 2.6);
  group.add(warmVillageLightA);
  lampLights.push(warmVillageLightA);

  const warmVillageLightB = new THREE.PointLight(0xffcf78, 8, 22, 1.5);
  warmVillageLightB.position.set(1.8, 3.0, -4.8);
  group.add(warmVillageLightB);
  lampLights.push(warmVillageLightB);

  // Instanced pine forest framing the valley horizon naturally
  const pineGreenMat = track(
    new THREE.MeshStandardMaterial({ color: 0x16382f, roughness: 0.88, metalness: 0.04 })
  );
  const treeCount = 86;
  const trunkGeo = track(new THREE.CylinderGeometry(0.14, 0.22, 1.1, 6));
  const pineGeo = track(new THREE.ConeGeometry(1.15, 3.2, 7));
  const snowTipGeo = track(new THREE.ConeGeometry(0.76, 1.45, 7));

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trimMat, treeCount);
  const pineInst = new THREE.InstancedMesh(pineGeo, pineGreenMat, treeCount);
  const tipInst = new THREE.InstancedMesh(snowTipGeo, roofSnowMat, treeCount);

  let placed = 0;
  for (let i = 0; i < 420 && placed < treeCount; i += 1) {
    const angle = (i / treeCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
    const radius = 10.5 + Math.random() * 23;
    const tx = Math.cos(angle) * radius;
    const tz = Math.sin(angle) * radius - 5;
    // Keep foreground overlook and hero camera loop clearings unobstructed
    if (tz > 7 && Math.abs(tx) < 6.0) continue;
    if (Math.hypot(tx, tz + 3.5) < 5.8) continue;
    if (Math.hypot(tx - 9.5, tz + 10.5) < 5.4) continue;
    if (Math.hypot(tx + 9.2, tz + 10.5) < 5.4) continue;
    if (Math.hypot(tx - 14.0, tz + 4.8) < 4.8) continue;
    if (Math.hypot(tx + 13.8, tz + 4.8) < 4.8) continue;
    if (Math.hypot(tx, tz + 18.8) < 5.4) continue;
    const s = 0.78 + Math.random() * 0.72;
    const ty = groundY(tx, tz);

    _dummyObj.position.set(tx, ty + 0.42 * s, tz);
    _dummyObj.rotation.set(0, Math.random() * Math.PI * 2, 0);
    _dummyObj.scale.set(s, s, s);
    _dummyObj.updateMatrix();
    trunkInst.setMatrixAt(placed, _dummyObj.matrix);

    _dummyObj.position.set(tx, ty + 2.05 * s, tz);
    _dummyObj.updateMatrix();
    pineInst.setMatrixAt(placed, _dummyObj.matrix);

    _dummyObj.position.set(tx, ty + 2.98 * s, tz);
    _dummyObj.updateMatrix();
    tipInst.setMatrixAt(placed, _dummyObj.matrix);

    const shade = 0.8 + Math.random() * 0.32;
    _tmpColor.setRGB(0.08 * shade, 0.22 * shade, 0.19 * shade);
    pineInst.setColorAt(placed, _tmpColor);
    placed += 1;
  }
  trunkInst.count = placed;
  pineInst.count = placed;
  tipInst.count = placed;
  trunkInst.computeBoundingSphere();
  pineInst.computeBoundingSphere();
  tipInst.computeBoundingSphere();
  group.add(trunkInst, pineInst, tipInst);

  // Large luminous moon with atmospheric halo
  const moonGroup = new THREE.Group();
  moonGroup.position.set(14, 15.5, -36);
  const moonMesh = new THREE.Mesh(
    track(new THREE.SphereGeometry(3.9, 32, 32)),
    track(
      new THREE.MeshBasicMaterial({
        map: textures.moonAlbedo,
        color: 0xfff8e2,
        fog: false,
      })
    )
  );
  moonGroup.add(moonMesh);

  const moonHalo = new THREE.Sprite(
    track(
      new THREE.SpriteMaterial({
        map: textures.glow,
        color: 0xdce7ff,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    )
  );
  moonHalo.scale.set(18, 18, 1);
  moonGroup.add(moonHalo);
  group.add(moonGroup);

  // Northern Lights shader curtains
  const aurora = createAuroraCurtains();
  group.add(aurora.group);

  // Crisp starry night dome points
  const starCount = 420;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i += 1) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.44;
    const r = 56;
    starPositions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPositions[i * 3 + 1] = Math.cos(phi) * r * 0.68 + 6;
    starPositions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r - 12;
  }
  const starGeo = track(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = track(
    new THREE.PointsMaterial({
      color: 0xfff8e9,
      size: 0.42,
      map: textures.snowflake,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      fog: false,
    })
  );
  group.add(new THREE.Points(starGeo, starMat));

  // Multi-layer 3D falling snow
  const maxFlakes = 900;
  const snowPositions = new Float32Array(maxFlakes * 3);
  const snowSpeeds = new Float32Array(maxFlakes);
  for (let i = 0; i < maxFlakes; i += 1) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 42;
    snowPositions[i * 3 + 1] = Math.random() * 20;
    snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 34 - 2;
    snowSpeeds[i] = 0.75 + Math.random() * 1.45;
  }
  const snowGeo = track(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowMat = track(
    new THREE.PointsMaterial({
      map: textures.snowflake,
      color: 0xf4f8ff,
      size: 0.24,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    })
  );
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  group.add(snowPoints);

  const applyQuality = (q: QualityLevel) => {
    const drawCount = q === 'high' ? 900 : q === 'medium' ? 520 : 240;
    snowGeo.setDrawRange(0, drawCount);
    aurora.group.visible = q !== 'low';
  };
  applyQuality(initialQuality);

  return {
    group,
    update: (time: number, dt: number) => {
      aurora.update(time);

      // Gentle smoke drift
      for (const s of smokePuffs) {
        const cycle = (time * 0.22 + s.phase) % 1;
        s.mesh.position.set(
          s.base.x + Math.sin(time * 0.7 + s.phase) * 0.35 + cycle * 0.6,
          s.base.y + cycle * 2.2,
          s.base.z
        );
        s.mesh.scale.setScalar(0.75 + cycle * 1.8);
      }

      // Subtle warm lantern breathing
      lampLights[0].intensity = 6.2 + Math.sin(time * 2.4) * 0.55;
      lampLights[1].intensity = 7.8 + Math.cos(time * 1.9) * 0.65;

      // Falling snow motion
      const count = snowGeo.drawRange.count;
      const arr = snowGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < count; i += 1) {
        const i3 = i * 3;
        arr[i3 + 1] -= snowSpeeds[i] * dt * 1.15;
        arr[i3] += Math.sin(time * 0.65 + i * 0.37) * dt * 0.28;
        if (arr[i3 + 1] < -1.5) {
          arr[i3 + 1] = 19.5;
          arr[i3] = (Math.random() - 0.5) * 42;
        }
      }
      snowGeo.attributes.position.needsUpdate = true;
    },
    setQuality: applyQuality,
    dispose: () => {
      aurora.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
