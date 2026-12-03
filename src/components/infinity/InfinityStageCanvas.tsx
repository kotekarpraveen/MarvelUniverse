import React, { useEffect, useRef, useState } from 'react';
import { INFINITY_STONES, INFINITY_STONE_BY_ID } from '../../data/infinityStones';
import { detectWebGLCapabilities } from '../../engine/performance/webglCapabilities';
import {
  InfinityStonesSceneManager,
  type InfinitySceneState,
} from '../../engine/three/InfinityStonesSceneManager';
import type { InfinityStoneId } from '../../types/multiverse';

interface InfinityStageCanvasProps {
  sceneState: InfinitySceneState;
  onSelectStone: (stoneId: InfinityStoneId) => void;
  onHoverStone: (stoneId: InfinityStoneId | null) => void;
  onSelectQuestStep: (stepIndex: number) => void;
  onBirthProgress: (progress01: number) => void;
}

class InfinityCanvasBoundary extends React.Component<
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

function Cosmic2DFallback({
  selectedStoneId,
  onSelectStone,
}: {
  selectedStoneId: InfinityStoneId | null;
  onSelectStone: (id: InfinityStoneId) => void;
}) {
  const active = selectedStoneId ? INFINITY_STONE_BY_ID[selectedStoneId] : null;
  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center px-6"
      style={{
        background: active
          ? `radial-gradient(circle at 50% 42%, ${active.hex}35, #060913 58%, #04060B 100%)`
          : 'radial-gradient(circle at 50% 42%, rgba(226,183,110,0.22), rgba(14,22,42,0.92) 56%, #04060B 100%)',
      }}
    >
      <div className="flex flex-wrap items-center justify-center gap-6 max-w-2xl">
        {INFINITY_STONES.map((stone) => {
          const isSelected = selectedStoneId === stone.id;
          return (
            <button
              key={stone.id}
              type="button"
              onClick={() => onSelectStone(stone.id)}
              className="group flex flex-col items-center gap-2.5 cursor-pointer"
              aria-label={`Inspect ${stone.name}`}
            >
              <span
                className="w-14 h-20 rounded-full block transition-transform group-hover:scale-110"
                style={{
                  background: `radial-gradient(circle at 35% 30%, #ffffff, ${stone.hex} 48%, ${stone.secondaryHex} 100%)`,
                  boxShadow: isSelected
                    ? `0 0 36px ${stone.hex}, 0 0 0 2px #ffffff`
                    : `0 0 24px ${stone.hex}88`,
                }}
              />
              <span className="text-xs font-medium text-[#D5DDEB]">
                {stone.aspect}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function InfinityStageInner({
  sceneState,
  onSelectStone,
  onHoverStone,
  onSelectQuestStep,
  onBirthProgress,
}: InfinityStageCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const managerRef = useRef<InfinityStonesSceneManager | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const callbacksRef = useRef({
    onSelectStone,
    onHoverStone,
    onSelectQuestStep,
    onBirthProgress,
  });
  callbacksRef.current = {
    onSelectStone,
    onHoverStone,
    onSelectQuestStep,
    onBirthProgress,
  };

  useEffect(() => {
    const caps = detectWebGLCapabilities();
    if (!caps.webglSupported || !mountRef.current) {
      setWebglUnavailable(true);
      return;
    }

    let manager: InfinityStonesSceneManager | null = null;
    try {
      manager = new InfinityStonesSceneManager(mountRef.current, sceneState, {
        onSelectStone: (id) => callbacksRef.current.onSelectStone(id),
        onHoverStone: (id) => callbacksRef.current.onHoverStone(id),
        onSelectQuestStep: (idx) => callbacksRef.current.onSelectQuestStep(idx),
        onBirthProgress: (p) => callbacksRef.current.onBirthProgress(p),
        onContextLost: (lost) => setWebglUnavailable(lost),
      });
      managerRef.current = manager;
    } catch {
      setWebglUnavailable(true);
    }

    return () => {
      if (manager) {
        manager.dispose();
      }
      managerRef.current = null;
    };
    // Mounted once per view lifecycle; state updates flow via updateState below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    managerRef.current?.updateState(sceneState);
  }, [sceneState]);

  if (webglUnavailable) {
    return (
      <Cosmic2DFallback
        selectedStoneId={sceneState.selectedStoneId}
        onSelectStone={onSelectStone}
      />
    );
  }

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 w-full h-full overflow-hidden bg-[#04060B]"
      aria-label="Interactive 3D Infinity Stones Cosmic Stage"
    />
  );
}

export function InfinityStageCanvas(props: InfinityStageCanvasProps) {
  return (
    <InfinityCanvasBoundary
      fallback={
        <Cosmic2DFallback
          selectedStoneId={props.sceneState.selectedStoneId}
          onSelectStone={props.onSelectStone}
        />
      }
    >
      <InfinityStageInner {...props} />
    </InfinityCanvasBoundary>
  );
}
