import { describe, expect, it } from 'vitest';
import { projects } from './projects';
import { ROAD_LENGTH, ramps, rideProjects } from './ride';

describe('ride data', () => {
  it('hangs a sign for every project', () => {
    expect(rideProjects.map((p) => p.name).sort()).toEqual(projects.map((p) => p.name).sort());
  });

  it('keeps signs and ramps on the road', () => {
    for (const { at } of rideProjects) expect(at).toBeLessThan(ROAD_LENGTH);
    for (const { z } of ramps) expect(z).toBeLessThan(ROAD_LENGTH - 100);
  });

  it('never drops a sign into the middle of a jump', () => {
    for (const { z } of ramps) {
      expect(rideProjects.filter((p) => p.at > z - 20 && p.at < z + 90)).toEqual([]);
    }
  });
});
