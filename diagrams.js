'use strict';

// Draws the box and arrow pictures in lessons from a short description, so a picture is
// readable on a phone, follows the theme and never needs an image file.
// A picture is rows of up to three boxes. The format is described in resources/README.md.
// scripts/check.mjs uses the same layout to report boxes, arrows or labels that collide.
const diagramKinds = ['user', 'service', 'data', 'cache', 'queue', 'ai', 'outside'];
const diagramSize = { width: 352, font: 14, line: 18, gap: 48, badge: 10, band: 26 };
const diagramColumns = { 1: { centers: [176], width: 172 }, 2: { centers: [81, 271], width: 148 }, 3: { centers: [57, 176, 295], width: 95 } };
// Letter widths of the site font at weight 600, for characters 32 to 126 at 100 px.
const letterWidths = [30,30,36,73,60,95,73,19,32,32,48,60,25,37,25,42,66,43,57,59,62,60,62,53,62,58,25,25,56,62,56,53,78,66,63,65,68,59,56,71,70,41,55,65,55,85,71,74,62,75,64,60,59,69,63,88,67,63,61,33,42,34,57,39,27,54,59,50,59,55,35,58,56,28,25,54,30,87,56,57,59,59,37,50,36,56,51,72,52,50,49,37,25,37,54];
const diagramTextWidth = (text, size = diagramSize.font) => [...text].reduce((sum, letter) => sum + (letterWidths[letter.charCodeAt(0) - 32] ?? 65), 0) * size / 100;

