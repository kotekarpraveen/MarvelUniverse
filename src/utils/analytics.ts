type ConsentChoice = 'granted' | 'denied';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const CONSENT_KEY = 'marvelverse_analytics_consent';
const MEASUREMENT_ID = import.meta.env.VITE_GA_MEASUREMENT_ID?.trim() ?? '';
let initialized = false;

function ensureGtag(): void {
  if (!MEASUREMENT_ID || initialized || typeof window === 'undefined') return;

  initialized = true;
  window.dataLayer = window.dataLayer ?? [];
  window.gtag = (...args: unknown[]) => window.dataLayer?.push(args);
  window.gtag('js', new Date());
  // Advanced Consent Mode: default to denied storage; limited cookieless pings may still be sent.
  window.gtag('consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  window.gtag('config', MEASUREMENT_ID, {
    send_page_view: false,
    anonymize_ip: true,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    url_passthrough: false,
  });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(MEASUREMENT_ID)}`;
  document.head.appendChild(script);

  // Restore an earlier opt-in only after the denied default has been established.
  if (getAnalyticsConsent() === 'granted') {
    window.gtag('consent', 'update', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
  }
}

export function getAnalyticsConsent(): ConsentChoice | null {
  try {
    const value = localStorage.getItem(CONSENT_KEY);
    return value === 'granted' || value === 'denied' ? value : null;
  } catch {
    return null;
  }
}

export function setAnalyticsConsent(choice: ConsentChoice): void {
  let stored = false;
  try {
    localStorage.setItem(CONSENT_KEY, choice);
    stored = true;
  } catch {
    // Without persistent consent storage, keep analytics disabled.
  }

  if (choice === 'granted' && stored) {
    ensureGtag();
    window.gtag?.('consent', 'update', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    window.gtag?.('event', 'consent_granted', { event_category: 'privacy' });
    return;
  }

  if (choice === 'denied') {
    ensureGtag();
    window.gtag?.('consent', 'update', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
  }
}

export function initializeAnalytics(): void {
  ensureGtag();
}

export function trackPageView(path: string, title: string): void {
  if (!MEASUREMENT_ID) return;
  ensureGtag();
  window.gtag?.('event', 'page_view', {
    page_title: title,
    page_location: window.location.origin + path,
    page_path: path,
  });
}

export function trackEvent(
  eventName: string,
  parameters: Record<string, string | number | boolean> = {},
): void {
  if (!MEASUREMENT_ID) return;
  ensureGtag();
  window.gtag?.('event', eventName, parameters);
}

export function isAnalyticsConfigured(): boolean {
  return Boolean(MEASUREMENT_ID);
}
