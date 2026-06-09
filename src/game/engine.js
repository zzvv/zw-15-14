import { Vec, raySegmentIntersect, reflect, Color } from './utils.js';

const MAX_DEPTH = 24;
const BOUNDS_MARGIN = 20;

function getBoundaryPoint(origin, dir, bounds) {
  let tMin = Infinity;
  const candidates = [
    { t: (bounds.x - origin.x) / dir.x, axis: 'x' },
    { t: (bounds.x + bounds.w - origin.x) / dir.x, axis: 'x' },
    { t: (bounds.y - origin.y) / dir.y, axis: 'y' },
    { t: (bounds.y + bounds.h - origin.y) / dir.y, axis: 'y' },
  ];
  for (const c of candidates) {
    if (c.t > 1e-6 && c.t < tMin) {
      const pt = Vec.add(origin, Vec.scale(dir, c.t));
      if (pt.x >= bounds.x - 1 && pt.x <= bounds.x + bounds.w + 1 &&
          pt.y >= bounds.y - 1 && pt.y <= bounds.y + bounds.h + 1) {
        tMin = c.t;
      }
    }
  }
  if (tMin === Infinity) {
    return Vec.add(origin, Vec.scale(dir, 2000));
  }
  return Vec.add(origin, Vec.scale(dir, tMin));
}

function circleRayIntersect(ro, rd, center, radius) {
  const oc = Vec.sub(ro, center);
  const a = Vec.dot(rd, rd);
  const b = 2 * Vec.dot(oc, rd);
  const c = Vec.dot(oc, oc) - radius * radius;
  const disc = b * b - 4 * a * c;
  if (disc < 0) return null;
  const sqrtDisc = Math.sqrt(disc);
  const t1 = (-b - sqrtDisc) / (2 * a);
  const t2 = (-b + sqrtDisc) / (2 * a);
  const t = t1 > 1e-6 ? t1 : (t2 > 1e-6 ? t2 : null);
  if (t === null) return null;
  const point = Vec.add(ro, Vec.scale(rd, t));
  const normal = Vec.normalize(Vec.sub(point, center));
  return { t, point, normal };
}

function getObjectSegments(obj) {
  switch (obj.type) {
    case 'mirror':
    case 'wall':
    case 'splitter':
    case 'filter': {
      const halfLen = obj.length ? obj.length / 2 : 40;
      const dir = Vec.fromAngle(obj.angle);
      const perp = Vec.perpendicular(dir);
      const c = { x: obj.x, y: obj.y };
      return [{
        p1: Vec.add(c, Vec.scale(dir, -halfLen)),
        p2: Vec.add(c, Vec.scale(dir, halfLen)),
        obj,
      }];
    }
    case 'prism': {
      const c = { x: obj.x, y: obj.y };
      const r = obj.size || 35;
      const a1 = obj.angle;
      const a2 = a1 + (2 * Math.PI / 3);
      const a3 = a1 + (4 * Math.PI / 3);
      const v1 = Vec.add(c, Vec.scale(Vec.fromAngle(a1), r));
      const v2 = Vec.add(c, Vec.scale(Vec.fromAngle(a2), r));
      const v3 = Vec.add(c, Vec.scale(Vec.fromAngle(a3), r));
      return [
        { p1: v1, p2: v2, obj },
        { p1: v2, p2: v3, obj },
        { p1: v3, p2: v1, obj },
      ];
    }
    default:
      return [];
  }
}

