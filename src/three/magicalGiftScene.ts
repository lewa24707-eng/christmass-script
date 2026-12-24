import * as THREE from 'three';
import gsap from 'gsap';
import type { QualityLevel } from '../types';
import type { ProceduralTexturePack } from './textures';
import type { SceneModule } from './villageScene';

export interface MagicalGiftHandle extends SceneModule {
  giftHitTarget: THREE.Object3D;
  playOpenSequence: (onComplete: () => void, reducedMotion: boolean) => void;
  reset: () => void;
  isOpening: () => boolean;
}

export function createMagicalGiftScene(
  textures: ProceduralTexturePack,
  initialQuality: QualityLevel
): MagicalGiftHandle {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Floor contact shadow reflection pool
  const contactShadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(6.8, 6.8)),
    track(
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      })
    )
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = -1.35;
  group.add(contactShadow);

  // Subtle ambient golden floor glow halo
  const floorHalo = new THREE.Sprite(
    track(
      new THREE.SpriteMaterial({
        map: textures.glow,
        color: 0xe8c77b,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
  );
  floorHalo.position.set(0, -1.1, 0);
  floorHalo.scale.set(6.5, 2.2, 1);
  group.add(floorHalo);

  // Deep red velvet PBR material with sheen
  const velvetMat = track(
    new THREE.MeshPhysicalMaterial({
      map: textures.velvetRed,
      color: 0x8f1526,
      roughness: 0.84,
      metalness: 0.04,
      sheen: 1.0,
      sheenRoughness: 0.45,
      sheenColor: new THREE.Color(0xf05c70),
    })
  );

  // Brushed champagne gold metallic ribbon material
  const goldRibbonMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xecc978,
      roughnessMap: textures.brushedGoldRoughness,
      roughness: 0.2,
      metalness: 0.94,
      clearcoat: 0.85,
      clearcoatRoughness: 0.16,
      emissive: 0x6b4b12,
      emissiveIntensity: 0.16,
    })
  );

  const giftRoot = new THREE.Group();
  giftRoot.position.y = 0.05;
  group.add(giftRoot);

  // Hit proxy for effortless clicking/tapping
  const giftHitTarget = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.8, 3.0, 2.8)),
    track(new THREE.MeshBasicMaterial({ visible: false }))
  );
  giftHitTarget.userData = { isGiftBox: true };
  giftHitTarget.layers.set(1);
  giftRoot.add(giftHitTarget);

  // Main velvet box base + inner golden lining
  const baseBox = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.15, 1.75, 2.15)),
    velvetMat
  );
  baseBox.castShadow = true;
  baseBox.receiveShadow = true;
  giftRoot.add(baseBox);

  // Glowing golden inner core revealed when lid lifts
  const innerCoreMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfff6d8,
      transparent: true,
      opacity: 0.0,
    })
  );
  const innerCore = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.98, 1.98)),
    innerCoreMat
  );
  innerCore.rotation.x = -Math.PI / 2;
  innerCore.position.y = 0.89;
  giftRoot.add(innerCore);

  // Vertical gold ribbon wrap around base
  const ribbonBaseA = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.32, 1.78, 2.2)),
    goldRibbonMat
  );
  const ribbonBaseB = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.2, 1.78, 0.32)),
    goldRibbonMat
  );
  giftRoot.add(ribbonBaseA, ribbonBaseB);

  // Volumetric upward light cone emerging from the open box
  const beamMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffe4a0,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const lightBeam = new THREE.Mesh(
    track(new THREE.CylinderGeometry(2.6, 0.95, 5.2, 24, 1, true)),
    beamMat
  );
  lightBeam.position.y = 3.2;
  lightBeam.scale.set(0.3, 0.1, 0.3);
  giftRoot.add(lightBeam);

  // Inner box point light that bursts brightly on unwrap
  const innerLight = new THREE.PointLight(0xffe092, 0, 16, 1.3);
  innerLight.position.set(0, 1.15, 0);
  giftRoot.add(innerLight);

  // Lid pivot group (hinged cleanly near top back edge)
  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, 0.9, -1.05);
  giftRoot.add(lidGroup);

  const lidBody = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.36, 0.44, 2.36)),
    velvetMat
  );
  lidBody.position.set(0, 0.18, 1.05);
  lidBody.castShadow = true;
  lidGroup.add(lidBody);

  const ribbonLidA = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.33, 0.47, 2.4)),
    goldRibbonMat
  );
  ribbonLidA.position.set(0, 0.18, 1.05);
  const ribbonLidB = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.4, 0.47, 0.33)),
    goldRibbonMat
  );
  ribbonLidB.position.set(0, 0.18, 1.05);
  lidGroup.add(ribbonLidA, ribbonLidB);

  // Sculpted 3D Golden Bow (4 torus satin loops + knotted center + flowing tails)
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, 0.46, 1.05);
  lidGroup.add(bowGroup);

  const knot = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.22, 18, 18)),
    goldRibbonMat
  );
  knot.scale.set(1.1, 0.85, 1.0);
  knot.position.y = 0.08;
  bowGroup.add(knot);

  const loopGeo = track(new THREE.TorusGeometry(0.38, 0.095, 12, 28, Math.PI * 1.55));
  const bowLoops: THREE.Mesh[] = [];
  const loopConfigs = [
    { rotY: 0.45, rotZ: -0.45, x: 0.36, z: 0.12 },
    { rotY: Math.PI + 0.45, rotZ: 0.45, x: -0.36, z: -0.12 },
    { rotY: -0.5, rotZ: -0.42, x: 0.34, z: -0.18 },
    { rotY: Math.PI - 0.5, rotZ: 0.42, x: -0.34, z: 0.18 },
  ];
  for (const cfg of loopConfigs) {
    const loop = new THREE.Mesh(loopGeo, goldRibbonMat);
    loop.position.set(cfg.x, 0.24, cfg.z);
    loop.rotation.set(0.25, cfg.rotY, cfg.rotZ);
    bowGroup.add(loop);
    bowLoops.push(loop);
  }

  // Flowing curved ribbon tails
  const makeTail = (dir: number) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.05, 0),
      new THREE.Vector3(dir * 0.42, -0.02, 0.32),
      new THREE.Vector3(dir * 0.72, -0.08, 0.65),
    ]);
    const tail = new THREE.Mesh(
      track(new THREE.TubeGeometry(curve, 16, 0.06, 6, false)),
      goldRibbonMat
    );
    tail.scale.set(1, 0.35, 1);
    bowGroup.add(tail);
    return tail;
  };
  const tailLeft = makeTail(-1);
  const tailRight = makeTail(1);

  // Bursting golden 3D particle system
  const maxParticles = 420;
  const pPos = new Float32Array(maxParticles * 3);
  const pVel: THREE.Vector3[] = Array.from(
    { length: maxParticles },
    () => new THREE.Vector3()
  );
  for (let i = 0; i < maxParticles; i += 1) {
    pPos[i * 3] = 0;
    pPos[i * 3 + 1] = 0.6;
    pPos[i * 3 + 2] = 0;
  }
  const pGeo = track(new THREE.BufferGeometry());
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = track(
    new THREE.PointsMaterial({
      map: textures.glow,
      color: 0xffdf8e,
      size: 0.26,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const burstPoints = new THREE.Points(pGeo, pMat);
  giftRoot.add(burstPoints);

  let opening = false;
  let burstActive = false;
  let activeTimeline: gsap.core.Timeline | null = null;
  let idleYaw = 0;

  const triggerParticleBurst = () => {
    burstActive = true;
    const arr = pGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < maxParticles; i += 1) {
      arr[i * 3] = (Math.random() - 0.5) * 0.9;
      arr[i * 3 + 1] = 0.8 + Math.random() * 0.25;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 0.9;
      const angle = Math.random() * Math.PI * 2;
      const horiz = 0.8 + Math.random() * 3.8;
      pVel[i].set(
        Math.cos(angle) * horiz,
        2.2 + Math.random() * 5.2,
        Math.sin(angle) * horiz
      );
    }
    pGeo.attributes.position.needsUpdate = true;
    pMat.opacity = 1;
  };

  const reset = () => {
    if (activeTimeline) {
      activeTimeline.kill();
      activeTimeline = null;
    }
    opening = false;
    burstActive = false;
    pMat.opacity = 0;
    beamMat.opacity = 0;
    lightBeam.scale.set(0.3, 0.1, 0.3);
    innerCoreMat.opacity = 0;
    innerLight.intensity = 0;
    giftRoot.position.set(0, 0.05, 0);
    giftRoot.rotation.set(0, 0, 0);
    lidGroup.rotation.set(0, 0, 0);
    lidGroup.position.set(0, 0.9, -1.05);
    bowGroup.position.set(0, 0.46, 1.05);
    bowGroup.scale.setScalar(1);
    bowGroup.rotation.set(0, 0, 0);
    ribbonBaseA.position.set(0, 0, 0);
    ribbonBaseB.position.set(0, 0, 0);
    ribbonBaseA.scale.setScalar(1);
    ribbonBaseB.scale.setScalar(1);
    bowLoops.forEach((loop, idx) => {
      const cfg = loopConfigs[idx];
      loop.position.set(cfg.x, 0.24, cfg.z);
      loop.rotation.set(0.25, cfg.rotY, cfg.rotZ);
      loop.scale.setScalar(1);
    });
    tailLeft.position.set(0, 0, 0);
    tailRight.position.set(0, 0, 0);
  };

  const playOpenSequence = (onComplete: () => void, reducedMotion: boolean) => {
    if (opening) return;
    opening = true;

    if (reducedMotion) {
      innerCoreMat.opacity = 0.95;
      innerLight.intensity = 8;
      lidGroup.rotation.x = -1.6;
      window.setTimeout(onComplete, 420);
      return;
    }

    const tl = gsap.timeline({
      onComplete: () => {
        onComplete();
      },
    });
    activeTimeline = tl;

    // 1. Anticipation shake & ribbon loosen
    tl.to(giftRoot.rotation, {
      z: 0.07,
      duration: 0.09,
      yoyo: true,
      repeat: 5,
      ease: 'sine.inOut',
    });

    // 2. Bow unties & lifts smoothly
    tl.to(
      bowLoops.map((loop) => loop.position),
      {
        y: 0.58,
        duration: 0.45,
        stagger: 0.04,
        ease: 'power2.out',
      },
      '>-0.1'
    );
    tl.to(
      bowLoops.map((loop) => loop.scale),
      {
        x: 1.24,
        y: 1.24,
        z: 1.24,
        duration: 0.45,
        stagger: 0.04,
        ease: 'power2.out',
      },
      '<'
    );
    tl.to(
      tailLeft.position,
      { x: -0.45, y: 0.25, duration: 0.4, ease: 'power2.out' },
      '<'
    );
    tl.to(
      tailRight.position,
      { x: 0.45, y: 0.25, duration: 0.4, ease: 'power2.out' },
      '<'
    );

    // 3. Bow floats off gracefully and ribbons ease outward
    tl.to(bowGroup.position, { y: 2.35, duration: 0.55, ease: 'power3.out' }, '>-0.08');
    tl.to(bowGroup.scale, { x: 0.25, y: 0.25, z: 0.25, duration: 0.5 }, '<');
    tl.to(
      ribbonBaseA.scale,
      { z: 1.09, y: 0.92, duration: 0.4, ease: 'power2.out' },
      '<'
    );
    tl.to(
      ribbonBaseB.scale,
      { x: 1.09, y: 0.92, duration: 0.4, ease: 'power2.out' },
      '<'
    );

    // 4. Velvet lid hinges dramatically open & rises slightly
    tl.to(
      lidGroup.rotation,
      { x: -1.85, duration: 0.82, ease: 'power3.inOut' },
      '>-0.25'
    );
    tl.to(
      lidGroup.position,
      { y: 1.48, z: -1.55, duration: 0.82, ease: 'power3.out' },
      '<'
    );

    // 5. Volumetric golden light erupts + 400+ particles burst outward
    tl.to(innerCoreMat, { opacity: 1, duration: 0.35 }, '<+0.15');
    tl.to(innerLight, { intensity: 22, duration: 0.55, ease: 'power2.out' }, '<');
    tl.to(beamMat, { opacity: 0.62, duration: 0.45 }, '<');
    tl.to(
      lightBeam.scale,
      { x: 1.5, y: 1.35, z: 1.5, duration: 0.78, ease: 'power2.out' },
      '<'
    );
    tl.call(triggerParticleBurst, undefined, '<');

    // 6. Savor the glowing light and falling gold particles before revealing card
    tl.to({}, { duration: 1.45 });
  };

  const applyQuality = (q: QualityLevel) => {
    pGeo.setDrawRange(0, q === 'high' ? 420 : q === 'medium' ? 240 : 120);
  };
  applyQuality(initialQuality);

  return {
    group,
    giftHitTarget,
    playOpenSequence,
    reset,
    isOpening: () => opening,
    update: (time: number, dt: number) => {
      if (!opening) {
        idleYaw = time * 0.28;
        giftRoot.rotation.y = idleYaw;
        giftRoot.position.y = 0.08 + Math.sin(time * 1.8) * 0.12;
        floorHalo.material.opacity = 0.3 + Math.sin(time * 1.8) * 0.08;
      }

      if (burstActive) {
        const count = pGeo.drawRange.count;
        const arr = pGeo.attributes.position.array as Float32Array;
        for (let i = 0; i < count; i += 1) {
          const i3 = i * 3;
          pVel[i].y -= 2.4 * dt;
          pVel[i].multiplyScalar(Math.pow(0.985, dt * 60));
          arr[i3] += pVel[i].x * dt;
          arr[i3 + 1] += pVel[i].y * dt;
          arr[i3 + 2] += pVel[i].z * dt;
        }
        pGeo.attributes.position.needsUpdate = true;
        pMat.opacity = Math.max(0, pMat.opacity - dt * 0.36);
      }
    },
    setQuality: applyQuality,
    dispose: () => {
      if (activeTimeline) activeTimeline.kill();
      disposables.forEach((d) => d.dispose());
    },
  };
}
