import type { ParticleQualitySetting } from '../types';

export interface WebGLCapabilityReport {
  webglSupported: boolean;
  webgl2: boolean;
  floatTargetsSupported: boolean;
  reducedMotion: boolean;
  isMobile: boolean;
  recommendedTier: 'high' | 'medium' | 'low' | 'fallback';
  particleCount: number;
  rendererName: string;
}

const TIER_COUNTS: Record<'high' | 'medium' | 'low' | 'fallback', number> = {
  high: 262144, // 512 x 512
  medium: 32768, // 16k - 65k range
  low: 8192,
  fallback: 0,
};

let cachedReport: WebGLCapabilityReport | null = null;

export function detectWebGLCapabilities(): WebGLCapabilityReport {
  if (cachedReport) return cachedReport;

  const reducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const isMobile =
    typeof navigator !== 'undefined' &&
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

  if (typeof document === 'undefined') {
    cachedReport = {
      webglSupported: false,
      webgl2: false,
      floatTargetsSupported: false,
      reducedMotion,
      isMobile,
      recommendedTier: 'fallback',
      particleCount: 0,
      rendererName: 'none',
    };
    return cachedReport;
  }

  let webgl2 = false;
  let webglSupported = false;
  let floatTargetsSupported = false;
  let rendererName = 'Unknown GPU';

  try {
    const canvas = document.createElement('canvas');
    const gl2 = canvas.getContext('webgl2', { powerPreference: 'high-performance' });
    if (gl2) {
      webgl2 = true;
      webglSupported = true;
      floatTargetsSupported = Boolean(gl2.getExtension('EXT_color_buffer_float'));
      const debugInfo = gl2.getExtension('WEBGL_debug_renderer_info');
      if (debugInfo) {
        rendererName = String(gl2.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || 'WebGL2 GPU');
      } else {
        rendererName = 'WebGL2 GPU';
      }
    } else {
      const gl1 =
        canvas.getContext('webgl', { powerPreference: 'high-performance' }) ||
        canvas.getContext('experimental-webgl');
      if (gl1) {
        webglSupported = true;
        const gl = gl1 as WebGLRenderingContext;
        floatTargetsSupported = Boolean(gl.getExtension('OES_texture_float'));
        const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
        if (debugInfo) {
          rendererName = String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || 'WebGL1 GPU');
        } else {
          rendererName = 'WebGL1 GPU';
        }
      }
    }
  } catch {
    webglSupported = false;
  }

  let recommendedTier: WebGLCapabilityReport['recommendedTier'] = 'fallback';
  if (webglSupported && !reducedMotion) {
    const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
    const mem =
      typeof navigator !== 'undefined' && 'deviceMemory' in navigator
        ? Number((navigator as unknown as { deviceMemory?: number }).deviceMemory || 4)
        : 4;
    const isSoftwareRenderer = /swiftshader|llvmpipe|software/i.test(rendererName);

    if (isMobile || cores <= 4 || mem <= 2 || isSoftwareRenderer) {
      recommendedTier = isMobile && (cores <= 4 || mem <= 2) ? 'low' : 'medium';
    } else if (webgl2 && cores >= 8 && mem >= 4) {
      recommendedTier = 'high';
    } else {
      recommendedTier = 'medium';
    }
  }

  cachedReport = {
    webglSupported,
    webgl2,
    floatTargetsSupported,
    reducedMotion,
    isMobile,
    recommendedTier,
    particleCount: TIER_COUNTS[recommendedTier],
    rendererName,
  };

  return cachedReport;
}

export function resolveParticleCount(
  quality: ParticleQualitySetting,
  report: WebGLCapabilityReport
): number {
  if (!report.webglSupported || report.reducedMotion || quality === 'off') {
    return 0;
  }
  if (quality === 'high') return TIER_COUNTS.high;
  if (quality === 'medium') return TIER_COUNTS.medium;
  if (quality === 'low') return TIER_COUNTS.low;
  return report.particleCount;
}
