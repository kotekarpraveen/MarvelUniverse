export interface WebGLCapabilities {
  webglSupported: boolean;
  isSoftwareGl: boolean;
  rendererName: string;
}

let cachedCapabilities: WebGLCapabilities | null = null;

export function detectWebGLCapabilities(): WebGLCapabilities {
  if (cachedCapabilities) return cachedCapabilities;

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { webglSupported: false, isSoftwareGl: true, rendererName: 'SSR' };
  }

  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null);

    if (!gl) {
      cachedCapabilities = {
        webglSupported: false,
        isSoftwareGl: true,
        rendererName: 'Unavailable',
      };
      return cachedCapabilities;
    }

    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();

    const isSoftwareGl =
      /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);

    cachedCapabilities = {
      webglSupported: true,
      isSoftwareGl,
      rendererName: gpu || 'WebGL',
    };
    return cachedCapabilities;
  } catch {
    cachedCapabilities = {
      webglSupported: false,
      isSoftwareGl: true,
      rendererName: 'Error',
    };
    return cachedCapabilities;
  }
}
