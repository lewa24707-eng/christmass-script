import type { QualityLevel } from '../types';

export interface DeviceCapabilities {
  webglAvailable: boolean;
  isSoftwareGl: boolean;
  isMobile: boolean;
  defaultQuality: QualityLevel;
}

export function detectDeviceCapabilities(): DeviceCapabilities {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return {
      webglAvailable: false,
      isSoftwareGl: false,
      isMobile: false,
      defaultQuality: 'low',
    };
  }

  const isMobile =
    window.innerWidth < 768 ||
    /Android|iPhone|iPad|iPod|SamsungBrowser|Mobile/i.test(
      navigator.userAgent || ''
    );

  let webglAvailable = false;
  let isSoftwareGl = false;

  try {
    const probe = document.createElement('canvas');
    const gl = (probe.getContext('webgl2') ||
      probe.getContext('webgl') ||
      probe.getContext('experimental-webgl')) as
      | WebGL2RenderingContext
      | WebGLRenderingContext
      | null;

    if (gl) {
      webglAvailable = true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) || '');
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(
        gpu
      );
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    webglAvailable = false;
  }

  const cores = navigator.hardwareConcurrency || 4;
  const memory = (navigator as unknown as { deviceMemory?: number })
    .deviceMemory;

  let defaultQuality: QualityLevel = 'high';
  if (!webglAvailable || isSoftwareGl || cores <= 2 || (memory && memory <= 2)) {
    defaultQuality = isSoftwareGl ? 'medium' : 'low';
  } else if (isMobile || cores <= 4 || (memory && memory <= 4)) {
    defaultQuality = 'medium';
  }

  return {
    webglAvailable,
    isSoftwareGl,
    isMobile,
    defaultQuality,
  };
}
