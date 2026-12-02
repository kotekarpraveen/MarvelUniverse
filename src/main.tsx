import { Component } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface RootRecoveryState {
  hasError: boolean;
}

class RootRecoveryBoundary extends Component<{ children: ReactNode }, RootRecoveryState> {
  state: RootRecoveryState = { hasError: false };

  static getDerivedStateFromError(): RootRecoveryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    const msg = error?.message || '';
    const isStaleChunkOrReactMismatch =
      /Cannot read properties of null \(reading 'use/i.test(msg) ||
      /Invalid hook call/i.test(msg) ||
      /Failed to fetch dynamically imported module/i.test(msg) ||
      /Importing a module script failed/i.test(msg);

    if (isStaleChunkOrReactMismatch && !sessionStorage.getItem('marvelverse_chunk_recovery')) {
      sessionStorage.setItem('marvelverse_chunk_recovery', '1');
      void (async () => {
        try {
          if ('serviceWorker' in navigator) {
            const regs = await navigator.serviceWorker.getRegistrations();
            await Promise.all(regs.map((r) => r.unregister()));
          }
          if ('caches' in window) {
            const keys = await caches.keys();
            await Promise.all(keys.map((k) => caches.delete(k)));
          }
        } catch {
          // Proceed directly to reload
        }
        window.location.reload();
      })();
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#04060B] text-white flex flex-col items-center justify-center p-6 text-center gap-4">
          <p className="text-sm text-[#A8B3C7]">
            Refreshing MARVELVERSE to sync the latest application bundle...
          </p>
          <button
            type="button"
            onClick={() => {
              sessionStorage.removeItem('marvelverse_chunk_recovery');
              window.location.reload();
            }}
            className="px-4 py-2 rounded-lg bg-[#38BDF8] text-[#04060B] text-xs font-semibold tracking-wider uppercase cursor-pointer"
          >
            Reload App
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// Clear one-shot recovery flags once the app boots cleanly
window.addEventListener('load', () => {
  window.setTimeout(() => {
    try {
      sessionStorage.removeItem('marvelverse_chunk_recovery');
      sessionStorage.removeItem('marvelverse_dev_sw_reset');
    } catch {
      // Ignore storage errors
    }
  }, 4000);
});

createRoot(document.getElementById('root')!).render(
  <RootRecoveryBoundary>
    <App />
  </RootRecoveryBoundary>,
);

// Register the offline-first shell only in production builds so Vite dev modules
// are never cached across restarts. In dev mode, clean up any previously installed SW.
if ('serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .catch(() => {
          // The app remains fully usable when service workers are unavailable or disabled.
        });
    });
  } else {
    void (async () => {
      try {
        const hadController = Boolean(navigator.serviceWorker.controller);
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((reg) => reg.unregister()));
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(
            keys
              .filter((k) => k.startsWith('marvelverse-'))
              .map((k) => caches.delete(k)),
          );
        }
        if (hadController && !sessionStorage.getItem('marvelverse_dev_sw_reset')) {
          sessionStorage.setItem('marvelverse_dev_sw_reset', '1');
          window.location.reload();
        }
      } catch {
        // Ignore storage/SW cleanup errors in restricted browser contexts.
      }
    })();
  }
}
