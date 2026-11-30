import { describe, expect, it } from 'vitest';
import { CHAR_HALF, FUSE_SECONDS, TILE, tileCenterX, tileCenterY } from '../src/sim/constants.js';
import { PlayerState, TileKind } from '../src/sim/types.js';
import { makeWorld } from './helpers.js';

describe('blocks', () => {
  it('walking into a block stops you at your own tile centre, not pressed against it', () => {
    const world = makeWorld(1);
    const p = world.players[0];
    world.setTile(6, 2, TileKind.BLOCK_SOFT);
    world.placeAt(p, 4, 2);
    p.input.right = true;
    world.advance(2);
    expect(p.pos.x).toBe(tileCenterX(5));

    world.setTile(5, 1, TileKind.BLOCK_SOFT);
    p.input.right = false;
    p.input.up = true;
    world.advance(2);
    expect(p.pos.y).toBe(tileCenterY(2));
  });

  it('still lets you walk right up to an open lane and past it', () => {
    const world = makeWorld(1);
    const p = world.players[0];
    world.placeAt(p, 4, 2);
    p.input.right = true;
    world.advance(0.5);
    expect(p.pos.x).toBeGreaterThan(tileCenterX(4) + TILE / 2);
  });

  it('a block soaks up the jet that breaks it: stepping into the gap is safe', () => {
    const world = makeWorld(2);
    const p = world.players[0];
    const bomber = world.players[1];
    world.setTile(6, 2, TileKind.BLOCK_SOFT);
    world.placeAt(p, 7, 2);
    world.placeAt(bomber, 4, 2);
    bomber.stats.range = 5;
    const b = world.placeBalloon(bomber)!;
    world.placeAt(bomber, 4, 11);
    world.explode(b);
    expect(world.tileAt(6, 2)).toBe(TileKind.EMPTY);

    // Walk straight into the tile the block just vacated while the jet is live.
    p.pos.x = tileCenterX(6);
    world.advance(0.1);
    expect(p.state).toBe(PlayerState.ALIVE);
  });

  it('balloons dropped while sliding along a row boundary land in line and chain together', () => {
    const world = makeWorld(1);
    const p = world.players[0];
    p.stats.count = 6;
    p.stats.range = 1;
    world.placeAt(p, 1, 1);
    // Slide along the row 1/2 boundary with 60% of the body in row 2.
    p.pos.y = 2 * TILE - CHAR_HALF + 0.6 * 2 * CHAR_HALF;

    let lastC = -1;
    for (let i = 0; i < 400 && p.pos.x < tileCenterX(6); i++) {
      p.input.right = true;
      const c = Math.floor(p.pos.x / TILE);
      p.input.place = c !== lastC && Math.abs(p.pos.x - tileCenterX(c)) < 3 && !p.prevInput.place;
      if (p.input.place) lastC = c;
      world.step();
    }
    p.input.right = false;
    const placed = world.balloons.map((b) => b.tile);
    expect(placed.length).toBeGreaterThanOrEqual(4);
    const row = placed[0].r;
    expect(placed.every((t) => t.r === row)).toBe(true);
    const cols = placed.map((t) => t.c);
    for (let i = 1; i < cols.length; i++) expect(cols[i]).toBe(cols[i - 1] + 1);

    // The first one's fuse sets off the whole line at once.
    world.placeAt(p, 1, 11);
    world.advance(FUSE_SECONDS + 0.05);
    expect(world.balloons.length).toBe(0);
  });
});
