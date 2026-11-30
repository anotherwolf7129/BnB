import {
  CHAR_HALF,
  COMMIT_EPSILON,
  JET_HIT_SHARE_LOWER,
  JET_HIT_SHARE_SIDE,
  JET_HIT_SHARE_UPPER,
  GRID_COLS,
  GRID_ROWS,
  TILE,
  WORLD_H,
  WORLD_W,
  tileCenterX,
  tileCenterY,
} from './constants.js';
import type { Vec2 } from './types.js';

export type SolidFn = (c: number, r: number) => boolean;

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function tileOf(x: number, y: number): { c: number; r: number } {
  return {
    c: clamp(Math.floor(x / TILE), 0, GRID_COLS - 1),
    r: clamp(Math.floor(y / TILE), 0, GRID_ROWS - 1),
  };
}

/** Axis-aligned overlap test between two square entities. */
export function overlaps(a: Vec2, b: Vec2, half: number): boolean {
  return Math.abs(a.x - b.x) < half * 2 && Math.abs(a.y - b.y) < half * 2;
}

/**
 * Does a character box centred at `pos` still intersect the tile whose centre
 * is `tileCenter`? This is a wider test than `overlaps`, and it has to be:
 * a balloon becomes solid again only once the character's *box* has cleared
 * its tile, not merely once their centres are apart. Using the narrower test
 * wedges a character inside the balloon they just placed.
 */
export function boxOverlapsTile(pos: Vec2, tileCenter: Vec2, half = CHAR_HALF): boolean {
  return (
    Math.abs(pos.x - tileCenter.x) < TILE / 2 + half &&
    Math.abs(pos.y - tileCenter.y) < TILE / 2 + half
  );
}

/** Does a character box centred at (x,y) intersect any solid tile? */
export function boxBlocked(x: number, y: number, solid: SolidFn, half = CHAR_HALF): boolean {
  if (x - half < 0 || y - half < 0 || x + half > WORLD_W || y + half > WORLD_H) return true;
  const c0 = Math.floor((x - half) / TILE);
  const c1 = Math.floor((x + half) / TILE);
  const r0 = Math.floor((y - half) / TILE);
  const r1 = Math.floor((y + half) / TILE);
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      if (solid(c, r)) return true;
    }
  }
  return false;
}

/**
 * The first solid tile along the leading edge of a box at (x, y) moving in
 * (sx, sy). This has to be sampled at the *attempted* position, not the
 * current one, or a character stopped just short of a wall reports its own
 * tile as the blocker — which quietly breaks pushing and kicking.
 */
function leadingSolid(
  x: number,
  y: number,
  sx: number,
  sy: number,
  solid: SolidFn,
  half: number,
): { c: number; r: number } | null {
  // The tile directly ahead of the one the centre is in, so a character
  // stopped at their lane centre still reports what is blocking them.
  if (sx !== 0) {
    const c = Math.floor(x / TILE) + Math.sign(sx);
    const r0 = Math.floor((y - half) / TILE);
    const r1 = Math.floor((y + half) / TILE);
    for (let r = r0; r <= r1; r++) if (solid(c, r)) return { c, r };
  }
  if (sy !== 0) {
    const r = Math.floor(y / TILE) + Math.sign(sy);
    const c0 = Math.floor((x - half) / TILE);
    const c1 = Math.floor((x + half) / TILE);
    for (let c = c0; c <= c1; c++) if (solid(c, r)) return { c, r };
  }
  return null;
}

/**
 * Is the tile directly ahead of the character's own tile solid, within the
 * rows (or columns) their body spans? In the original you cannot lean into
 * a blocked tile at all: walking at a block stops you dead at your own
 * tile's centre, not with your body pressed up against it.
 */
