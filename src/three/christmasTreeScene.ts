import * as THREE from 'three';
import type { QualityLevel } from '../types';
import { ORNAMENT_WISHES } from '../types';
import type { ProceduralTexturePack } from './textures';
import type { SceneModule } from './villageScene';

export interface ChristmasTreeHandle extends SceneModule {
  treePivot: THREE.Group;
  ornamentHitTargets: THREE.Object3D[];
  triggerPulse: (ornamentId?: number) => void;
  setRotationOffset: (deltaYaw: number) => void;
}

export function createChristmasTreeScene(
  textures: ProceduralTexturePack,
  initialQuality: QualityLevel
): ChristmasTreeHandle {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const contactPlane = new THREE.Mesh(
    track(new THREE.PlaneGeometry(6.8, 6.8)),
    track(
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      })
    )
  );
  contactPlane.rotation.x = -Math.PI / 2;
  contactPlane.position.y = 0.02;
  group.add(contactPlane);

  // Main rotatable tree assembly
  const treePivot = new THREE.Group();
  group.add(treePivot);

  // Bark trunk + velvet tree skirt base
  const trunkMat = track(
    new THREE.MeshStandardMaterial({ color: 0x3b261a, roughness: 0.92, metalness: 0.02 })
  );
  const trunk = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.24, 0.36, 1.4, 12)),
    trunkMat
  );
  trunk.position.y = 0.65;
  trunk.castShadow = true;
  treePivot.add(trunk);

  const skirtMat = track(
    new THREE.MeshPhysicalMaterial({
      map: textures.velvetRed,
      color: 0x7b1423,
      roughness: 0.88,
      sheen: 0.9,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(0xc93a4d),
    })
  );
  const skirt = new THREE.Mesh(
    track(new THREE.CylinderGeometry(1.45, 2.05, 0.14, 28)),
    skirtMat
  );
  skirt.position.y = 0.07;
  treePivot.add(skirt);

  // Sculpted scalloped evergreen tiers with frosted tips
  const pineMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x103228,
      roughness: 0.86,
      metalness: 0.04,
    })
  );
  const snowFrostMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xdce8f4,
      roughness: 0.8,
      metalness: 0.02,
    })
  );

  const tiers = [
    { y: 1.45, r: 2.35, h: 1.75 },
    { y: 2.25, r: 2.05, h: 1.65 },
    { y: 3.0, r: 1.72, h: 1.55 },
    { y: 3.7, r: 1.42, h: 1.45 },
    { y: 4.35, r: 1.12, h: 1.32 },
    { y: 4.92, r: 0.85, h: 1.18 },
    { y: 5.42, r: 0.58, h: 1.02 },
  ];

  tiers.forEach((tier, idx) => {
    const geom = track(new THREE.ConeGeometry(tier.r, tier.h, 14, 2));
    // Subtly sculpt branch droop & organic scallop around rim
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      if (vy < 0) {
        const ang = Math.atan2(vz, vx);
        const ripple = 1 + Math.sin(ang * 7 + idx * 1.3) * 0.09;
        pos.setX(i, vx * ripple);
        pos.setZ(i, vz * ripple);
        pos.setY(i, vy + Math.sin(ang * 7 + idx) * 0.08);
      }
    }
    geom.computeVertexNormals();
    const mesh = new THREE.Mesh(geom, pineMat);
    mesh.position.y = tier.y;
    mesh.rotation.y = idx * 0.42;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    treePivot.add(mesh);

    // Subtle frosted snow highlight edge cone
    const frost = new THREE.Mesh(
      track(new THREE.ConeGeometry(tier.r * 0.62, tier.h * 0.36, 12)),
      snowFrostMat
    );
    frost.position.y = tier.y + tier.h * 0.28;
    frost.rotation.y = idx * 0.42;
    treePivot.add(frost);
  });

  // Glowing 3D Champagne-Gold Bethlehem Star topper
  const goldMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xe8c77b,
      roughness: 0.18,
      metalness: 0.94,
      roughnessMap: textures.brushedGoldRoughness,
      emissive: 0xe8b95c,
      emissiveIntensity: 0.72,
      clearcoat: 0.6,
    })
  );
  const starGroup = new THREE.Group();
  starGroup.position.y = 6.22;

  const starShape = new THREE.Shape();
  const points = 8;
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? 0.56 : 0.2;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) starShape.moveTo(px, py);
    else starShape.lineTo(px, py);
  }
  starShape.closePath();

  const starGeo = track(
    new THREE.ExtrudeGeometry(starShape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.03,
      bevelSegments: 2,
    })
  );
  starGeo.center();
  const starMesh = new THREE.Mesh(starGeo, goldMat);
  starGroup.add(starMesh);

  const starHalo = new THREE.Sprite(
    track(
      new THREE.SpriteMaterial({
        map: textures.glow,
        color: 0xffe49c,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
  );
  starHalo.scale.set(2.8, 2.8, 1);
  starGroup.add(starHalo);
  treePivot.add(starGroup);

  // Spiral golden fairy lights wrapped gracefully around the tree
  const lightCount = 135;
  const bulbGeo = track(new THREE.SphereGeometry(0.058, 8, 8));
  const bulbMat = track(
    new THREE.MeshBasicMaterial({ color: 0xffe8a8 })
  );
  const fairyLights = new THREE.InstancedMesh(bulbGeo, bulbMat, lightCount);
  const dummy = new THREE.Object3D();
  const bulbColors = [0xffe7a3, 0xffd175, 0xfff6dc];
  const colorObj = new THREE.Color();

  for (let i = 0; i < lightCount; i += 1) {
    const t = i / (lightCount - 1);
    const angle = t * Math.PI * 15;
    const y = 0.92 + t * 4.7;
    const r = (2.32 * (1 - t * 0.8) + 0.06);
    dummy.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    const s = 0.72 + Math.random() * 0.55;
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    fairyLights.setMatrixAt(i, dummy.matrix);
    colorObj.setHex(bulbColors[i % bulbColors.length]);
    fairyLights.setColorAt(i, colorObj);
  }
  fairyLights.computeBoundingSphere();
  treePivot.add(fairyLights);

  // Warm spiral ribbon garland
  const garlandPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 90; i += 1) {
    const t = i / 90;
    const angle = t * Math.PI * 9.5 + 0.6;
    const y = 1.15 + t * 4.25;
    const r = 2.28 * (1 - t * 0.82) + 0.09;
    garlandPts.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
  }
  const garlandCurve = new THREE.CatmullRomCurve3(garlandPts);
  const garlandMesh = new THREE.Mesh(
    track(new THREE.TubeGeometry(garlandCurve, 96, 0.026, 6, false)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0xe8c77b,
        metalness: 0.92,
        roughness: 0.24,
        emissive: 0x6b4f18,
        emissiveIntensity: 0.25,
      })
    )
  );
  treePivot.add(garlandMesh);

  // 12 Interactive Metallic Gold & Red Velvet Ornaments with swing pivots
  const baubleGeo = track(new THREE.SphereGeometry(0.19, 20, 20));
  const capGeo = track(new THREE.CylinderGeometry(0.052, 0.068, 0.08, 10));
  const hitProxyGeo = track(new THREE.SphereGeometry(0.36, 10, 10));
  const hitProxyMat = track(
    new THREE.MeshBasicMaterial({ visible: false })
  );

  const goldBaubleMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xecc978,
      metalness: 0.95,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      emissive: 0x604110,
      emissiveIntensity: 0.18,
    })
  );
  const crimsonVelvetMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x9b1829,
      metalness: 0.15,
      roughness: 0.65,
      sheen: 1.0,
      sheenRoughness: 0.45,
      sheenColor: new THREE.Color(0xe64d5f),
      emissive: 0x3b070d,
      emissiveIntensity: 0.22,
    })
  );

  const ornamentPivots: {
    pivot: THREE.Group;
    phase: number;
    swingAmp: number;
    ring: THREE.Mesh;
    id: number;
  }[] = [];
  const ornamentHitTargets: THREE.Object3D[] = [];

  ORNAMENT_WISHES.forEach((wish, i) => {
    const level = Math.floor(i / 3); // 0..3 bottom to top
    const slot = i % 3;
    const baseAngle = slot * ((Math.PI * 2) / 3) + level * 0.72 + 0.2;
    const y = 1.65 + level * 1.02;
    const r = 2.08 - level * 0.39;

    const pivot = new THREE.Group();
    pivot.position.set(Math.cos(baseAngle) * r, y, Math.sin(baseAngle) * r);

    const mesh = new THREE.Mesh(
      baubleGeo,
      wish.accent === 'gold' ? goldBaubleMat : crimsonVelvetMat
    );
    mesh.position.y = -0.18;
    mesh.castShadow = true;
    pivot.add(mesh);

    const cap = new THREE.Mesh(capGeo, goldMat);
    cap.position.y = 0.0;
    pivot.add(cap);

    // Subtle pulsing gold selection ring shown on interaction
    const ring = new THREE.Mesh(
      track(new THREE.RingGeometry(0.24, 0.29, 24)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0xffe49c,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
      )
    );
    ring.position.y = -0.18;
    pivot.add(ring);

    // Generous invisible touch proxy for effortless tapping on smartphones
    const hitProxy = new THREE.Mesh(hitProxyGeo, hitProxyMat);
    hitProxy.position.y = -0.18;
    hitProxy.userData = { ornamentId: wish.id };
    hitProxy.layers.set(1);
    pivot.add(hitProxy);

    treePivot.add(pivot);
    ornamentPivots.push({
      pivot,
      phase: i * 0.9,
      swingAmp: 0.04,
      ring,
      id: wish.id,
    });
    ornamentHitTargets.push(hitProxy);
  });

  // Grounded miniature velvet presents nestled flush at the base
  const miniGiftSpecs = [
    { x: -1.35, z: 1.05, s: 0.56, rot: 0.4, red: true },
    { x: 1.25, z: 0.95, s: 0.48, rot: -0.5, red: false },
    { x: 0.15, z: 1.55, s: 0.4, rot: 0.22, red: true },
    { x: -1.1, z: -1.25, s: 0.52, rot: 1.1, red: false },
  ];
  const miniBoxGeo = track(new THREE.BoxGeometry(1, 0.8, 1));
  const miniRibbonGeo = track(new THREE.BoxGeometry(1.03, 0.82, 0.16));
  const greenBoxMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x102a25,
      roughness: 0.72,
      sheen: 0.85,
      sheenColor: new THREE.Color(0x286659),
    })
  );

  for (const mg of miniGiftSpecs) {
    const gift = new THREE.Group();
    gift.position.set(mg.x, 0.4 * mg.s + 0.08, mg.z);
    gift.rotation.y = mg.rot;
    gift.scale.setScalar(mg.s);
    const box = new THREE.Mesh(miniBoxGeo, mg.red ? skirtMat : greenBoxMat);
    const r1 = new THREE.Mesh(miniRibbonGeo, goldMat);
    const r2 = new THREE.Mesh(miniRibbonGeo, goldMat);
    r2.rotation.y = Math.PI / 2;
    gift.add(box, r1, r2);
    treePivot.add(gift);
  }

  // Dedicated warm golden tree fill light for magic pulse
  const pulseLight = new THREE.PointLight(0xffd27a, 4.5, 16, 1.4);
  pulseLight.position.set(0, 3.6, 2.2);
  group.add(pulseLight);

  let pulseEnergy = 0;
  let activeRingId = -1;
  let userYawTarget = 0;
  let userYawCurrent = 0;

  // Ambient falling snow inside tree scene
  const flakeCount = 460;
  const snowPos = new Float32Array(flakeCount * 3);
  for (let i = 0; i < flakeCount; i += 1) {
    snowPos[i * 3] = (Math.random() - 0.5) * 18;
    snowPos[i * 3 + 1] = Math.random() * 12;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 18;
  }
  const snowGeo = track(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = track(
    new THREE.PointsMaterial({
      map: textures.snowflake,
      color: 0xf4f8ff,
      size: 0.16,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  group.add(new THREE.Points(snowGeo, snowMat));

  const applyQuality = (q: QualityLevel) => {
    snowGeo.setDrawRange(0, q === 'high' ? 460 : q === 'medium' ? 280 : 120);
  };
  applyQuality(initialQuality);

  return {
    group,
    treePivot,
    ornamentHitTargets,
    triggerPulse: (ornamentId?: number) => {
      pulseEnergy = 1.0;
      if (typeof ornamentId === 'number') {
        activeRingId = ornamentId;
        const found = ornamentPivots.find((o) => o.id === ornamentId);
        if (found) found.swingAmp = 0.28;
      }
    },
    setRotationOffset: (deltaYaw: number) => {
      userYawTarget += deltaYaw;
    },
    update: (time: number, dt: number) => {
      // Silky slow auto rotation + user drag yaw
      userYawCurrent = THREE.MathUtils.damp(userYawCurrent, userYawTarget, 6, dt);
      treePivot.rotation.y = time * 0.11 + userYawCurrent;

      starMesh.rotation.y = time * 0.35;
      starHalo.scale.setScalar(2.65 + Math.sin(time * 2.2) * 0.18 + pulseEnergy * 1.1);

      pulseEnergy = Math.max(0, pulseEnergy - dt * 1.1);
      pulseLight.intensity = 4.2 + Math.sin(time * 2) * 0.5 + pulseEnergy * 10;

      // Gentle ornament swinging & active selection ring glow
      for (const o of ornamentPivots) {
        o.swingAmp = THREE.MathUtils.damp(o.swingAmp, 0.04, 2.2, dt);
        o.pivot.rotation.z = Math.sin(time * 1.7 + o.phase) * o.swingAmp;
        o.pivot.rotation.x = Math.cos(time * 1.3 + o.phase) * o.swingAmp * 0.6;

        const ringMat = o.ring.material as THREE.MeshBasicMaterial;
        const targetOpacity = o.id === activeRingId ? 0.85 : 0;
        ringMat.opacity = THREE.MathUtils.damp(ringMat.opacity, targetOpacity, 5, dt);
        o.ring.lookAt(
          o.pivot.position.x * 2,
          o.pivot.position.y,
          o.pivot.position.z * 2
        );
      }

      const arr = snowGeo.attributes.position.array as Float32Array;
      const count = snowGeo.drawRange.count;
      for (let i = 0; i < count; i += 1) {
        const i3 = i * 3;
        arr[i3 + 1] -= dt * (0.55 + (i % 5) * 0.12);
        if (arr[i3 + 1] < 0) arr[i3 + 1] = 12;
      }
      snowGeo.attributes.position.needsUpdate = true;
    },
    setQuality: applyQuality,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
