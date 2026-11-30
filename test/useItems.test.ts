import { describe, expect, it } from 'vitest';
import { ItemId, PlayerState } from '../src/sim/types.js';
import { makeWorld } from './helpers.js';

describe('using items', () => {
  it('the use key turns on a selected shield', () => {
    const world = makeWorld(1);
    const p = world.players[0];
    p.inventory.set(ItemId.SHIELD, 2);
    world.step();
    p.input.selectSlot = p.slots.indexOf(ItemId.SHIELD);
    world.step();
    p.input.selectSlot = -1;
    p.input.use = true;
    world.step();
    expect(p.shieldUntil).toBeGreaterThan(world.time);
    expect(p.inventory.get(ItemId.SHIELD)).toBe(1);
  });

  it('inside a bubble, the use key reaches for the needle whatever slot is selected', () => {
    const world = makeWorld(1);
    const p = world.players[0];
    p.inventory.set(ItemId.NEEDLE, 1);
    p.inventory.set(ItemId.SHIELD, 1);
    world.step();
    p.input.selectSlot = p.slots.indexOf(ItemId.SHIELD);
    world.step();
    p.input.selectSlot = -1;
    world.trapPlayer(p, p.id);
    expect(p.state).toBe(PlayerState.TRAPPED);
    p.input.use = true;
    world.step();
    expect(p.state).toBe(PlayerState.ALIVE);
    expect(p.inventory.get(ItemId.NEEDLE) ?? 0).toBe(0);
  });
});
