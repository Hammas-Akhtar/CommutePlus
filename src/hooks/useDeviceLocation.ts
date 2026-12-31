import { useEffect, useSyncExternalStore } from 'react';
import { getLocationState, requestLocation, subscribeLocation } from '../data/location';

export function useDeviceLocation(from: string, to: string) {
  const location = useSyncExternalStore(subscribeLocation, getLocationState);
  const needed = from === 'gps' || to === 'gps';
  useEffect(() => {
    if (needed && getLocationState().status === 'idle') requestLocation();
  }, [needed]);
  return { location, needed };
}
