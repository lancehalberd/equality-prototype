/**
 * The pictures used in riddles, drawn so that whatever a picture stands for can be counted from it.
 * A picture tile is written "name:value"; this file only ever looks at the name.
 */
const INK = '#1a2a78';
interface Picture { say: string; draw: string }

const line = (d: string, w = 3.5, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot = (x: number, y: number, r: number, c = INK) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const oval = (x: number, y: number, rx: number, ry: number, c: string) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`;

const ANIMALS: Record<string, Picture> = {
  dog: { say: 'dog', draw: line('M16 32v15M24 32v15M37 32v15M45 32v15', 4.5, '#8a4a1f') + line('M11 27Q5 23 6 15', 4, '#b8672e') + '<rect x="10" y="20" width="39" height="17" rx="8" fill="#b8672e"/>' + '<rect x="38" y="6" width="17" height="17" rx="7" fill="#b8672e"/>' + '<path d="M39 7q-7 3-4 13 6 0 7-8z" fill="#8a4a1f"/>' + dot(48, 13, 1.8) + dot(55, 16, 2.4) },
  bird: { say: 'bird', draw: line('M27 34v13h5M35 34v13h5', 3.2, '#d98200') + oval(29, 25, 17, 12, '#2f8fc4') + oval(44, 14, 9, 8.500, '#2f8fc4') + '<path d="M52 12l8 3-8 3z" fill="#ffb000"/><path d="M14 22L2 15l4 14z" fill="#1d6c99"/><path d="M20 22q12-3 14 6-10 6-14-6z" fill="#1d6c99"/>' + dot(46, 13, 1.8) },
  ant: { say: 'ant', draw: line('M27 22L20 11 12 8M31 21V9l4-5M35 22l8-10 7-2M27 30l-7 11-8 3M31 31v12l4 5M35 30l8 10 7 2', 2.800, '#5b1f1f') + oval(16, 26, 11, 8, '#a83232') + oval(31, 26, 7.500, 6, '#a83232') + oval(45, 26, 7.500, 7, '#a83232') + dot(48, 23, 1.500, '#fff') + dot(48, 29, 1.500, '#fff') },
  spider: { say: 'spider', draw: line('M24 22L15 13 5 14M26 19L20 7 11 3M34 19L40 7 49 3M36 22L45 13 55 14M24 30L15 38 5 37M26 33L20 45 11 49M34 33L40 45 49 49M36 30L45 38 55 37', 2.800, '#33244f') + '<circle cx="30" cy="26" r="10" fill="#6b4aa8"/>' + dot(27, 24, 1.900, '#fff') + dot(33, 24, 1.900, '#fff') },
  snake: { say: 'snake', draw: line('M6 40Q14 26 22 36T38 36 46 18', 8, '#2f8f4e') + oval(47, 14, 8, 6.500, '#2f8f4e') + dot(49, 12, 1.700) + line('M55 15l5 1', 1.800, '#cf2440') },
};

function polygon(n: number, color: string): string {
  const turn = n % 2 ? -90 : -90 + 180 / n;
  const pts = Array.from({ length: n }, (_, i) => { const a = (turn + i * 360 / n) * Math.PI / 180; return [30 + 22 * Math.cos(a), 27 + 22 * Math.sin(a)] as const; });
  return `<polygon points="${pts.map(p => p.map(v => v.toFixed(1)).join()).join(' ')}" fill="${color}" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/>${pts.map(p => dot(+p[0].toFixed(1), +p[1].toFixed(1), 2.600)).join('')}`;
}
const SHAPES: Record<string, Picture> = Object.fromEntries([['triangle', 3, '#ff8f5a'], ['square', 4, '#ffc933'], ['pentagon', 5, '#5fd0ae'], ['hexagon', 6, '#7fb4ff'], ['heptagon', 7, '#d99bf0'], ['octagon', 8, '#ff9bb0']]
  .map(([name, n, c]) => [name, { say: name, draw: polygon(n as number, c as string) }]));

/** Shapes on squared paper, so that both their sides and their squares can be counted. */
function onGrid(outline: [number, number][], w: number, h: number, color: string): string {
  const u = 14, x0 = 30 - w * u / 2, y0 = 26 - h * u / 2, at = (x: number, y: number) => `${x0 + x * u} ${y0 + y * u}`;
  const d = `M${outline.map(p => at(...p)).join('L')}z`, id = `g${w}${h}${outline.length}`;
  const grid = [...Array.from({ length: w - 1 }, (_, i) => `M${at(i + 1, 0)}V${y0 + h * u}`), ...Array.from({ length: h - 1 }, (_, i) => `M${at(0, i + 1)}H${x0 + w * u}`)].join('');
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${color}"/><path d="${grid}" clip-path="url(#${id})" stroke="${INK}" stroke-width="1.200" stroke-dasharray="3 2"/>${line(d, 2.800)}`;
}
/** What a matrix does to a small square with a flag in it. The square it started as is dashed. */
function matrix([a, c]: [number, number], [b, d]: [number, number]): string {
  const u = 21, x0 = a < 0 ? 30 : a > 1 ? 9 : 10, y0 = d > 1 ? 47 : 37, at = (x: number, y: number) => `${x0 + u * (x * a + y * b)} ${y0 - u * (x * c + y * d)}`;
  const path = (p: [number, number][]) => `M${p.map(q => at(...q)).join('L')}`;
  return `<path d="${path([[0, 0], [1, 0], [1, 1], [0, 1]])}z" fill="#5fd0ae"/>${line(`${path([[0, 0], [1, 0], [1, 1], [0, 1]])}z`, 2.600)}`
    + `<path d="M${x0} ${y0}h${u}v${-u}h${-u}z" fill="none" stroke="#8a4a1f" stroke-width="1.800" stroke-dasharray="3 2.500"/>` + line(path([[0.300, 0.180], [0.300, 0.820], [0.750, 0.820]]) + path([[0.300, 0.500], [0.620, 0.500]]), 3, LINE);
}
const FRUIT: Record<string, { one: string; draw: (x: number) => string }> = {
  apple: { one: 'apple', draw: x => `<circle cx="${x - 4}" cy="30" r="9" fill="#cf2440"/><circle cx="${x + 4}" cy="30" r="9" fill="#cf2440"/>${line(`M${x} 23Q${x} 16 ${x + 3} 13`, 2.600, '#8a4a1f')}<path d="M${x + 1} 18q7-7 11-2-5 6-11 2z" fill="#2f8f4e"/>` },
  pear: { one: 'pear', draw: x => `<circle cx="${x}" cy="34" r="10.500" fill="#8fbf3a"/><circle cx="${x}" cy="22" r="6.500" fill="#8fbf3a"/><path d="M${x - 9} 30L${x - 6} 21H${x + 6}L${x + 9} 30z" fill="#8fbf3a"/>${line(`M${x} 16Q${x} 10 ${x + 3} 7`, 2.600, '#8a4a1f')}` },
};
/** "turn30": a dial turned that many degrees up from the right, with the height of its tip marked. */
function dial(deg: number): string {
  const a = deg * Math.PI / 180, x = (30 + 21 * Math.cos(a)).toFixed(1), y = (26 - 21 * Math.sin(a)).toFixed(1);
  return `<circle cx="30" cy="26" r="21" fill="#fff" stroke="${INK}" stroke-width="2.400"/>${line('M5 26H55', 1.500)}${line(`M30 26L${x} ${y}`, 2.600)}${line(`M${x} 26V${y}`, 5, LINE)}${dot(+x, +y, 3.200)}`;
}
const GRIDS: Record<string, Picture> = {
  half3x2: { say: 'triangle, half of a rectangle 3 by 2', draw: onGrid([[0, 0], [3, 2], [0, 2]], 3, 2, '#ff8f5a') },
  diamond: { say: 'square standing on its corner, inside a square 2 by 2', draw: onGrid([[1, 0], [2, 1], [1, 2], [0, 1]], 2, 2, '#d99bf0') },
  tile2x2: { say: 'square, 2 squares by 2', draw: onGrid([[0, 0], [2, 0], [2, 2], [0, 2]], 2, 2, '#ffc933') },
  tile3x2: { say: 'rectangle, 3 squares by 2', draw: onGrid([[0, 0], [3, 0], [3, 2], [0, 2]], 3, 2, '#7fb4ff') },
  tile3x3: { say: 'square, 3 squares by 3', draw: onGrid([[0, 0], [3, 0], [3, 3], [0, 3]], 3, 3, '#ffc933') },
  half2x2: { say: 'triangle, half of a square 2 by 2', draw: onGrid([[0, 0], [2, 2], [0, 2]], 2, 2, '#ff8f5a') },
  ell: { say: 'L shape made of 3 squares', draw: onGrid([[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [0, 2]], 2, 2, '#5fd0ae') },
};

/**
 * Graphs on squared paper, 5 squares by 4, seen from the bottom left. One with a triangle under the line
 * is worth its slope, one with shading is worth the area, and a dot on top of a hill is worth 0: it's level there.
 */
function graph(inside: string): string {
  const grid = [...Array.from({ length: 5 }, (_, i) => `M${11 * (i + 1) + 3} 4V48`), ...Array.from({ length: 4 }, (_, i) => `M3 ${4 + 11 * i}H58`)].join('');
  return `<path d="${grid}" stroke="#a9b6e6" stroke-width="1"/>${inside}${line('M3 3V48H59', 2.400)}`;
}
const on = (x: number, y: number) => `${3 + 11 * x} ${48 - 11 * y}`;
const LINE = '#cf2440';
/** A line, with one step across and the matching step up or down marked under it. */
const slope = (from: [number, number], to: [number, number], step: [number, number], rise: number) =>
  graph(`<path d="M${on(...step)}L${on(step[0] + 1, step[1])}L${on(step[0] + 1, step[1] + rise)}" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="3 2"/>${line(`M${on(...from)}L${on(...to)}`, 3, LINE)}`
    + dot(3 + 11 * step[0], 48 - 11 * step[1], 2.600) + dot(14 + 11 * step[0], 48 - 11 * (step[1] + rise), 2.600));
const area = (outline: [number, number][], over: [number, number][]) =>
  graph(`<path d="M${outline.map(p => on(...p)).join('L')}z" fill="#5fd0aebb"/>${line(`M${over.map(p => on(...p)).join('L')}`, 3, LINE)}`);
const GRAPHS: Record<string, Picture> = {
  slope2: { say: 'graph of a line that goes up 2 for each 1 across, with that step marked', draw: slope([0, 0], [2, 4], [0, 0], 2) },
  slope1: { say: 'graph of a line that goes up 1 for each 1 across, with that step marked', draw: slope([0, 0], [4, 4], [1, 1], 1) },
  fall1: { say: 'graph of a line that goes down 1 for each 1 across, with that step marked', draw: slope([0, 4], [4, 0], [1, 3], -1) },
  fall2: { say: 'graph of a line that goes down 2 for each 1 across, with that step marked', draw: slope([1, 4], [3, 0], [1, 4], -2) },
  top: { say: 'graph of a hill, with a dot at the very top', draw: graph(`<path d="M${on(1, 3)}H47" stroke="${INK}" stroke-width="2" stroke-dasharray="3 2"/>` + line(`M${on(0.5, 0)}Q${on(2.5, 6)} ${on(4.5, 0)}`, 3, LINE) + dot(30.500, 15, 3)) },
  area3x2: { say: 'graph of a level line at height 2, with the part under it shaded for 3 squares across', draw: area([[0, 0], [0, 2], [3, 2], [3, 0]], [[0, 2], [5, 2]]) },
  ramp3: { say: 'graph of a line that goes up 1 for each 1 across, with the part under it shaded for 3 squares across', draw: area([[0, 0], [3, 3], [3, 0]], [[0, 0], [4, 4]]) },
};

const MATRICES: Record<string, Picture> = {
  wide2: { say: 'square with a flag, stretched to twice as wide', draw: matrix([2, 0], [0, 1]) },
  lean2: { say: 'square with a flag, stretched to twice as tall and leaning over', draw: matrix([1, 0], [1, 2]) },
  flip1: { say: 'square with a flag, flipped so that the flag points the other way', draw: matrix([-1, 0], [0, 1]) },
  flip2: { say: 'square with a flag, flipped and stretched to twice as tall', draw: matrix([-1, 0], [0, 2]) },
};

/** "pie3of8": a circle cut into 8 with 3 filled in. */
function pie(n: number, of: number): string {
  const p = (i: number) => { const a = (i / of - 0.25) * 2 * Math.PI; return `${(30 + 22 * Math.cos(a)).toFixed(1)} ${(26 + 22 * Math.sin(a)).toFixed(1)}`; };
  return Array.from({ length: of }, (_, i) => `<path d="M30 26L${p(i)}A22 22 0 0 1 ${p(i + 1)}z" fill="${i < n ? '#ff8f5a' : '#fff'}" stroke="${INK}" stroke-width="2.200" stroke-linejoin="round"/>`).join('');
}

/** "above3", "below2", "zero0": a thermometer that many marks above or below the thick line at zero. Up to 3 either way. */
function thermometer(n: number): string {
  const y = (v: number) => 20.5 - v * 5.5, x = 21, c = n < 0 ? '#2f8fc4' : '#cf2440';
  const marks = Array.from({ length: 7 }, (_, i) => i - 3).map(v => line(`M${x + 10} ${y(v)}H${x + (v ? 20 : 32)}`, v ? 2 : 4.5)).join('');
  return `<rect x="${x - 6}" y="1" width="12" height="46" rx="6" fill="#fff" stroke="${INK}" stroke-width="2"/><path d="M${x} 46V${y(n)}" stroke="${c}" stroke-width="8"/><circle cx="${x}" cy="45.500" r="5.500" fill="${c}" stroke="${INK}" stroke-width="2"/>${marks}`;
}

function picture(tile: string): Picture {
  const name = tile.split(':')[0]!, cut = /^pie(\d+)of(\d+)$/.exec(name);
  if (cut) return { say: `circle with ${cut[1]} of ${cut[2]} parts filled in`, draw: pie(Number(cut[1]), Number(cut[2])) };
  const warm = /^(above|below|zero)(\d)$/.exec(name);
  if (warm) return { say: warm[1] === 'zero' ? 'thermometer at the thick line' : `thermometer ${warm[2]} marks ${warm[1]} the thick line`, draw: thermometer(Number(warm[2]) * (warm[1] === 'below' ? -1 : 1)) };
  const some = /^(apple|pear)([12])$/.exec(name), turned = /^turn(\d+)$/.exec(name);
  if (some) { const f = FRUIT[some[1]!]!; return some[2] === '1' ? { say: f.one, draw: f.draw(30) } : { say: `two ${f.one}s`, draw: f.draw(16) + f.draw(44) }; }
  if (turned) return { say: `dial with its hand ${turned[1]} degrees round from the right, and the height of the tip marked`, draw: dial(Number(turned[1])) };
  const p = MATRICES[name] ?? ANIMALS[name] ?? SHAPES[name] ?? GRIDS[name] ?? GRAPHS[name];
  if (!p) throw new Error(`No picture called ${name}`);
  return p;
}
export const pictureHtml = (tile: string) => `<svg class="pic" viewBox="0 0 60 52" aria-hidden="true">${picture(tile).draw}</svg>`;
export const pictureName = (tile: string) => picture(tile).say;
