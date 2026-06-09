import { Vec, Color, degToRad } from './utils.js';

function drawGrid(ctx, w, h, gridSize = 40) {
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= w; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
}

function drawSource(ctx, src) {
  const { x, y } = src;
  const dir = Vec.fromAngle(src.angle);
  const color = Color.fromName(src.color || 'white');
  const hex = Color.toHex(color);

  // Glow
  ctx.shadowColor = hex;
  ctx.shadowBlur = 20;

  // Body
  ctx.fillStyle = '#2a2a3e';
  ctx.beginPath();
  ctx.arc(x, y, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = hex;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Emitter dot
  ctx.fillStyle = hex;
  ctx.beginPath();
  ctx.arc(x, y, 6, 0, Math.PI * 2);
  ctx.fill();

  // Direction indicator
  ctx.strokeStyle = hex;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + dir.x * 28, y + dir.y * 28);
  ctx.stroke();

  ctx.shadowBlur = 0;
}

function drawTarget(ctx, target, isActivated, time) {
  const { x, y } = target;
  const r = target.radius || 25;
  const reqColor = Color.fromName(target.requiredColor || 'white');
  const hex = Color.toHex(reqColor);

  ctx.save();
  if (isActivated) {
    ctx.shadowColor = hex;
    ctx.shadowBlur = 25 + Math.sin(time * 4) * 5;
  } else {
    ctx.shadowColor = hex;
    ctx.shadowBlur = 8;
  }

  // Outer ring
  ctx.strokeStyle = hex;
  ctx.lineWidth = isActivated ? 4 : 2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();

  // Inner fill
  ctx.fillStyle = isActivated ? Color.toRgba(reqColor, 0.35) : 'rgba(255,255,255,0.05)';
  ctx.beginPath();
  ctx.arc(x, y, r - 4, 0, Math.PI * 2);
  ctx.fill();

  // Icon
  ctx.fillStyle = hex;
  ctx.font = `${isActivated ? 'bold ' : ''}14px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isActivated ? 'OK' : '?', x, y);

  // Activation burst
  if (isActivated) {
    const burstR = r + 6 + Math.sin(time * 6) * 4;
    ctx.strokeStyle = Color.toRgba(reqColor, 0.3);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, burstR, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawWall(ctx, wall) {
  const { p1, p2 } = wall;
  ctx.strokeStyle = '#555566';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.stroke();

  // Inner darker line
  ctx.strokeStyle = '#333344';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.stroke();
}

function drawMirror(ctx, mirror, isSelected) {
  const c = { x: mirror.x, y: mirror.y };
  const halfLen = mirror.length ? mirror.length / 2 : 40;
  const dir = Vec.fromAngle(mirror.angle);
  const p1 = Vec.add(c, Vec.scale(dir, -halfLen));
  const p2 = Vec.add(c, Vec.scale(dir, halfLen));

  // Glow if selected
  if (isSelected) {
    ctx.shadowColor = '#5ac8fa';
    ctx.shadowBlur = 12;
  }

  // Mirror backing
  ctx.strokeStyle = '#888899';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.stroke();

  // Reflective surface
  ctx.strokeStyle = '#c0c0d0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.stroke();

  // Tick marks
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 1;
  const perp = Vec.perpendicular(dir);
  for (let i = -2; i <= 2; i++) {
    const t = i / 2;
    const pt = Vec.lerp(p1, p2, (t + 1) / 2);
    ctx.beginPath();
    ctx.moveTo(pt.x + perp.x * 3, pt.y + perp.y * 3);
    ctx.lineTo(pt.x - perp.x * 3, pt.y - perp.y * 3);
    ctx.stroke();
  }

  // Selection handle
  if (isSelected) {
    ctx.fillStyle = '#5ac8fa';
    ctx.beginPath();
    ctx.arc(c.x, c.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.shadowBlur = 0;
}

function drawPrism(ctx, prism, isSelected) {
  const c = { x: prism.x, y: prism.y };
  const r = prism.size || 35;
  const a1 = prism.angle;
  const a2 = a1 + (2 * Math.PI / 3);
  const a3 = a1 + (4 * Math.PI / 3);
  const v1 = Vec.add(c, Vec.scale(Vec.fromAngle(a1), r));
  const v2 = Vec.add(c, Vec.scale(Vec.fromAngle(a2), r));
  const v3 = Vec.add(c, Vec.scale(Vec.fromAngle(a3), r));

  if (isSelected) {
    ctx.shadowColor = '#ff2d55';
    ctx.shadowBlur = 12;
  }

  // Glass body
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(v1.x, v1.y);
  ctx.lineTo(v2.x, v2.y);
  ctx.lineTo(v3.x, v3.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rainbow hint inside
  const gradient = ctx.createLinearGradient(v1.x, v1.y, v3.x, v3.y);
  gradient.addColorStop(0, 'rgba(255,59,48,0.15)');
  gradient.addColorStop(0.5, 'rgba(52,199,89,0.15)');
  gradient.addColorStop(1, 'rgba(0,122,255,0.15)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(v1.x, v1.y);
  ctx.lineTo(v2.x, v2.y);
  ctx.lineTo(v3.x, v3.y);
  ctx.closePath();
  ctx.fill();

  if (isSelected) {
    ctx.fillStyle = '#ff2d55';
    ctx.beginPath();
    ctx.arc(c.x, c.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.shadowBlur = 0;
}

function drawSplitter(ctx, splitter, isSelected) {
  const c = { x: splitter.x, y: splitter.y };
  const halfLen = splitter.length ? splitter.length / 2 : 40;
  const dir = Vec.fromAngle(splitter.angle);
  const p1 = Vec.add(c, Vec.scale(dir, -halfLen));
  const p2 = Vec.add(c, Vec.scale(dir, halfLen));

  if (isSelected) {
    ctx.shadowColor = '#ffcc00';
    ctx.shadowBlur = 12;
  }

  ctx.strokeStyle = 'rgba(255,204,0,0.6)';
  ctx.lineWidth = 4;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.stroke();
  ctx.setLineDash([]);

  // Arrow markers
  ctx.fillStyle = 'rgba(255,204,0,0.8)';
  ctx.font = '10px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('↗', c.x, c.y);

  if (isSelected) {
    ctx.fillStyle = '#ffcc00';
    ctx.beginPath();
    ctx.arc(c.x, c.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.shadowBlur = 0;
}

function drawFilter(ctx, filter, isSelected) {
  const c = { x: filter.x, y: filter.y };
  const halfLen = filter.length ? filter.length / 2 : 40;
  const dir = Vec.fromAngle(filter.angle);
  const p1 = Vec.add(c, Vec.scale(dir, -halfLen));
  const p2 = Vec.add(c, Vec.scale(dir, halfLen));
  const fColor = Color.fromName(filter.filterColor || 'white');
  const hex = Color.toHex(fColor);

  if (isSelected) {
    ctx.shadowColor = hex;
    ctx.shadowBlur = 12;
  }

  ctx.strokeStyle = hex;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.stroke();

  // Glass effect
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.stroke();

  // Label
  ctx.fillStyle = hex;
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const labels = { white: 'W', red: 'R', green: 'G', blue: 'B', yellow: 'Y', cyan: 'C', magenta: 'M' };
  ctx.fillText(labels[filter.filterColor] || 'F', c.x, c.y);

  if (isSelected) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(c.x, c.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.shadowBlur = 0;
}

function drawPortal(ctx, portal, isSelected, time) {
  const { x, y } = portal;
  const r = portal.radius || 18;
  const colors = ['#ff3b30', '#34c759', '#007aff', '#ffcc00'];
  const color = colors[(portal.pairId || 0) % colors.length];

  if (isSelected) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 15;
  }

  // Rotating ring
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 1.5 + (portal.pairId || 0));

  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 1.5);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, r - 5, Math.PI * 0.5, Math.PI * 2);
  ctx.stroke();

  ctx.restore();

  // Inner glow
  ctx.fillStyle = Color.toRgba(Color.fromName('white'), 0.1);
  ctx.beginPath();
  ctx.arc(x, y, r - 3, 0, Math.PI * 2);
  ctx.fill();

  if (isSelected) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.shadowBlur = 0;
}

function drawBeam(ctx, path, time) {
  if (!path || path.length === 0) return;

  const hex = Color.toHex(path[0].color);
  const alpha = Math.max(0.2, 0.9 - (path[0].depth || 0) * 0.08);

  // Glow layer
  ctx.shadowColor = hex;
  ctx.shadowBlur = 12;
  ctx.strokeStyle = Color.toRgba(path[0].color, alpha * 0.5);
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(path[0].start.x, path[0].start.y);
  for (const seg of path) {
    ctx.lineTo(seg.end.x, seg.end.y);
  }
  ctx.stroke();

  // Core beam
  ctx.shadowBlur = 4;
  ctx.strokeStyle = Color.toRgba(path[0].color, alpha);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(path[0].start.x, path[0].start.y);
  for (const seg of path) {
    ctx.lineTo(seg.end.x, seg.end.y);
  }
  ctx.stroke();

  // Traveling dot
  const totalLen = path.reduce((sum, seg) => sum + Vec.distance(seg.start, seg.end), 0);
  const speed = 200; // px/s
  const dist = (time * speed) % (totalLen + 50);
  let accum = 0;
  for (const seg of path) {
    const segLen = Vec.distance(seg.start, seg.end);
    if (accum + segLen >= dist) {
      const t = (dist - accum) / segLen;
      const pt = Vec.lerp(seg.start, seg.end, t);
      ctx.fillStyle = Color.toRgba(path[0].color, 0.9);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    accum += segLen;
  }

  ctx.shadowBlur = 0;
}

export function renderGame(ctx, level, placedObjects, rayPaths, selectedId, time) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;

  // Clear
  ctx.fillStyle = '#0f0f1a';
  ctx.fillRect(0, 0, w, h);

  drawGrid(ctx, w, h);

  // Group ray paths by source/branch for drawing
  const groupedPaths = [];
  let currentGroup = [];
  for (const seg of rayPaths) {
    if (currentGroup.length === 0 || Vec.distance(currentGroup[currentGroup.length - 1].end, seg.start) < 1) {
      currentGroup.push(seg);
    } else {
      groupedPaths.push(currentGroup);
      currentGroup = [seg];
    }
  }
  if (currentGroup.length > 0) groupedPaths.push(currentGroup);

  // Draw beams (behind objects)
  for (const group of groupedPaths) {
    drawBeam(ctx, group, time);
  }

  // Draw fixed objects
  for (const wall of (level.walls || [])) drawWall(ctx, wall);
  for (const p of (level.fixedPortals || [])) drawPortal(ctx, p, false, time);
  for (const m of (level.fixedMirrors || [])) drawMirror(ctx, m, false);
  for (const p of (level.fixedPrisms || [])) drawPrism(ctx, p, false);
  for (const s of (level.fixedSplitters || [])) drawSplitter(ctx, s, false);
  for (const f of (level.fixedFilters || [])) drawFilter(ctx, f, false);

  // Draw placed objects
  for (const obj of placedObjects) {
    const isSel = obj.id === selectedId;
    switch (obj.type) {
      case 'mirror': drawMirror(ctx, obj, isSel); break;
      case 'prism': drawPrism(ctx, obj, isSel); break;
      case 'splitter': drawSplitter(ctx, obj, isSel); break;
      case 'filter': drawFilter(ctx, obj, isSel); break;
      case 'portal': drawPortal(ctx, obj, isSel, time); break;
    }
  }

  // Draw sources and targets on top
  for (const src of (level.sources || [])) drawSource(ctx, src);
  for (const t of (level.targets || [])) {
    const activated = t._hit && Color.matches(
      (t._hitColors || []).reduce((acc, c) => ({ r: Math.min(1, acc.r + c.r), g: Math.min(1, acc.g + c.g), b: Math.min(1, acc.b + c.b) }), { r: 0, g: 0, b: 0 }),
      Color.fromName(t.requiredColor || 'white')
    );
    drawTarget(ctx, t, activated, time);
  }

  // Selection highlight box
  if (selectedId) {
    const allObjs = [
      ...(level.fixedMirrors || []),
      ...(level.fixedPrisms || []),
      ...(level.fixedSplitters || []),
      ...(level.fixedFilters || []),
      ...(level.fixedPortals || []),
      ...placedObjects,
    ];
    const sel = allObjs.find(o => o.id === selectedId);
    if (sel) {
      ctx.strokeStyle = '#5ac8fa';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(sel.x - 30, sel.y - 30, 60, 60);
      ctx.setLineDash([]);
    }
  }
}
