import { useEffect, useMemo, useState } from 'react';
import { BarChart3, Check, X } from 'lucide-react';
import {
  getAnalyticsConsent,
  isAnalyticsConfigured,
  setAnalyticsConsent,
  trackEvent,
  trackPageView,
} from '../utils/analytics';

interface AnalyticsManagerProps {
  routeKey: string;
}

export function AnalyticsManager({ routeKey }: AnalyticsManagerProps) {
  const configured = useMemo(() => isAnalyticsConfigured(), []);
  const [consent, setConsent] = useState(getAnalyticsConsent);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    if (!configured || consent !== 'granted') return;
    const title = routeKey
      .split('/')
      .filter(Boolean)
      .map((part) => part.replace(/-/g, ' '))
      .join(' · ') || 'Home';
    trackPageView(window.location.pathname + window.location.search, title);
  }, [configured, consent, routeKey]);

  useEffect(() => {
    if (!configured || consent !== 'granted') return;

    const clickHandler = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const control = target.closest<HTMLElement>('a,button,[role="button"],[data-analytics-event]');
      if (!control) return;
      const label = (
        control.getAttribute('data-analytics-label') ||
        control.getAttribute('aria-label') ||
        control.textContent ||
        control.getAttribute('href') ||
        'interactive_element'
      ).trim().replace(/\\s+/g, ' ').slice(0, 80);
      const eventName = control.getAttribute('data-analytics-event') || 'engagement_click';
      trackEvent(eventName, {
        element_label: label,
        element_type: control.tagName.toLowerCase(),
        page_route: routeKey,
      });
    };

    const scrollHandler = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll <= 0) return;
      const percent = Math.round((window.scrollY / maxScroll) * 100);
      [25, 50, 75, 90].forEach((threshold) => {
        const key = `marvelverse_scroll_${routeKey}_${threshold}`;
        if (percent >= threshold && !sessionStorage.getItem(key)) {
          sessionStorage.setItem(key, '1');
          trackEvent('scroll_depth', { percent_scrolled: threshold, page_route: routeKey });
        }
      });
    };

    document.addEventListener('click', clickHandler, true);
    window.addEventListener('scroll', scrollHandler, { passive: true });
    return () => {
      document.removeEventListener('click', clickHandler, true);
      window.removeEventListener('scroll', scrollHandler);
    };
  }, [configured, consent, routeKey]);

  useEffect(() => {
    if (!configured || consent !== 'granted') return;
    const observed = new WeakSet<Element>();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting || observed.has(entry.target)) return;
        observed.add(entry.target);
        const section = entry.target as HTMLElement;
        trackEvent('section_view', {
          section_name: (section.dataset.analyticsSection || section.id || 'unnamed_section').slice(0, 80),
          page_route: routeKey,
        });
      });
    }, { threshold: 0.45 });
    document.querySelectorAll<HTMLElement>('[data-analytics-section], main section[id], main [id].analytics-section')
      .forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [configured, consent, routeKey]);

  if (!configured || consent !== null && !showSettings) {
    if (configured && consent !== null) {
      return (
        <button
          type="button"
          onClick={() => setShowSettings(true)}
          className="fixed bottom-3 left-3 z-[70] rounded-full border border-white/15 bg-[#080D18]/90 px-3 py-2 text-[10px] text-[#A8B3C7] shadow-lg backdrop-blur hover:text-white"
          aria-label="Open analytics privacy settings"
        >
          Privacy settings
        </button>
      );
    }
    return null;
  }

  return (
    <aside
      aria-label="Analytics privacy preferences"
      className="fixed inset-x-3 bottom-3 z-[80] mx-auto max-w-xl rounded-2xl border border-[#D6A85F]/30 bg-[#080D18]/95 p-4 shadow-2xl backdrop-blur-xl sm:inset-x-auto sm:bottom-5 sm:right-5"
    >
      <div className="flex items-start gap-3">
        <BarChart3 size={19} className="mt-0.5 shrink-0 text-[#D6A85F]" aria-hidden="true"/>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-white">Help us improve MARVELVERSE</p>
          <p className="mt-1 text-xs leading-5 text-[#A8B3C7]">
            With your permission, Google Analytics measures visits, popular sections and approximate city/country. We do not send names, email addresses or form contents.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => { setAnalyticsConsent('granted'); setConsent('granted'); setShowSettings(false); }}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#D6A85F] px-3 text-xs font-semibold text-[#17120A] hover:bg-[#E7C27A]">
              <Check size={14}/> Allow analytics
            </button>
            <button type="button" onClick={() => { setAnalyticsConsent('denied'); setConsent('denied'); setShowSettings(false); }}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/15 px-3 text-xs text-[#D8DFEA] hover:bg-white/5">
              <X size={14}/> Decline
            </button>
          </div>
          <p className="mt-2 text-[10px] leading-4 text-[#748198]">
            Optional. You can change this choice anytime using Privacy settings. Google may process approximate location data to provide geographic reports.
          </p>
        </div>
        {consent !== null && <button type="button" onClick={() => setShowSettings(false)} aria-label="Close privacy settings" className="text-[#8B98B0] hover:text-white"><X size={16}/></button>}
      </div>
    </aside>
  );
}
