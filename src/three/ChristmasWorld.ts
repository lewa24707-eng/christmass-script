import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { QualityLevel, SceneId } from '../types';
import { createProceduralTextures } from './textures';
import { createVillageScene, groundY } from './villageScene';
import { createChristmasTreeScene } from './christmasTreeScene';
import { createSnowGlobeScene } from './snowGlobeScene';
import { createMagicalGiftScene } from './magicalGiftScene';
import { createFireworksScene } from './fireworksScene';

export interface ChristmasWorldCallbacks {
  onZoneChange: (zone: SceneId, progress: number) => void;
  onOrnamentTap: (ornamentId: number) => void;
  onGlobeStarTap: () => void;
  onGlobeShake: () => void;
  onGiftTap: () => void;
  onFireworkBloom: () => void;
  onContextLost: () => void;
  onContextRestored: () => void;
  onReady: () => void;
}

// Unified world coordinates for every interactive landmark in the valley
const TREE_POS = new THREE.Vector3(0, groundY(0, -3.5), -3.5);
const TREE_SCALE = 0.95;

const GLOBE_SCALE = 0.85;
const GLOBE_POS = new THREE.Vector3(
  9.5,
  groundY(9.5, -10.5) + 2.52 * GLOBE_SCALE,
  -10.5
);

const GIFT_SCALE = 0.88;
const GIFT_POS = new THREE.Vector3(
  -9.2,
  groundY(-9.2, -10.5) + 1.32 * GIFT_SCALE,
  -10.5
);

// Normalized progress positions along the closed infinite camera loop [0, 1)
export const ZONE_PROGRESS: Record<SceneId, number> = {
  village: 0.0,
  tree: 0.17,
  globe: 0.34,
  card: 0.51,
  gift: 0.68,
  finale: 0.86,
};

function wrap01(value: number): number {
  return ((value % 1) + 1) % 1;
}

function circularDelta(from: number, to: number): number {
  let diff = wrap01(to) - wrap01(from);
  if (diff > 0.5) diff -= 1;
  if (diff < -0.5) diff += 1;
  return diff;
}

function resolveZone(t: number): SceneId {
  const u = wrap01(t);
  if (u < 0.095 || u >= 0.94) return 'village';
  if (u < 0.255) return 'tree';
  if (u < 0.43) return 'globe';
  if (u < 0.595) return 'card';
  if (u < 0.77) return 'gift';
  return 'finale';
}

export class ChristmasWorld {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private callbacks: ChristmasWorldCallbacks;
  private isSoftwareGl: boolean;
  private reducedMotion = false;

  private textures;
  private village;
  private tree;
  private globe;
  private gift;
  private fireworks;
  private envRT: THREE.WebGLRenderTarget;

  // Closed infinite camera & gaze splines circling smoothly around the valley
  private camCurve: THREE.CatmullRomCurve3;
  private lookCurve: THREE.CatmullRomCurve3;
  private scrollTarget = 0;
  private scrollCurrent = 0;
  private autoCruise = false;
  private activeZone: SceneId = 'village';

  private tmpCam = new THREE.Vector3();
  private tmpLook = new THREE.Vector3();
  private tmpBg = new THREE.Color();
  private nightColor = new THREE.Color(0x06101c);
  private skyColor = new THREE.Color(0x050d19);

  private raycaster = new THREE.Raycaster();
  private pointerNDC = new THREE.Vector2();
  private parallaxTarget = new THREE.Vector2(0, 0);
  private parallaxCurrent = new THREE.Vector2(0, 0);

  private isPointerDown = false;
  private dragMoved = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private lastMoveTime = 0;
  private recentShakeScore = 0;
  private rafId = 0;
  private timerId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private elapsed = 0;
  private lastProgressEmit = 0;

  private fog: THREE.FogExp2;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private clearingLights: THREE.PointLight[] = [];

  constructor(
    container: HTMLElement,
    initialQuality: QualityLevel,
    isSoftwareGl: boolean,
    reducedMotion: boolean,
    callbacks: ChristmasWorldCallbacks
  ) {
    this.container = container;
    this.isSoftwareGl = isSoftwareGl;
    this.reducedMotion = reducedMotion;
    this.callbacks = callbacks;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl && initialQuality !== 'low',
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.14;
    this.renderer.shadowMap.enabled = !isSoftwareGl && initialQuality === 'high';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.applyPixelRatio(initialQuality);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = this.nightColor.clone();
    this.fog = new THREE.FogExp2(0x06101c, 0.019);
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 160);

