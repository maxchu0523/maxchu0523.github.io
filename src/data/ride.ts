import type { Project } from '../types';
import { projects } from './projects';

export interface RideProject extends Project {
  /** Chinese word on the neon sign. If you add one, its characters must also be in the font link in index.html. */
  zh: string;
  /** Neon color of the sign. */
  color: string;
  /** Where the sign hangs, in meters from the start. */
  at: number;
}

/** Sign details for each project, keyed by project name. A project with no entry here gets no sign. */
const signs: Record<string, Pick<RideProject, 'zh' | 'color' | 'at'>> = {
  myEquifax: { zh: '信用', color: '#ff3d5e', at: 380 },
  'TD Clari': { zh: '銀行', color: '#3dff9a', at: 1188 },
  Scout: { zh: '偵察', color: '#3fe9ff', at: 1996 },
  'My Podium': { zh: '貨運', color: '#ff8a1f', at: 2844 },
  'Missionary Holiday': { zh: '宣教', color: '#ffd84a', at: 3562 },
  'Harilela VIP': { zh: '酒店', color: '#ff4fd0', at: 4360 },
};

/** The projects you ride past, in road order. */
export const rideProjects: RideProject[] = projects
  .filter((p) => p.name in signs)
  .map((p) => ({ ...p, ...signs[p.name] }))
  .sort((a, b) => a.at - b.at);

/** Length of the road in meters; the harbour is at the end. */
export const ROAD_LENGTH = 4860;

/** Size of every ramp in meters (w is half its width). */
export const RAMP = { l: 8, h: 1.8, w: 1.6 };

/** Start of each ramp and the lane it sits in. Keep a jump's length (about 90 m) clear of the signs. */
export const ramps = [
  { z: 640, x: -2.2 },
  { z: 960, x: -6.2 },
  { z: 1480, x: -2.2 },
  { z: 1760, x: -6.2 },
  { z: 2300, x: -2.2 },
  { z: 2600, x: -6.2 },
  { z: 3140, x: -2.2 },
  { z: 3370, x: -6.2 },
  { z: 3860, x: -2.2 },
  { z: 4110, x: -6.2 },
  { z: 4600, x: -2.2 },
];
