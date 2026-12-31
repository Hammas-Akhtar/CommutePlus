import { data } from './service';
import type { HistoryEntry } from '../lib/models';

export type Preferences = { dataStatus: 'demo'; updates: boolean; speed: 1 | 2; motion: boolean };
const defaults: Preferences = { dataStatus: 'demo', updates: true, speed: 1, motion: true };
let preferences = { ...defaults };
let history: HistoryEntry[] = [...data.history];
let persistent = true;
try {
  const saved = localStorage.getItem('commuteplus-demo');
  if (saved) {
    const parsed = JSON.parse(saved);
    if (typeof parsed.preferences?.updates === 'boolean' && [1, 2].includes(parsed.preferences.speed) &&
      typeof parsed.preferences.motion === 'boolean') preferences = { ...defaults, ...parsed.preferences, dataStatus: 'demo' };
    if (Array.isArray(parsed.history)) history = parsed.history.filter((h: HistoryEntry) =>
      h && h.dataStatus === 'demo' && typeof h.id === 'string' && typeof h.date === 'string' && Number.isFinite(Date.parse(h.date)) &&
      data.locations.some(l => l.id === h.from) && data.locations.some(l => l.id === h.to));
  }
} catch (error) {
  persistent = false;
  console.warn('Demo preferences could not be loaded', error);
}

function save() {
  try {
    localStorage.setItem('commuteplus-demo', JSON.stringify({ preferences, history }));
    persistent = true;
  } catch (error) {
    persistent = false;
    console.warn('Demo preferences could not be saved', error);
  }
  window.dispatchEvent(new Event('cp-preferences'));
  return persistent;
}
export const getPreferences = () => preferences;
export const getHistory = () => history;
export const isPersistent = () => persistent;
export function updatePreferences(patch: Partial<Preferences>) {
  preferences = { ...preferences, ...patch, dataStatus: 'demo' };
  return save();
}
export function addHistory(from: string, to: string) {
  const entry: HistoryEntry = { dataStatus: 'demo', id: 'journey-' + Date.now(), from, to, date: new Date().toISOString() };
  history = [entry, ...history].slice(0, 30);
  return save();
}