function wrapLabel(label, width) {
  const lines = [];
  for (const word of label.split(/\s+/)) {
    const joined = lines.length ? `${lines.at(-1)} ${word}` : word;
    if (lines.length && diagramTextWidth(joined) <= width) lines[lines.length - 1] = joined; else lines.push(word);
  }
  return lines;
}
function curvePoint([a, b, c, d], t) {
  const mix = axis => (1 - t) ** 3 * a[axis] + 3 * (1 - t) ** 2 * t * b[axis] + 3 * (1 - t) * t ** 2 * c[axis] + t ** 3 * d[axis];
  return [mix(0), mix(1)];
}
function layoutDiagram(spec) {
  const { width, line, gap, badge, band: bandSpace } = diagramSize, problems = [], nodes = new Map();
  const bands = (spec.bands || []).map(entry => ({ ...entry }));
  let y = 4;
  spec.rows.forEach((row, rowIndex) => {
    const columns = diagramColumns[row.length];
    if (!columns) { problems.push(`Row ${rowIndex + 1} must have 1 to 3 cells`); return; }
    if (rowIndex) y += gap;
    for (const band of bands) if (band.from === rowIndex) { y += rowIndex ? bandSpace : bandSpace + 4; band.top = y - bandSpace - 6; }
    const cells = row.map((id, column) => {
      if (!id) return null;
      const node = spec.nodes[id];
      if (!node) { problems.push(`Row ${rowIndex + 1} uses "${id}", which is not in nodes`); return null; }
      if (nodes.has(id)) problems.push(`"${id}" is placed twice`);
      if (!diagramKinds.includes(node.kind)) problems.push(`"${id}" has an unknown kind "${node.kind}"`);
      const room = columns.width - (node.kind === 'user' || node.kind === 'queue' ? 18 : 10), lines = wrapLabel(node.label, room);
      if (lines.length > 3 || lines.some(text => diagramTextWidth(text) > room)) problems.push(`Label "${node.label}" is too long for a row of ${row.length}`);
      return { id, kind: node.kind, lines, x: columns.centers[column], w: columns.width, row: rowIndex, column };
    });
    const height = Math.max(50, ...cells.filter(Boolean).map(cell => cell.lines.length * line + 18));
    for (const cell of cells) if (cell) nodes.set(cell.id, { ...cell, y: y + height / 2, h: height });
    y += height;
    for (const band of bands) if (band.to === rowIndex) { band.bottom = y + 10; y += 8; }
  });
  for (const id of Object.keys(spec.nodes)) if (!nodes.has(id)) problems.push(`"${id}" is not placed in any row`);
  for (const band of bands) if (!(band.bottom > band.top)) problems.push(`Band "${band.label}" needs a valid from and to row`);

  // Arrows that share one side of a box spread out along it.
  const sides = new Map(), edges = [];
  for (const [from, to, step, style] of spec.edges) {
    const a = nodes.get(from), b = nodes.get(to);
    if (!a || !b) { problems.push(`Arrow ${from} to ${to} uses a box that is not placed`); continue; }
    if (style && style !== 'later') problems.push(`Arrow ${from} to ${to} has an unknown style "${style}"`);
    const flat = a.row === b.row, forward = flat ? b.x > a.x : b.row > a.row;
    const edge = { from, to, step, later: style === 'later', a, b, flat, forward };
    if (flat && [...nodes.values()].some(node => node.row === a.row && node.x > Math.min(a.x, b.x) && node.x < Math.max(a.x, b.x))) problems.push(`Arrow ${from} to ${to} passes through a box in the same row`);
    edges.push(edge);
    for (const [end, node, other, side] of [['start', a, b, forward ? 'after' : 'before'], ['end', b, a, forward ? 'before' : 'after']]) {
      const key = `${node.id} ${flat ? 'flat' : 'down'} ${side}`;
      if (!sides.has(key)) sides.set(key, []);
      sides.get(key).push({ edge, end, order: flat ? 0 : other.x, node, side });
    }
  }
  for (const group of sides.values()) {
    group.sort((one, two) => one.order - two.order || edges.indexOf(one.edge) - edges.indexOf(two.edge));
    group.forEach(({ edge, end, node, side }, i) => {
      const direction = side === 'after' ? 1 : -1, room = edge.flat ? node.h - 26 : node.w - 36;
      const shift = (i - (group.length - 1) / 2) * Math.min(edge.flat ? 20 : 26, room / Math.max(1, group.length - 1));
      edge[end] = edge.flat ? [node.x + direction * node.w / 2, node.y + shift] : [node.x + shift, node.y + direction * node.h / 2];
    });
  }
  const boxes = [...nodes.values()], inside = (point, node, margin) => Math.abs(point[0] - node.x) < node.w / 2 + margin && Math.abs(point[1] - node.y) < node.h / 2 + margin;
  for (const edge of edges) {
    const direction = edge.forward ? 1 : -1, { start, end } = edge;
    if (edge.flat) { edge.end = [end[0], start[1]]; edge.curve = [start, start, edge.end, edge.end]; }
    else { const pull = Math.max(22, Math.abs(end[1] - start[1]) * .45) * direction; edge.curve = [start, [start[0], start[1] + pull], [end[0], end[1] - pull], end]; }
    edge.points = Array.from({ length: 41 }, (_, i) => curvePoint(edge.curve, i / 40));
    const crossed = boxes.find(node => node !== edge.a && node !== edge.b && edge.points.some(point => inside(point, node, 3)));
    if (crossed) problems.push(`Arrow ${edge.from} to ${edge.to} passes through "${crossed.id}"`);
  }
  const badges = [];
  for (const edge of edges.filter(entry => entry.step)) {
    const clashes = point => badges.filter(other => Math.hypot(other[0] - point[0], other[1] - point[1]) < badge * 2 + 1).length * 4
      + boxes.filter(node => inside(point, node, badge - 1)).length * 4
      + edges.filter(other => other !== edge && other.points.some(spot => Math.hypot(spot[0] - point[0], spot[1] - point[1]) < badge - 1)).length;
    const options = edge.flat ? [-1, 1].map(side => [(edge.start[0] + edge.end[0]) / 2, edge.start[1] + side * (badge + 4)]) : [.5, .42, .58, .34, .66, .27, .73].map(t => curvePoint(edge.curve, t));
    const best = options.reduce((one, two) => clashes(two) < clashes(one) ? two : one);
    if (clashes(best)) problems.push(`There is no clear space for number ${edge.step} on the arrow ${edge.from} to ${edge.to}`);
    edge.badge = best; badges.push(best);
  }
  for (const band of bands.filter(entry => entry.bottom > entry.top)) {
    const labelWidth = diagramTextWidth(band.label, 13) + 12, middle = band.top + 14;
    const free = left => !edges.some(edge => edge.points.some(([px, py]) => Math.abs(py - middle) < 11 && px > left - 4 && px < left + labelWidth + 4)) && !badges.some(([px, py]) => Math.abs(py - middle) < 20 && px > left - 12 && px < left + labelWidth + 12);
    const spots = [8, width - 8 - labelWidth, (width - labelWidth) / 2].filter(left => left >= 0);
    band.left = spots.find(free) ?? spots[0]; band.middle = middle;
    if (!spots.some(free)) problems.push(`There is no clear space for the band label "${band.label}"`);
  }
  return { width, height: Math.ceil(y + 4), nodes: boxes, edges, bands, problems };
}
function diagramShape({ kind, x, y, w, h }) {
  const left = x - w / 2, top = y - h / 2, right = left + w, bottom = top + h;
  if (kind === 'data') return `<path d="M${left} ${top + 7}v${h - 14}c0 9 ${w} 9 ${w} 0v${14 - h}"/><ellipse cx="${x}" cy="${top + 7}" rx="${w / 2}" ry="6.5"/>`;
  if (kind === 'queue') return `<path d="M${right - 7} ${top}h${14 - w}c-9 0 -9 ${h} 0 ${h}h${w - 14}"/><ellipse cx="${right - 7}" cy="${y}" rx="6.5" ry="${h / 2}"/>`;
  if (kind === 'ai') return `<path d="M${left + 11} ${top}H${right - 11}L${right} ${top + 11}V${bottom - 11}L${right - 11} ${bottom}H${left + 11}L${left} ${bottom - 11}V${top + 11}Z"/>`;
  const box = (inset, radius) => `<rect x="${left + inset}" y="${top + inset}" width="${w - inset * 2}" height="${h - inset * 2}" rx="${radius}"/>`;
  return kind === 'user' ? box(0, h / 2) : kind === 'cache' ? box(0, 10) + box(4, 7) : box(0, 10);
}
function diagramSVG(spec, label) {
  const { width, height, nodes, edges, bands } = layoutDiagram(spec), { line, badge } = diagramSize;
  const clean = value => String(value).replace(/[&<>"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);
  const round = value => Math.round(value * 10) / 10, at = point => point.map(round).join(' ');
  const arrow = ({ curve, end, flat, forward, later }) => {
    const [dx, dy] = flat ? [forward ? 1 : -1, 0] : [0, forward ? 1 : -1], tail = [end[0] - dx * 7, end[1] - dy * 7];
    const wing = side => at([end[0] - dx * 9 + dy * side * 5, end[1] - dy * 9 + dx * side * 5]);
    return `<path class="d-line${later ? ' d-later' : ''}" d="M${at(curve[0])}C${at(curve[1])} ${at(curve[2])} ${at(tail)}"/><path class="d-head" d="M${at(end)}L${wing(1)}L${wing(-1)}Z"/>`;
  };
  return `<svg class="diagram-art" viewBox="0 0 ${width} ${height}" role="img" aria-label="${clean(label)}">
    ${bands.map(band => `<rect class="d-band" x="1" y="${band.top}" width="${width - 2}" height="${band.bottom - band.top}" rx="12"/>`).join('')}
    ${edges.map(arrow).join('')}
    ${bands.map(band => `<text class="d-band-label" x="${round(band.left + 6)}" y="${band.middle + 5}">${clean(band.label)}</text>`).join('')}
    ${nodes.map(node => { const x = node.x - (node.kind === 'queue' ? 3 : 0), y = node.y + (node.kind === 'data' ? 5 : 0) - (node.lines.length - 1) * line / 2 + 5; return `<g class="d-node d-${node.kind}">${diagramShape(node)}<text text-anchor="middle">${node.lines.map((text, i) => `<tspan x="${x}" y="${y + i * line}">${clean(text)}</tspan>`).join('')}</text></g>`; }).join('')}
    ${edges.filter(edge => edge.badge).map(edge => `<g class="d-step"><circle cx="${round(edge.badge[0])}" cy="${round(edge.badge[1])}" r="${badge}"/><text text-anchor="middle" x="${round(edge.badge[0])}" y="${round(edge.badge[1]) + 4.5}">${edge.step}</text></g>`).join('')}
  </svg>`;
}
if (typeof module !== 'undefined') module.exports = { layoutDiagram, diagramSVG };