    // Build closed centripetal Catmull-Rom loop around the village (zero cottage clipping)
    this.camCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0.5, 5.2, 16.5), // 0.00 Village Overlook
        new THREE.Vector3(0.2, 3.5, 4.9), // 0.17 Hero Tree Plaza
        new THREE.Vector3(14.0, 4.1, -4.8), // 0.34 Snow Globe Clearing (East)
        new THREE.Vector3(0.0, 5.9, -18.8), // 0.51 Moonlit Ridge Overlook (North)
        new THREE.Vector3(-13.8, 4.1, -4.8), // 0.68 Red Velvet Gift Clearing (West)
        new THREE.Vector3(0.0, 6.6, 13.8), // 0.86 Grand Fireworks Sky Panorama
      ],
      true,
      'centripetal',
      0.5
    );

    this.lookCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0.0, 2.3, -4.0), // Village + Tree
        new THREE.Vector3(0.0, 2.9, -3.5), // Hero Tree center
        new THREE.Vector3(GLOBE_POS.x, GLOBE_POS.y + 0.15, GLOBE_POS.z), // Snow Globe
        new THREE.Vector3(0.0, 2.4, -4.0), // Back across village & glowing roofs
        new THREE.Vector3(GIFT_POS.x, GIFT_POS.y + 0.1, GIFT_POS.z), // Red Velvet Gift
        new THREE.Vector3(0.0, 6.8, -15.0), // Moon, Northern Lights & Fireworks
      ],
      true,
      'centripetal',
      0.5
    );

    this.camCurve.getPointAt(0, this.camera.position);
    this.lookCurve.getPointAt(0, this.tmpLook);
    this.camera.lookAt(this.tmpLook);

    // Zero-dependency procedural studio environment map for metallic gold & glass reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    // Balanced warm/cool three-point lighting rig
    this.hemiLight = new THREE.HemisphereLight(0x88a8d8, 0x16262e, 0.92);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffdf9e, 2.25);
    this.keyLight.position.set(10, 15, 11);
    this.keyLight.castShadow = !isSoftwareGl && initialQuality === 'high';
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 48;
    const d = 18;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x7ca7d9, 1.25);
    this.rimLight.position.set(-12, 8, -14);
    this.scene.add(this.rimLight);

    // Procedural PBR textures
    this.textures = createProceduralTextures(
      this.renderer.capabilities.getMaxAnisotropy()
    );

    // Instantiate all 5 3D modules — ALL live simultaneously in one unified winter world!
    this.village = createVillageScene(this.textures, initialQuality);

    this.tree = createChristmasTreeScene(this.textures, initialQuality);
    this.tree.group.position.copy(TREE_POS);
    this.tree.group.scale.setScalar(TREE_SCALE);

    this.globe = createSnowGlobeScene(this.textures, initialQuality);
    this.globe.group.position.copy(GLOBE_POS);
    this.globe.group.scale.setScalar(GLOBE_SCALE);

    this.gift = createMagicalGiftScene(this.textures, initialQuality);
    this.gift.group.position.copy(GIFT_POS);
    this.gift.group.scale.setScalar(GIFT_SCALE);

    this.fireworks = createFireworksScene(
      this.textures,
      initialQuality,
      () => this.callbacks.onFireworkBloom()
    );

    this.scene.add(
      this.village.group,
      this.tree.group,
      this.globe.group,
      this.gift.group,
      this.fireworks.group
    );

    // Warm golden clearing pools illuminating the Snow Globe & Red Velvet Gift in the snow
    const globePoolLight = new THREE.PointLight(0xffd27e, 9.5, 16, 1.5);
    globePoolLight.position.set(GLOBE_POS.x + 1.2, GLOBE_POS.y + 2.4, GLOBE_POS.z + 2.2);
    this.scene.add(globePoolLight);
    this.clearingLights.push(globePoolLight);

    const giftPoolLight = new THREE.PointLight(0xffc970, 9.5, 16, 1.5);
    giftPoolLight.position.set(GIFT_POS.x - 1.2, GIFT_POS.y + 2.5, GIFT_POS.z + 2.4);
    this.scene.add(giftPoolLight);
    this.clearingLights.push(giftPoolLight);

    // Raycaster checks interactive layer 1 only
    this.raycaster.layers.set(1);

    // Pre-compile shaders on hardware GPUs
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.callbacks.onReady();
    this.startLoop();
  }

  private applyPixelRatio(quality: QualityLevel): void {
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      return;
    }
    const maxDpr = quality === 'high' ? 2 : quality === 'medium' ? 1.5 : 1;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  }

  public scrollToZone(zone: SceneId, immediate = false): void {
    const dest = ZONE_PROGRESS[zone];
    if (immediate || this.reducedMotion) {
      this.scrollTarget = dest;
      this.scrollCurrent = dest;
      this.updateZoneIfNeeded(true);
      return;
    }
    const delta = circularDelta(this.scrollCurrent, dest);
    this.scrollTarget = this.scrollCurrent + delta;
  }

  public scrollToNext(): void {
    this.scrollTarget += 0.17;
  }

  public setAutoCruise(enabled: boolean): void {
    this.autoCruise = enabled;
  }

  public setQuality(quality: QualityLevel): void {
    this.applyPixelRatio(quality);
    const shadowsOn = !this.isSoftwareGl && quality === 'high';
    this.renderer.shadowMap.enabled = shadowsOn;
    this.keyLight.castShadow = shadowsOn;
    this.village.setQuality(quality);
    this.tree.setQuality(quality);
    this.globe.setQuality(quality);
    this.gift.setQuality(quality);
    this.fireworks.setQuality(quality);
  }

  public shakeGlobe(): void {
    this.globe.triggerShake();
    this.callbacks.onGlobeShake();
  }

  public triggerTreePulse(ornamentId?: number): void {
    this.tree.triggerPulse(ornamentId);
  }

  public openGift(onComplete: () => void): void {
    this.gift.playOpenSequence(onComplete, this.reducedMotion);
  }

  public resetGift(): void {
    this.gift.reset();
  }

  public launchFireworkSalvo(): void {
    this.fireworks.triggerSalvo();
  }

  private updateZoneIfNeeded(force = false): void {
    const norm = wrap01(this.scrollCurrent);
    const nextZone = resolveZone(norm);
    const changed = nextZone !== this.activeZone;
    if (changed || force) {
      this.activeZone = nextZone;
      this.fireworks.setActive(nextZone === 'finale');
      this.callbacks.onZoneChange(nextZone, norm);
    } else if (this.elapsed - this.lastProgressEmit > 0.18) {
      this.lastProgressEmit = this.elapsed;
      this.callbacks.onZoneChange(this.activeZone, norm);
    }
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('deviceorientation', this.handleDeviceOrientation, {
      passive: true,
    });
    window.addEventListener('wheel', this.handleWheel, { passive: true });
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('webglcontextlost', this.handleContextLost);
    dom.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleWheel = (e: WheelEvent): void => {
    // Allow smooth scrolling inside the open card overlay without moving the camera behind it
    const target = e.target as HTMLElement | null;
    if (target && target.closest('[data-scroll-lock="true"]')) return;
    const raw =
      Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    const step = THREE.MathUtils.clamp(raw * 0.00024, -0.045, 0.045);
    this.scrollTarget += step;
    this.autoCruise = false;
  };

  private handleDeviceOrientation = (e: DeviceOrientationEvent): void => {
    if (this.reducedMotion || this.isPointerDown) return;
    if (typeof e.gamma !== 'number' || typeof e.beta !== 'number') return;
    this.parallaxTarget.x = THREE.MathUtils.clamp(e.gamma / 28, -1, 1);
    this.parallaxTarget.y = THREE.MathUtils.clamp((e.beta - 42) / 28, -1, 1);
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLost();
  };

  private handleContextRestored = (): void => {
    this.callbacks.onContextRestored();
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.isPointerDown = true;
    this.dragMoved = false;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.lastMoveTime = performance.now();
    this.recentShakeScore = 0;
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    this.parallaxTarget.x = (e.clientX / w - 0.5) * 2;
    this.parallaxTarget.y = (e.clientY / h - 0.5) * 2;

    if (!this.isPointerDown) return;

    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    const now = performance.now();
    const dtMs = Math.max(8, now - this.lastMoveTime);

    if (Math.hypot(dx, dy) > 4) {
      this.dragMoved = true;
    }

    const horizDominant = Math.abs(dx) > Math.abs(dy) * 1.15;

    if (horizDominant && this.activeZone === 'globe') {
      this.globe.rotateBy(dx * 0.0085, dy * 0.004);
      const speed = Math.abs(dx) / dtMs;
      if (speed > 1.75) {
        this.recentShakeScore += 1;
        if (this.recentShakeScore >= 4) {
          this.shakeGlobe();
          this.recentShakeScore = 0;
        }
      }
    } else if (horizDominant && this.activeZone === 'tree') {
      this.tree.setRotationOffset(dx * 0.008);
    } else {
      // Smooth continuous travel along the endless winter loop by swiping/dragging
      this.scrollTarget -= dy * 0.00055;
      if (!horizDominant) {
        this.autoCruise = false;
      } else {
        this.scrollTarget -= dx * 0.00035;
      }
    }

    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.lastMoveTime = now;
  };

  private handlePointerUp = (e: PointerEvent): void => {
    const wasTap = this.isPointerDown && !this.dragMoved;
    this.isPointerDown = false;
    if (!wasTap) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    // Check all interactive landmarks seamlessly in the unified world
    const giftHits = this.raycaster.intersectObject(
      this.gift.giftHitTarget,
      false
    );
    if (giftHits.length > 0 && this.activeZone === 'gift') {
      this.callbacks.onGiftTap();
      return;
    }

    const starHits = this.raycaster.intersectObject(
      this.globe.starHitTarget,
      false
    );
    if (starHits.length > 0 && this.activeZone === 'globe') {
      this.callbacks.onGlobeStarTap();
      return;
    }

    const treeHits = this.raycaster.intersectObjects(
      this.tree.ornamentHitTargets,
      false
    );
    if (
      treeHits.length > 0 &&
      (this.activeZone === 'tree' || this.activeZone === 'village')
    ) {
      const id = treeHits[0].object.userData.ornamentId as number;
      this.tree.triggerPulse(id);
      this.callbacks.onOrnamentTap(id);
      return;
    }

    // In the fireworks sky panorama (or high village vista), tap anywhere to burst fireworks
    if (this.activeZone === 'finale') {
      const x = this.pointerNDC.x * 13.5;
      const y = THREE.MathUtils.clamp(this.pointerNDC.y * 5.8 + 9.2, 5.2, 14.5);
      const z = -14.0 - Math.random() * 10.0;
      this.fireworks.spawnAt(x, y, z);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.timerId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          this.timerId = window.setTimeout(cb, 80);
        }
      };
      this.timerId = window.setTimeout(poll, 6);
    } else {
      this.timerId = window.setTimeout(cb, 80);
    }
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;

      const now = performance.now();
      const dt = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;
      this.elapsed += this.reducedMotion ? dt * 0.25 : dt;

      if (this.autoCruise && !this.reducedMotion) {
        this.scrollTarget += dt * 0.012;
      }

      // Silky exponential damping along the endless circular track
      this.scrollCurrent = THREE.MathUtils.damp(
        this.scrollCurrent,
        this.scrollTarget,
        3.4,
        dt
      );
      const normT = wrap01(this.scrollCurrent);
      this.updateZoneIfNeeded(false);

      this.parallaxCurrent.x = THREE.MathUtils.damp(
        this.parallaxCurrent.x,
        this.reducedMotion ? 0 : this.parallaxTarget.x,
        3.2,
        dt
      );
      this.parallaxCurrent.y = THREE.MathUtils.damp(
        this.parallaxCurrent.y,
        this.reducedMotion ? 0 : this.parallaxTarget.y,
        3.2,
        dt
      );

      this.camCurve.getPointAt(normT, this.tmpCam);
      this.lookCurve.getPointAt(normT, this.tmpLook);

      const sway = this.reducedMotion ? 0 : 0.34;
      this.camera.position.set(
        this.tmpCam.x +
          this.parallaxCurrent.x * 0.65 +
          Math.sin(this.elapsed * 0.22) * sway,
        this.tmpCam.y -
          this.parallaxCurrent.y * 0.32 +
          Math.cos(this.elapsed * 0.18) * sway * 0.28,
        this.tmpCam.z
      );
      this.camera.lookAt(this.tmpLook);

      // Gentle atmospheric shift as camera glides up to the Fireworks sky panorama
      const skyFactor = this.activeZone === 'finale' ? 1 : 0;
      const targetFog = this.activeZone === 'finale' ? 0.014 : 0.019;
      this.fog.density = THREE.MathUtils.damp(this.fog.density, targetFog, 2.2, dt);
      this.tmpBg.copy(this.nightColor).lerp(this.skyColor, skyFactor);
      (this.scene.background as THREE.Color).lerp(this.tmpBg, Math.min(1, dt * 2.5));
      this.fog.color.copy(this.scene.background as THREE.Color);

      // Subtle living glow on clearing lanterns
      this.clearingLights[0].intensity = 9.2 + Math.sin(this.elapsed * 1.8) * 0.8;
      this.clearingLights[1].intensity = 9.2 + Math.cos(this.elapsed * 2.1) * 0.8;

      // Update EVERY 3D landmark continuously in the living winter world
      this.village.update(this.elapsed, dt);
      this.tree.update(this.elapsed, dt);
      this.globe.update(this.elapsed, dt);
      this.gift.update(this.elapsed, dt);
      this.fireworks.update(this.elapsed, dt);

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.rafId = window.requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.timerId = window.setTimeout(tick, 16);
    } else {
      this.rafId = window.requestAnimationFrame(tick);
    }
  }

  public dispose(): void {
    this.disposed = true;
    window.cancelAnimationFrame(this.rafId);
    window.clearTimeout(this.timerId);

    const dom = this.renderer.domElement;
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('deviceorientation', this.handleDeviceOrientation);
    window.removeEventListener('wheel', this.handleWheel);
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    dom.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.village.dispose();
    this.tree.dispose();
    this.globe.dispose();
    this.gift.dispose();
    this.fireworks.dispose();
    this.textures.dispose();
    this.envRT.dispose();
    this.renderer.dispose();

    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
