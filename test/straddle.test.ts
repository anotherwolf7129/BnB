import { describe, expect, it } from 'vitest';
import { CHAR_HALF, COMMIT_EPSILON, TILE, tileCenterX, tileCenterY } from '../src/sim/constants.js';
import { commitLogicalTile, isStraddling } from '../src/sim/movement.js';
import { PlayerState } from '../src/sim/types.js';
import { makeWorld } from './helpers.js';

/**
 * 걸치기 / 슬라이딩. The logical tile lags behind the drawn position (which
 * governs balloon placement), and jet hits use lopsided per-direction
 * thresholds on the body's real position.
 */
describe('straddling', () => {
  it('does not commit to a new tile until the character moves meaningfully into it', () => {
    const logical = { c: 5, r: 5 };
    const pos = { x: tileCenterX(5), y: tileCenterY(5) };

    // Just across the boundary: visually in tile 6, logically still in 5.
    pos.x = 6 * TILE + 2;
    expect(commitLogicalTile(pos, logical)).toBe(false);
    expect(logical).toEqual({ c: 5, r: 5 });
    expect(isStraddling(pos, logical)).toBe(true);

    // Far enough in to commit.
    pos.x = tileCenterX(6) - COMMIT_EPSILON + 1;
    expect(commitLogicalTile(pos, logical)).toBe(true);
    expect(logical).toEqual({ c: 6, r: 5 });
    expect(isStraddling(pos, logical)).toBe(false);
  });

  /**
   * Jet hits while straddling, from the body's actual position:
   *   - a jet in the row above needs ~95% of you in it, so edging ~5% down
   *     out of a row is enough to dodge it;
   *   - a jet in the row below needs half of you in it;
   *   - a jet in a side column needs half of you in it.
   *
   * `jetAcrossRow` fires a horizontal jet along row `row`; `jetDownColumn`
   * fires a vertical one up column `col` (columns 4 and 5 are clear of the
   * centre scenery). Row tests put the victim at column 6.
   */
  const BODY = 2 * CHAR_HALF;

  function jetAcrossRow(row: number, victimY: number) {
    const world = makeWorld(2);
    const victim = world.players[0];
    const bomber = world.players[1];
    world.placeAt(victim, 6, row);
    victim.pos.y = victimY;
    world.placeAt(bomber, 9, row);
    bomber.stats.range = 4;
    const balloon = world.placeBalloon(bomber)!;
    world.placeAt(bomber, 1, 11);
    world.explode(balloon);
    expect(world.jets[0].tiles.some((t) => t.c === 6 && t.r === row)).toBe(true);
    world.advance(0.1);
    return victim;
  }

  function jetDownColumn(col: number, victimX: number) {
    const world = makeWorld(2);
    const victim = world.players[0];
    const bomber = world.players[1];
    world.placeAt(victim, col, 4);
    victim.pos.x = victimX;
    world.placeAt(bomber, col, 7);
    bomber.stats.range = 4;
    const balloon = world.placeBalloon(bomber)!;
    world.placeAt(bomber, 13, 11);
    world.explode(balloon);
    expect(world.jets[0].tiles.some((t) => t.c === col && t.r === 4)).toBe(true);
    world.advance(0.1);
    return victim;
  }

  /** Centre y that puts `share` of the body below the boundary under `row`. */
  const yWithShareBelow = (row: number, share: number) => (row + 1) * TILE - CHAR_HALF + share * BODY;
  /** Centre x that puts `share` of the body right of the boundary after `col`. */
  const xWithShareRight = (col: number, share: number) => (col + 1) * TILE - CHAR_HALF + share * BODY;

  describe('a jet in the row above', () => {
    it('misses once you have slid a little over 5% down out of it', () => {
      expect(jetAcrossRow(2, yWithShareBelow(2, 0.08)).state).toBe(PlayerState.ALIVE);
    });
    it('still catches you with less than 5% of you out of it', () => {
      expect(jetAcrossRow(2, yWithShareBelow(2, 0.03)).state).toBe(PlayerState.TRAPPED);
    });
  });

  describe('a jet in the row below', () => {
    it('misses while less than half of you is in it', () => {
      expect(jetAcrossRow(3, yWithShareBelow(2, 0.4)).state).toBe(PlayerState.ALIVE);
    });
    it('catches you once half of you is in it', () => {
      expect(jetAcrossRow(3, yWithShareBelow(2, 0.55)).state).toBe(PlayerState.TRAPPED);
    });
  });

  describe('a jet in a side column', () => {
    it('misses while less than half of you is in it (either side)', () => {
      expect(jetDownColumn(5, xWithShareRight(4, 0.45)).state).toBe(PlayerState.ALIVE);
      expect(jetDownColumn(4, xWithShareRight(4, 0.55)).state).toBe(PlayerState.ALIVE);
    });
    it('catches you once half of you is in it (either side)', () => {
      expect(jetDownColumn(5, xWithShareRight(4, 0.55)).state).toBe(PlayerState.TRAPPED);
      expect(jetDownColumn(4, xWithShareRight(4, 0.45)).state).toBe(PlayerState.TRAPPED);
    });
  });

  it('leaves a safe band between two rows where neither row\'s jet reaches you', () => {
    const y = yWithShareBelow(2, 0.25);
    expect(jetAcrossRow(2, y).state).toBe(PlayerState.ALIVE);
    expect(jetAcrossRow(3, y).state).toBe(PlayerState.ALIVE);
  });

  it('hits a character standing squarely in a covered tile', () => {
    expect(jetAcrossRow(2, tileCenterY(2)).state).toBe(PlayerState.TRAPPED);
  });

  it('picks items up by physical position even while straddling', () => {
    // Damage resolves on the logical tile, pickups on the physical one. That
    // asymmetry is what lets high-level players farm items from safety.
    const world = makeWorld(1);
    const p = world.players[0];
    world.placeAt(p, 5, 2);
    p.pos.x = 6 * TILE + 2;

    const g = world.groundAt(6, 2);
    g.kind = 1; // GroundKind.ITEM
    g.item = 'bubble' as never;

    p.input.right = true;
    world.step();
    expect(p.stats.count).toBeGreaterThan(p.statsBase.count);
  });
});
