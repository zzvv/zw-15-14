// 向量数学工具库

export const Vec = {
  add: (a, b) => ({ x: a.x + b.x, y: a.y + b.y }),
  sub: (a, b) => ({ x: a.x - b.x, y: a.y - b.y }),
  scale: (v, s) => ({ x: v.x * s, y: v.y * s }),
  dot: (a, b) => a.x * b.x + a.y * b.y,
  cross: (a, b) => a.x * b.y - a.y * b.x,
  length: (v) => Math.sqrt(v.x * v.x + v.y * v.y),
  normalize: (v) => {
    const len = Math.sqrt(v.x * v.x + v.y * v.y);
    return len < 1e-9 ? { x: 0, y: 0 } : { x: v.x / len, y: v.y / len };
  },
  distance: (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2),
  rotate: (v, angle) => {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return { x: v.x * cos - v.y * sin, y: v.x * sin + v.y * cos };
  },
  angle: (v) => Math.atan2(v.y, v.x),
  fromAngle: (angle) => ({ x: Math.cos(angle), y: Math.sin(angle) }),
  perpendicular: (v) => ({ x: -v.y, y: v.x }),
  lerp: (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }),
};

/**
 * 射线与线段相交检测
 * @param {Object} ro - 射线原点 {x, y}
 * @param {Object} rd - 射线方向（单位向量）{x, y}
 * @param {Object} a - 线段起点 {x, y}
 * @param {Object} b - 线段终点 {x, y}
 * @returns {Object|null} - { t, point, normal } 或 null
 */
export function raySegmentIntersect(ro, rd, a, b) {
  const ab = Vec.sub(b, a);
  const ao = Vec.sub(ro, a);

  const denom = Vec.cross(rd, ab);
  if (Math.abs(denom) < 1e-9) return null; // 平行

  const t = Vec.cross(ao, ab) / denom;
  const u = Vec.cross(ao, rd) / denom;

  if (t < 1e-6 || u < -1e-6 || u > 1.0 + 1e-6) return null;

  const point = Vec.add(ro, Vec.scale(rd, t));

  // 法向量：垂直于线段方向，指向射线来的方向
  let normal = Vec.normalize(Vec.perpendicular(ab));
  if (Vec.dot(rd, normal) > 0) {
    normal = Vec.scale(normal, -1);
  }

  return { t, point, normal, u };
}

/**
 * 反射方向计算
 * r = d - 2(d·n)n
 */
export function reflect(dir, normal) {
  const d = Vec.normalize(dir);
  const n = Vec.normalize(normal);
  const dot = Vec.dot(d, n);
  return Vec.normalize(Vec.sub(d, Vec.scale(n, 2 * dot)));
}

/**
 * 折射方向计算（简化版，假设棱镜折射率固定）
 */
export function refract(dir, normal, n1, n2) {
  const d = Vec.normalize(dir);
  const n = Vec.normalize(normal);
  const eta = n1 / n2;
  const cosI = -Vec.dot(d, n);
  const sinT2 = eta * eta * (1 - cosI * cosI);
  if (sinT2 > 1) return null; // 全反射
  const cosT = Math.sqrt(1 - sinT2);
  return Vec.normalize(Vec.add(Vec.scale(d, eta), Vec.scale(n, eta * cosI - cosT)));
}

/**
 * 线段与线段相交（用于边界检测等）
 */
export function segmentSegmentIntersect(a1, a2, b1, b2) {
  const d1 = Vec.sub(a2, a1);
  const d2 = Vec.sub(b2, b1);
  const denom = Vec.cross(d1, d2);
  if (Math.abs(denom) < 1e-9) return null;

  const diff = Vec.sub(b1, a1);
  const t = Vec.cross(diff, d2) / denom;
  const u = Vec.cross(diff, d1) / denom;

  if (t < -1e-6 || t > 1 + 1e-6 || u < -1e-6 || u > 1 + 1e-6) return null;

  return Vec.add(a1, Vec.scale(d1, t));
}

/**
 * 点是否在线段上
 */
export function pointOnSegment(p, a, b, epsilon = 1) {
  const ap = Vec.sub(p, a);
  const ab = Vec.sub(b, a);
  const dot = Vec.dot(ap, ab);
  const lenSq = Vec.dot(ab, ab);
  if (dot < -epsilon || dot > lenSq + epsilon) return false;
  const cross = Math.abs(Vec.cross(ap, ab));
  return cross < epsilon * Vec.length(ab);
}

/**
 * 颜色工具
 */
export const Color = {
  WHITE: { r: 1, g: 1, b: 1, hex: '#ffffff' },
  RED: { r: 1, g: 0, b: 0, hex: '#ff3b30' },
  GREEN: { r: 0, g: 1, b: 0, hex: '#34c759' },
  BLUE: { r: 0, g: 0, b: 1, hex: '#007aff' },
  YELLOW: { r: 1, g: 1, b: 0, hex: '#ffcc00' },
  CYAN: { r: 0, g: 1, b: 1, hex: '#5ac8fa' },
  MAGENTA: { r: 1, g: 0, b: 1, hex: '#ff2d55' },

  toHex: (c) => {
    const ri = Math.round(c.r * 255);
    const gi = Math.round(c.g * 255);
    const bi = Math.round(c.b * 255);
    return `#${ri.toString(16).padStart(2,'0')}${gi.toString(16).padStart(2,'0')}${bi.toString(16).padStart(2,'0')}`;
  },

  toRgba: (c, alpha = 1) => {
    const ri = Math.round(c.r * 255);
    const gi = Math.round(c.g * 255);
    const bi = Math.round(c.b * 255);
    return `rgba(${ri},${gi},${bi},${alpha})`;
  },

  mix: (a, b, t) => ({
    r: Math.min(1, a.r + b.r),
    g: Math.min(1, a.g + b.g),
    b: Math.min(1, a.b + b.b),
  }),

  equals: (a, b, eps = 0.1) =>
    Math.abs(a.r - b.r) < eps && Math.abs(a.g - b.g) < eps && Math.abs(a.b - b.b) < eps,

  matches: (beamColor, requiredColor) => {
    // requiredColor 为白色时接受任何颜色
    if (Color.equals(requiredColor, Color.WHITE)) return true;
    // 否则 beamColor 必须包含 requiredColor 的所有分量
    return beamColor.r >= requiredColor.r - 0.1 &&
           beamColor.g >= requiredColor.g - 0.1 &&
           beamColor.b >= requiredColor.b - 0.1;
  },

  fromName: (name) => {
    const map = {
      white: Color.WHITE, red: Color.RED, green: Color.GREEN,
      blue: Color.BLUE, yellow: Color.YELLOW, cyan: Color.CYAN, magenta: Color.MAGENTA
    };
    return map[name] || Color.WHITE;
  }
};

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function degToRad(d) {
  return d * Math.PI / 180;
}

export function radToDeg(r) {
  return r * 180 / Math.PI;
}