function aheadSolid(
  x: number,
  y: number,
  sx: number,
  sy: number,
  solid: SolidFn,
  half: number,
): boolean {
  if (sx !== 0) {
    const c = Math.floor(x / TILE) + Math.sign(sx);
    const r0 = Math.floor((y - half) / TILE);
    const r1 = Math.floor((y + half) / TILE);
    for (let r = r0; r <= r1; r++) if (solid(c, r)) return true;
  }
  if (sy !== 0) {
    const r = Math.floor(y / TILE) + Math.sign(sy);
    const c0 = Math.floor((x - half) / TILE);
    const c1 = Math.floor((x + half) / TILE);
    for (let c = c0; c <= c1; c++) if (solid(c, r)) return true;
  }
  return false;
}

/**
 * Advance along one axis from `from` by `step`, stopping at the centre of the
 * current tile if the tile ahead is solid. Returns the new coordinate, or
 * null if no progress is possible.
 */
function advanceAxis(
  from: number,
  step: number,
  other: number,
  horizontal: boolean,
  solid: SolidFn,
  half: number,
): number | null {
  const sx = horizontal ? Math.sign(step) : 0;
  const sy = horizontal ? 0 : Math.sign(step);
  const at = (v: number) => (horizontal ? [v, other] : [other, v]) as [number, number];
  let to = from + step;
  const [px, py] = at(from);
  if (aheadSolid(px, py, sx, sy, solid, half)) {
    const centre = (Math.floor(from / TILE) + 0.5) * TILE;
    if (step > 0 ? from >= centre : from <= centre) return null;
    to = step > 0 ? Math.min(to, centre) : Math.max(to, centre);
  }
  const [tx, ty] = at(to);
  if (boxBlocked(tx, ty, solid, half)) return null;
  return to;
}

export interface MoveResult {
  moved: boolean;
  /** Set when the character was stopped head-on by a solid tile. */
  blockedC: number;
  blockedR: number;
  blocked: boolean;
}

/**
 * Axis-separated movement with a corner assist.
 *
 * There is deliberately **no** auto-centring on the perpendicular axis:
 * auto-centring would destroy straddling, and straddling is the skill
 * ceiling of the game. Instead, when a character is stopped head-on we
 * nudge them toward the nearest lane centre only if that actually frees
 * the path — which is what lets you round a corner without pixel-perfect
 * alignment, while still letting you park on a boundary line.
 */
export function moveWithCollision(
  pos: Vec2,
  dx: number,
  dy: number,
  solid: SolidFn,
  half = CHAR_HALF,
): MoveResult {
  const res: MoveResult = { moved: false, blocked: false, blockedC: -1, blockedR: -1 };

  if (dx !== 0) {
    const nx = advanceAxis(pos.x, dx, pos.y, true, solid, half);
    if (nx !== null && nx !== pos.x) {
      pos.x = nx;
      res.moved = true;
    }
    if (nx === null) {
      res.blocked = true;
      const t = leadingSolid(pos.x, pos.y, dx, 0, solid, half);
      if (t) {
        res.blockedC = t.c;
        res.blockedR = t.r;
      }
      // Corner assist: slide toward the nearest row centre if that opens the way.
      const row = clamp(Math.floor(pos.y / TILE), 0, GRID_ROWS - 1);
      const targetY = tileCenterY(row);
      const delta = targetY - pos.y;
      if (Math.abs(delta) > 0.5 && !aheadSolid(pos.x, targetY, dx, 0, solid, half)) {
        const stepY = clamp(delta, -Math.abs(dx), Math.abs(dx));
        if (!boxBlocked(pos.x, pos.y + stepY, solid, half)) {
          pos.y += stepY;
          res.moved = true;
        }
      }
    }
  }

  if (dy !== 0) {
    const ny = advanceAxis(pos.y, dy, pos.x, false, solid, half);
    if (ny !== null && ny !== pos.y) {
      pos.y = ny;
      res.moved = true;
    }
    if (ny === null) {
      res.blocked = true;
      const t = leadingSolid(pos.x, pos.y, 0, dy, solid, half);
      if (t) {
        res.blockedC = t.c;
        res.blockedR = t.r;
      }
      const col = clamp(Math.floor(pos.x / TILE), 0, GRID_COLS - 1);
      const targetX = tileCenterX(col);
      const delta = targetX - pos.x;
      if (Math.abs(delta) > 0.5 && !aheadSolid(targetX, pos.y, 0, dy, solid, half)) {
        const stepX = clamp(delta, -Math.abs(dy), Math.abs(dy));
        if (!boxBlocked(pos.x + stepX, pos.y, solid, half)) {
          pos.x += stepX;
          res.moved = true;
        }
      }
    }
  }

  return res;
}