function traceSingleRay(origin, direction, color, allObjects, bounds, excludeId, depth) {
  if (depth > MAX_DEPTH) return [];

  const segments = [];
  const hits = [];

  for (const obj of allObjects) {
    if (excludeId && obj.id === excludeId) continue;

    if (obj.type === 'target') {
      const hit = circleRayIntersect(origin, direction, { x: obj.x, y: obj.y }, obj.radius || 25);
      if (hit) hits.push({ ...hit, object: obj });
      continue;
    }

    if (obj.type === 'portal') {
      const hit = circleRayIntersect(origin, direction, { x: obj.x, y: obj.y }, (obj.radius || 18));
      if (hit) hits.push({ ...hit, object: obj });
      continue;
    }

    const segs = getObjectSegments(obj);
    for (const seg of segs) {
      const hit = raySegmentIntersect(origin, direction, seg.p1, seg.p2);
      if (hit) hits.push({ ...hit, object: obj });
    }
  }

  hits.sort((a, b) => a.t - b.t);

  if (hits.length === 0) {
    const end = getBoundaryPoint(origin, direction, bounds);
    segments.push({ start: origin, end, color, type: 'beam', depth });
    return segments;
  }

  const nearest = hits[0];
  const { point, normal, object: obj } = nearest;

  segments.push({ start: origin, end: point, color, type: 'beam', depth });

  const epsilon = Vec.scale(direction, 0.05);

  switch (obj.type) {
    case 'mirror': {
      const reflDir = reflect(direction, normal);
      segments.push(...traceSingleRay(Vec.add(point, epsilon), reflDir, color, allObjects, bounds, obj.id, depth + 1));
      break;
    }
    case 'wall': {
      break;
    }
    case 'splitter': {
      const perp = Vec.normalize(Vec.perpendicular(normal));
      const dotSide = Vec.dot(direction, perp);
      const sidePerp = dotSide > 0 ? perp : Vec.scale(perp, -1);

      const reflDir = reflect(direction, normal);
      segments.push(...traceSingleRay(Vec.add(point, epsilon), reflDir, color, allObjects, bounds, obj.id, depth + 1));

      const transOrigin = Vec.add(point, Vec.scale(direction, 0.3));
      segments.push(...traceSingleRay(transOrigin, direction, color, allObjects, bounds, obj.id, depth + 1));
      break;
    }
    case 'filter': {
      if (Color.matches(color, obj.filterColor)) {
        const newColor = {
          r: color.r * obj.filterColor.r,
          g: color.g * obj.filterColor.g,
          b: color.b * obj.filterColor.b,
        };
        segments.push(...traceSingleRay(Vec.add(point, epsilon), direction, newColor, allObjects, bounds, obj.id, depth + 1));
      }
      break;
    }
    case 'prism': {
      if (Color.equals(color, Color.WHITE)) {
        const baseAngle = Vec.angle(direction);
        const spread = 0.18; // ~10 degrees
        const prismColors = [Color.RED, Color.GREEN, Color.BLUE];
        const angleOffsets = [-spread, 0, spread];
        for (let i = 0; i < 3; i++) {
          const newDir = Vec.fromAngle(baseAngle + angleOffsets[i]);
          segments.push(...traceSingleRay(Vec.add(point, Vec.scale(newDir, 0.5)), newDir, prismColors[i], allObjects, bounds, obj.id, depth + 1));
        }
      } else {
        const baseAngle = Vec.angle(direction);
        const newDir = Vec.fromAngle(baseAngle + 0.1);
        segments.push(...traceSingleRay(Vec.add(point, Vec.scale(newDir, 0.5)), newDir, color, allObjects, bounds, obj.id, depth + 1));
      }
      break;
    }
    case 'portal': {
      const pair = allObjects.find(o => o.type === 'portal' && o.pairId === obj.pairId && o.id !== obj.id);
      if (pair) {
        const exitPoint = { x: pair.x, y: pair.y };
        segments.push(...traceSingleRay(
          Vec.add(exitPoint, Vec.scale(direction, 2)),
          direction,
          color,
          allObjects,
          bounds,
          null,
          depth + 1
        ));
      }
      break;
    }
    case 'target': {
      obj._hit = true;
      obj._hitColors = obj._hitColors || [];
      obj._hitColors.push(color);
      break;
    }
  }

  return segments;
}

export function simulate(level, placedObjects) {
  const bounds = { x: 0, y: 0, w: level.width, h: level.height };
  const allObjects = [
    ...(level.walls || []),
    ...(level.fixedMirrors || []),
    ...(level.fixedPrisms || []),
    ...(level.fixedSplitters || []),
    ...(level.fixedFilters || []),
    ...(level.fixedPortals || []),
    ...(level.targets || []),
    ...(level.sources || []),
    ...placedObjects,
  ];

  // Reset target state
  for (const obj of allObjects) {
    if (obj.type === 'target') {
      obj._hit = false;
      obj._hitColors = [];
    }
  }

  const allPaths = [];

  for (const src of (level.sources || [])) {
    const origin = { x: src.x, y: src.y };
    const dir = Vec.fromAngle(src.angle);
    const color = Color.fromName(src.color || 'white');
    const paths = traceSingleRay(origin, dir, color, allObjects, bounds, null, 0);
    allPaths.push(...paths);
  }

  const activatedTargets = [];
  for (const obj of allObjects) {
    if (obj.type === 'target' && obj._hit) {
      const mixedColor = obj._hitColors.reduce((acc, c) => ({
        r: Math.min(1, acc.r + c.r),
        g: Math.min(1, acc.g + c.g),
        b: Math.min(1, acc.b + c.b),
      }), { r: 0, g: 0, b: 0 });

      const req = Color.fromName(obj.requiredColor || 'white');
      if (Color.matches(mixedColor, req)) {
        activatedTargets.push(obj.id);
      }
    }
  }

  return { paths: allPaths, activatedTargets };
}
