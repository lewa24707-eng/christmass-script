import * as THREE from 'three';

export interface ProceduralTexturePack {
  snowflake: THREE.CanvasTexture;
  glow: THREE.CanvasTexture;
  windowWarm: THREE.CanvasTexture;
  snowAlbedo: THREE.CanvasTexture;
  snowRoughness: THREE.CanvasTexture;
  velvetRed: THREE.CanvasTexture;
  brushedGoldRoughness: THREE.CanvasTexture;
  moonAlbedo: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(
  maxAnisotropy: number
): ProceduralTexturePack {
  const created: THREE.Texture[] = [];

  const register = (tex: THREE.CanvasTexture, isColor: boolean) => {
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
    tex.needsUpdate = true;
    created.push(tex);
    return tex;
  };

  // Soft radial snowflake sprite
  const sfCanvas = document.createElement('canvas');
  sfCanvas.width = 64;
  sfCanvas.height = 64;
  const sfCtx = sfCanvas.getContext('2d')!;
  const sfGrad = sfCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  sfGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  sfGrad.addColorStop(0.42, 'rgba(242, 248, 255, 0.85)');
  sfGrad.addColorStop(1, 'rgba(242, 248, 255, 0)');
  sfCtx.fillStyle = sfGrad;
  sfCtx.fillRect(0, 0, 64, 64);
  const snowflake = register(new THREE.CanvasTexture(sfCanvas), true);

  // Warm golden volumetric glow sprite
  const glCanvas = document.createElement('canvas');
  glCanvas.width = 128;
  glCanvas.height = 128;
  const glCtx = glCanvas.getContext('2d')!;
  const glGrad = glCtx.createRadialGradient(64, 64, 0, 64, 64, 62);
  glGrad.addColorStop(0, 'rgba(255, 248, 224, 1)');
  glGrad.addColorStop(0.22, 'rgba(246, 214, 138, 0.72)');
  glGrad.addColorStop(0.55, 'rgba(232, 185, 92, 0.22)');
  glGrad.addColorStop(1, 'rgba(232, 185, 92, 0)');
  glCtx.fillStyle = glGrad;
  glCtx.fillRect(0, 0, 128, 128);
  const glow = register(new THREE.CanvasTexture(glCanvas), true);

  // Glowing paned cottage window texture
  const winCanvas = document.createElement('canvas');
  winCanvas.width = 128;
  winCanvas.height = 128;
  const wCtx = winCanvas.getContext('2d')!;
  const wGrad = wCtx.createRadialGradient(64, 64, 8, 64, 64, 78);
  wGrad.addColorStop(0, '#FFF6D8');
  wGrad.addColorStop(0.5, '#F5C469');
  wGrad.addColorStop(1, '#B86E22');
  wCtx.fillStyle = wGrad;
  wCtx.fillRect(0, 0, 128, 128);
  // Subtle dark wood mullions
  wCtx.fillStyle = '#2B1B12';
  wCtx.fillRect(0, 0, 128, 8);
  wCtx.fillRect(0, 120, 128, 8);
  wCtx.fillRect(0, 0, 8, 128);
  wCtx.fillRect(120, 0, 8, 128);
  wCtx.fillRect(60, 0, 8, 128);
  wCtx.fillRect(0, 60, 128, 8);
  const windowWarm = register(new THREE.CanvasTexture(winCanvas), true);

  // Crisp subtle snow albedo with icy blue shadows & diamond frost specks
  const snCanvas = document.createElement('canvas');
  snCanvas.width = 256;
  snCanvas.height = 256;
  const snCtx = snCanvas.getContext('2d')!;
  snCtx.fillStyle = '#DCE6F2';
  snCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i += 1) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 4 + Math.random() * 22;
    const tone = Math.random() > 0.5 ? '234, 242, 252' : '192, 208, 228';
    const g = snCtx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${tone}, 0.18)`);
    g.addColorStop(1, `rgba(${tone}, 0)`);
    snCtx.fillStyle = g;
    snCtx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 240; i += 1) {
    snCtx.fillStyle = 'rgba(255,255,255,0.65)';
    snCtx.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5);
  }
  const snowAlbedo = register(new THREE.CanvasTexture(snCanvas), true);
  snowAlbedo.wrapS = snowAlbedo.wrapT = THREE.RepeatWrapping;
  snowAlbedo.repeat.set(8, 8);

  // Snow roughness data map
  const srCanvas = document.createElement('canvas');
  srCanvas.width = 128;
  srCanvas.height = 128;
  const srCtx = srCanvas.getContext('2d')!;
  srCtx.fillStyle = '#CFCFCF';
  srCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 360; i += 1) {
    const v = Math.random() > 0.86 ? 60 : 190 + Math.floor(Math.random() * 45);
    srCtx.fillStyle = `rgb(${v},${v},${v})`;
    srCtx.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
  }
  const snowRoughness = register(new THREE.CanvasTexture(srCanvas), false);
  snowRoughness.wrapS = snowRoughness.wrapT = THREE.RepeatWrapping;
  snowRoughness.repeat.set(10, 10);

  // Deep red velvet weave texture for gift wrapping
  const velCanvas = document.createElement('canvas');
  velCanvas.width = 256;
  velCanvas.height = 256;
  const vCtx = velCanvas.getContext('2d')!;
  vCtx.fillStyle = '#6E111E';
  vCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i += 1) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const alpha = 0.04 + Math.random() * 0.06;
    vCtx.fillStyle =
      Math.random() > 0.5
        ? `rgba(148, 26, 44, ${alpha})`
        : `rgba(54, 4, 12, ${alpha})`;
    vCtx.fillRect(x, y, 2 + Math.random() * 8, 1 + Math.random() * 3);
  }
  const velvetRed = register(new THREE.CanvasTexture(velCanvas), true);
  velvetRed.wrapS = velvetRed.wrapT = THREE.RepeatWrapping;
  velvetRed.repeat.set(2, 2);

  // Anisotropic brushed gold roughness map
  const bgCanvas = document.createElement('canvas');
  bgCanvas.width = 128;
  bgCanvas.height = 128;
  const bgCtx = bgCanvas.getContext('2d')!;
  bgCtx.fillStyle = '#404040';
  bgCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 1) {
    const shade = 45 + Math.floor(Math.random() * 42);
    bgCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    bgCtx.fillRect(0, y, 128, 1);
  }
  const brushedGoldRoughness = register(
    new THREE.CanvasTexture(bgCanvas),
    false
  );
  brushedGoldRoughness.wrapS = brushedGoldRoughness.wrapT = THREE.RepeatWrapping;

  // Luminous pale moon albedo with soft maria shading
  const mCanvas = document.createElement('canvas');
  mCanvas.width = 256;
  mCanvas.height = 256;
  const mCtx = mCanvas.getContext('2d')!;
  const mGrad = mCtx.createRadialGradient(110, 108, 10, 128, 128, 128);
  mGrad.addColorStop(0, '#FFFDF5');
  mGrad.addColorStop(0.6, '#EDE7D4');
  mGrad.addColorStop(1, '#C9C6BD');
  mCtx.fillStyle = mGrad;
  mCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 36; i += 1) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 8 + Math.random() * 28;
    const g = mCtx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(130, 134, 146, 0.14)');
    g.addColorStop(1, 'rgba(130, 134, 146, 0)');
    mCtx.fillStyle = g;
    mCtx.beginPath();
    mCtx.arc(x, y, r, 0, Math.PI * 2);
    mCtx.fill();
  }
  const moonAlbedo = register(new THREE.CanvasTexture(mCanvas), true);

  // Soft radial contact shadow decal
  const csCanvas = document.createElement('canvas');
  csCanvas.width = 128;
  csCanvas.height = 128;
  const csCtx = csCanvas.getContext('2d')!;
  const csGrad = csCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  csGrad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  csGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.24)');
  csGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  csCtx.fillStyle = csGrad;
  csCtx.fillRect(0, 0, 128, 128);
  const contactShadow = register(new THREE.CanvasTexture(csCanvas), true);

  return {
    snowflake,
    glow,
    windowWarm,
    snowAlbedo,
    snowRoughness,
    velvetRed,
    brushedGoldRoughness,
    moonAlbedo,
    contactShadow,
    dispose: () => {
      for (const tex of created) {
        tex.dispose();
      }
    },
  };
}