/**
 * Straddling (걸치기).
 *
 * The logical tile is the authoritative tile for damage and for balloon
 * placement, and it only commits to a new tile once the character has moved
 * *meaningfully* into it. Park on a boundary line and your logical tile stays
 * behind — which is how a straddling player stands visually inside a water
 * jet and survives it.
 *
 * Returns true if the logical tile changed this call.
 */
export function commitLogicalTile(pos: Vec2, logical: { c: number; r: number }): boolean {
  const c = clamp(Math.floor(pos.x / TILE), 0, GRID_COLS - 1);
  const r = clamp(Math.floor(pos.y / TILE), 0, GRID_ROWS - 1);
  let changed = false;

  // Each axis commits on its own. Requiring both at once meant that sliding
  // along a row boundary never committed the new *column* either, so the
  // logical tile stuck behind and then jumped two tiles: balloons dropped
  // while sliding landed out of line and stopped chaining.
  if (c !== logical.c) {
    // Safety valve: never drift more than one tile (spring hops, respawns).
    if (Math.abs(pos.x - tileCenterX(c)) <= COMMIT_EPSILON || Math.abs(c - logical.c) > 1) {
      logical.c = c;
      changed = true;
    }
  }
  if (r !== logical.r) {
    if (Math.abs(pos.y - tileCenterY(r)) <= COMMIT_EPSILON || Math.abs(r - logical.r) > 1) {
      logical.r = r;
      changed = true;
    }
  }
  return changed;
}

/** True when the character is sitting on a tile boundary rather than inside a tile. */
export function isStraddling(pos: Vec2, logical: { c: number; r: number }): boolean {
  const c = clamp(Math.floor(pos.x / TILE), 0, GRID_COLS - 1);
  const r = clamp(Math.floor(pos.y / TILE), 0, GRID_ROWS - 1);
  return c !== logical.c || r !== logical.r;
}

/**
 * The tiles whose jets can trap a character at `pos`.
 *
 * The box is smaller than a tile, so it spans at most two columns and two
 * rows. On each axis we work out what share of the body sits in the second
 * tile, then keep each tile only if the body clears that direction's
 * threshold (see JET_HIT_SHARE_*). Sitting in the safe band between two rows
 * yields no row at all, and so no tiles: no jet can reach you there.
 */
export function jetHitTiles(pos: Vec2, half = CHAR_HALF): { c: number; r: number }[] {
  const cols = axisHits(pos.x, half, GRID_COLS, JET_HIT_SHARE_SIDE, JET_HIT_SHARE_SIDE);
  const rows = axisHits(pos.y, half, GRID_ROWS, JET_HIT_SHARE_UPPER, JET_HIT_SHARE_LOWER);
  const out: { c: number; r: number }[] = [];
  for (const r of rows) for (const c of cols) out.push({ c, r });
  return out;
}

/**
 * One axis of jetHitTiles. `firstShare` is the share needed for the tile
 * with the lower index (left / above), `secondShare` for the higher one.
 */
function axisHits(
  centre: number,
  half: number,
  count: number,
  firstShare: number,
  secondShare: number,
): number[] {
  const lo = centre - half;
  const hi = centre + half;
  const a = Math.floor(lo / TILE);
  const b = Math.floor(hi / TILE);
  if (a === b || hi === b * TILE) return [clamp(a, 0, count - 1)];
  // Straddling the boundary between tiles a and b = a + 1.
  const inSecond = (hi - b * TILE) / (2 * half);
  const out: number[] = [];
  if (1 - inSecond >= firstShare && a >= 0) out.push(a);
  if (inSecond >= secondShare && b < count) out.push(b);
  return out;
}
