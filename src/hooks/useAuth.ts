import { useSyncExternalStore } from 'react';
import { getAuthSnapshot, subscribeAuth } from '../data/auth';

export function useAuth() {
  return useSyncExternalStore(subscribeAuth, getAuthSnapshot, getAuthSnapshot);
}
