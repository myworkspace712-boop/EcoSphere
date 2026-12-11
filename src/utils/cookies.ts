export interface CookiePreferences {
  essential: true;
  functional: boolean;
  analytics: boolean;
  updatedAt: string;
  version: string;
}

export const COOKIE_CONSENT_VERSION = '1.0';

export const COOKIE_NAMES = {
  CONSENT: 'ecosphere_cookie_consent',
  CURRENCY: 'ecosphere_currency',
  DESTINATION: 'ecosphere_destination',
  ANALYTICS_SESSION: 'ecosphere_analytics_session',
} as const;

const isBrowser = (): boolean => typeof document !== 'undefined';

export function getCookie(name: string): string | null {
  if (!isBrowser()) return null;
  const encodedName = `${encodeURIComponent(name)}=`;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(encodedName)) {
      return decodeURIComponent(trimmed.slice(encodedName.length));
    }
  }
  return null;
}

export function setCookie(name: string, value: string, maxAgeDays = 180): void {
  if (!isBrowser()) return;
  const maxAgeSeconds = Math.max(0, Math.floor(maxAgeDays * 24 * 60 * 60));
  const secureAttr = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax${secureAttr}`;
}

export function deleteCookie(name: string): void {
  if (!isBrowser()) return;
  const secureAttr = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${encodeURIComponent(name)}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax${secureAttr}`;
}

export function getCookieConsent(): CookiePreferences | null {
  const raw = getCookie(COOKIE_NAMES.CONSENT);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === 'object' &&
      parsed.essential === true &&
      typeof parsed.functional === 'boolean' &&
      typeof parsed.analytics === 'boolean'
    ) {
      return {
        essential: true,
        functional: parsed.functional,
        analytics: parsed.analytics,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
        version: typeof parsed.version === 'string' ? parsed.version : COOKIE_CONSENT_VERSION,
      };
    }
  } catch {
    return null;
  }
  return null;
}

export function saveCookieConsent(selection: {
  functional: boolean;
  analytics: boolean;
}): CookiePreferences {
  const prefs: CookiePreferences = {
    essential: true,
    functional: selection.functional,
    analytics: selection.analytics,
    updatedAt: new Date().toISOString(),
    version: COOKIE_CONSENT_VERSION,
  };

  setCookie(COOKIE_NAMES.CONSENT, JSON.stringify(prefs), 180);

  if (!prefs.functional) {
    deleteCookie(COOKIE_NAMES.CURRENCY);
    deleteCookie(COOKIE_NAMES.DESTINATION);
  }

  if (prefs.analytics) {
    const existing = getCookie(COOKIE_NAMES.ANALYTICS_SESSION);
    if (!existing) {
      const anonymousSessionId = `eco_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      setCookie(COOKIE_NAMES.ANALYTICS_SESSION, anonymousSessionId, 30);
    }
  } else {
    deleteCookie(COOKIE_NAMES.ANALYTICS_SESSION);
  }

  return prefs;
}

export function syncFunctionalPreferenceCookies(
  prefs: CookiePreferences | null,
  currency: string,
  destinationCode: string
): void {
  if (prefs?.functional) {
    setCookie(COOKIE_NAMES.CURRENCY, currency, 180);
    setCookie(COOKIE_NAMES.DESTINATION, destinationCode, 180);
  } else {
    deleteCookie(COOKIE_NAMES.CURRENCY);
    deleteCookie(COOKIE_NAMES.DESTINATION);
  }
}
