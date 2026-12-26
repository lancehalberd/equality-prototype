/** Progress, kept in this browser. Works without storage too; progress then lasts until the page closes. */
import type { State } from '../game/rules.ts';

/** `shapes` records what each level looked like when it was saved, so a redesigned level starts fresh. */
export interface Save { shapes?: Record<string, string>; decimals?: boolean; /** Where the player was in each world. */ last?: Record<string, string>; /** Levels and hubs whose introduction the player has put away. */ read?: string[]; where: string; done: string[]; /** The most stars taken out of each level at once. */ stars?: Record<string, number>; states: Record<string, State> }
const KEY = 'both-sides.v1';

export function load(): Save {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Save | null;
    if (s && Array.isArray(s.done) && s.states) return s;
  } catch { /* unreadable or blocked: start fresh */ }
  return { where: 't1-hub', done: [], states: {} };
}
export function store(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* blocked */ } }
