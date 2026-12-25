/** Progress, kept in this browser. Works without storage too; progress then lasts until the page closes. */
import type { State } from '../game/rules.ts';

export interface Save { where: string; done: string[]; states: Record<string, State> }
const KEY = 'both-sides.v1';

export function load(): Save {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Save | null;
    if (s && Array.isArray(s.done) && s.states) return s;
  } catch { /* unreadable or blocked: start fresh */ }
  return { where: 'hub', done: [], states: {} };
}
export function store(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* blocked */ } }
