import type { DeviceFix } from '../lib/geography';

type LocationState = {
  status: 'idle' | 'loading' | 'ready' | 'denied' | 'unavailable' | 'timeout';
  fix?: DeviceFix; name?: string; lookupMessage?: string;
};
let state: LocationState = { status: 'idle' };
const listeners = new Set<() => void>();
const publish = (next: LocationState) => { state = next; listeners.forEach(fn => fn()); };
export const subscribeLocation = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const getLocationState = () => state;
export function requestLocation() {
  if (state.status === 'loading') return;
  if (!navigator.geolocation) { publish({ status: 'unavailable' }); return; }
  publish({ status: 'loading' });
  try {
    navigator.geolocation.getCurrentPosition(position => {
      const { latitude, longitude, accuracy } = position.coords;
      publish({ status: 'ready', fix: { latitude, longitude, accuracy, timestamp: position.timestamp } });
    }, error => {
      publish({ status: error.code === 1 ? 'denied' : error.code === 3 ? 'timeout' : 'unavailable' });
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
  } catch {
    publish({ status: 'unavailable' });
  }
}

// Optional operator-provided reverse endpoint. Lookup runs only after the user opts in.
export const reverseEndpoint = import.meta.env?.VITE_REVERSE_GEOCODE_URL as string | undefined;
export async function lookupLocationName() {
  const fix = state.fix;
  if (!fix || !reverseEndpoint) return;
  publish({ ...state, lookupMessage: 'Looking up place name…' });
  try {
    const url = new URL(reverseEndpoint);
    url.searchParams.set('lat', String(fix.latitude));
    url.searchParams.set('lon', String(fix.longitude));
    url.searchParams.set('format', 'jsonv2');
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error('Reverse lookup failed');
    const result = await response.json() as { display_name?: string };
    if (!result.display_name) throw new Error('No place name returned');
    if (state.fix === fix) publish({ ...state, name: result.display_name, lookupMessage: undefined });
  } catch (error) {
    console.warn('Place name lookup unavailable', error);
    if (state.fix === fix) publish({ ...state, lookupMessage: 'Place name unavailable. Your coordinates are still usable.' });
  }
}
