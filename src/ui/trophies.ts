/** The trophy that finishing each world wins. */
import type { World } from '../game/types.ts';
import demo from './trophies/demo.webp';
import primary from './trophies/primary.webp';
import stars from './trophies/stars.webp';
import tower from './trophies/tower.webp';

// The map is rebuilt on every move, so the pictures go in a style sheet, where they are only read once.
const sheet = document.createElement('style');
sheet.textContent = Object.entries({ demo, primary, stars, tower }).map(([id, url]) => `.trophy.of-${id}{background-image:url(${url})}`).join('');
document.head.append(sheet);

export const trophyHtml = (w: World, cls: string) => `<span class="trophy of-${w.id} ${cls}" aria-hidden="true"></span>`;
