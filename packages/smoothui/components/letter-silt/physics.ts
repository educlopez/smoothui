export interface GlyphBody {
  angle: number;
  id: number;
  mark: string;
  oldX: number;
  oldY: number;
  radius: number;
  x: number;
  y: number;
}

const cell = 12;

export function settleLetters(
  bodies: GlyphBody[],
  width: number,
  floor: number,
) {
  let activity = 0;
  for (const body of bodies) {
    const vx = (body.x - body.oldX) * 0.91;
    const vy = (body.y - body.oldY) * 0.96;
    body.oldX = body.x;
    body.oldY = body.y;
    body.x += vx + (body.y < floor - 58 ? (width * 0.53 - body.x) * 0.0035 : 0);
    body.y += vy + 0.38;
    body.angle += vx * 0.049;
    activity = Math.max(activity, Math.abs(vx) + Math.abs(vy));
  }
  for (let iteration = 0; iteration < 4; iteration++) {
    const boxes = new Map<number, GlyphBody[]>();
    for (const body of bodies) {
      body.x = Math.min(width - 9, Math.max(9, body.x));
      body.y = Math.min(floor - body.radius, body.y);
      if (body.y >= floor - body.radius - 0.1) {
        body.oldX += (body.x - body.oldX) * 0.25;
        body.oldY = body.y;
      }
      const bx = Math.floor(body.x / cell);
      const by = Math.floor(body.y / cell);
      for (let y = by - 1; y <= by + 1; y++) {
        for (let x = bx - 1; x <= bx + 1; x++) {
          const bucket = boxes.get(y * 1024 + x);
          if (!bucket) {
            continue;
          }
          for (const other of bucket) {
            const dx = body.x - other.x;
            const dy = body.y - other.y;
            const distance = Math.hypot(dx, dy) || 0.01;
            const overlap = body.radius + other.radius - distance;
            if (overlap <= 0) {
              continue;
            }
            const step = (overlap * 0.45) / distance;
            const moveX = dx * step;
            const moveY = dy * step;
            body.x += moveX;
            body.y += moveY;
            other.x -= moveX;
            other.y -= moveY;
            if (other.y > floor - other.radius) {
              other.y = floor - other.radius;
            }
          }
        }
      }
      const key = by * 1024 + bx;
      const bucket = boxes.get(key);
      if (bucket) {
        bucket.push(body);
      } else {
        boxes.set(key, [body]);
      }
    }
  }
  return activity;
}
