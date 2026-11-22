import React, { useEffect, useRef, useState } from 'react';
import { detectWebGLCapabilities } from '../../engine/performance/webglCapabilities';
import {
  MultiverseSceneManager,
  type HoveredPortalInfo,
  type SceneDirectorConfig,
} from '../../engine/three/MultiverseSceneManager';
import type { PortalInstanceConfig } from '../../engine/three/PortalArchitecture';
import type { VisualQuality } from '../../types/multiverse';

interface SharedSceneCanvasProps {
  sceneConfig: SceneDirectorConfig;
  quality: VisualQuality;
  reducedMotion: boolean;
  sceneManagerRef: React.MutableRefObject<MultiverseSceneManager | null>;
  onHoverPortal: (info: HoveredPortalInfo | null) => void;
  onSelectPortal: (portal: PortalInstanceConfig) => void;
}

class SceneErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; fallback: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function WebGLFallbackBackdrop({
  environment,
  portraitUrl,
}: {
  environment: string;
  portraitUrl?: string;
}) {
  const gradientByEnv: Record<string, string> = {
    'cosmic-blue':
      'radial-gradient(circle at 50% 42%, rgba(56,189,248,0.22), rgba(9,17,34,0.92) 55%, #04060B 100%)',
    'golden-celestial':
      'radial-gradient(circle at 50% 40%, rgba(226,183,110,0.24), rgba(20,14,8,0.94) 55%, #04060B 100%)',
    'violet-multiverse':
      'radial-gradient(circle at 50% 42%, rgba(147,51,234,0.24), rgba(16,10,32,0.94) 55%, #04060B 100%)',
    'dramatic-crimson':
      'radial-gradient(circle at 50% 42%, rgba(200,30,58,0.24), rgba(18,7,12,0.94) 55%, #04060B 100%)',
    'dark-dimension':
      'radial-gradient(circle at 50% 42%, rgba(147,51,234,0.20), rgba(20,5,14,0.95) 55%, #04060B 100%)',
  };

  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden"
      style={{ background: gradientByEnv[environment] ?? gradientByEnv['cosmic-blue'] }}
      aria-label="Fallback cosmic background"
    >
      {portraitUrl && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-45">
          <div className="w-72 h-72 sm:w-96 sm:h-96 rounded-full overflow-hidden border border-white/15 shadow-2xl">
            <img
              src={portraitUrl}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
          </div>
        </div>
      )}
    </div>
  );
}

function SharedSceneInner({
  sceneConfig,
  quality,
  reducedMotion,
  sceneManagerRef,
  onHoverPortal,
  onSelectPortal,
}: SharedSceneCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const callbacksRef = useRef({ onHoverPortal, onSelectPortal });
  callbacksRef.current = { onHoverPortal, onSelectPortal };

  // Mount single persistent WebGL scene once for entire application lifecycle
  useEffect(() => {
    const caps = detectWebGLCapabilities();
    if (!caps.webglSupported || !mountRef.current) {
      setWebglUnavailable(true);
      return;
    }

    let manager: MultiverseSceneManager | null = null;
    try {
      manager = new MultiverseSceneManager(
        mountRef.current,
        {
          onHoverPortal: (info) => callbacksRef.current.onHoverPortal(info),
          onSelectPortal: (portal) => callbacksRef.current.onSelectPortal(portal),
          onContextLost: (lost) => setWebglUnavailable(lost),
        },
        quality,
        reducedMotion,
      );
      sceneManagerRef.current = manager;
    } catch {
      setWebglUnavailable(true);
    }

    return () => {
      if (manager) {
        manager.dispose();
      }
      sceneManagerRef.current = null;
    };
    // Intentionally mounted once; updates flow imperatively via methods below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Synchronize scene director state whenever route/mode changes
  useEffect(() => {
    const manager = sceneManagerRef.current;
    if (!manager) return;
    manager.configureScene(sceneConfig);
  }, [sceneConfig, sceneManagerRef]);

  useEffect(() => {
    sceneManagerRef.current?.setVisualQuality(quality);
  }, [quality, sceneManagerRef]);

  useEffect(() => {
    sceneManagerRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion, sceneManagerRef]);

  if (webglUnavailable) {
    return (
      <WebGLFallbackBackdrop
        environment={sceneConfig.environment}
        portraitUrl={sceneConfig.portals[0]?.portraitUrl}
      />
    );
  }

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 z-0 w-full h-full overflow-hidden bg-[#04060B]"
      aria-label="Interactive 3D Marvel Multiverse Environment"
    />
  );
}

export function SharedSceneCanvas(props: SharedSceneCanvasProps) {
  return (
    <SceneErrorBoundary
      fallback={
        <WebGLFallbackBackdrop
          environment={props.sceneConfig.environment}
          portraitUrl={props.sceneConfig.portals[0]?.portraitUrl}
        />
      }
    >
      <SharedSceneInner {...props} />
    </SceneErrorBoundary>
  );
}
