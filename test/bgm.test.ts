import { describe, expect, it } from 'vitest';
import { MAP_BGM, MENU_TRACK, TRACKS, trackForMap } from '../src/audio/bgm.js';
import { MAPS } from '../src/sim/maps.js';

describe('background music', () => {
  it('assigns a real track to every map', () => {
    for (const m of MAPS) {
      expect(MAP_BGM[m.id], m.id).toBeDefined();
      expect(TRACKS[trackForMap(m.id)].id).toMatch(/^[\w-]{11}$/);
    }
  });

  it('has a menu track', () => {
    expect(TRACKS[MENU_TRACK]).toBeDefined();
  });
});
