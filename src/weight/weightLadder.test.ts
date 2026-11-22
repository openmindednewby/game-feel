import { FULL_FEEL } from '../scale/feelScale';
import { WEIGHT_CAP_MS, checkWeightLadder, defineWeightLadder } from './weightLadder';

const RUNGS = [
  { event: 'tap', hitstopMs: 0, trauma: 0, gainDb: -12 },
  { event: 'hit', hitstopMs: 60, trauma: 0.3, gainDb: -4 },
  { event: 'crash', hitstopMs: 150, trauma: 0.6, gainDb: 0 },
] as const;

describe('defineWeightLadder', () => {
  it('with rungs in weight order, returns each event its own rung', () => {
    const ladder = defineWeightLadder(RUNGS);

    const hit = ladder.rung('hit');

    expect(hit).toEqual({ hitstopMs: 60, trauma: 0.3, gainDb: -4 });
    expect(ladder.order).toEqual(['tap', 'hit', 'crash']);
  });

  it('with a heavier rung that stops shorter, throws naming both events', () => {
    const rungs = [RUNGS[0], { ...RUNGS[1], hitstopMs: 200 }, RUNGS[2]];

    const define = (): unknown => defineWeightLadder(rungs);

    expect(define).toThrow('crash hitstopMs < hit');
  });

  it('with a rung past the cap, throws', () => {
    const rungs = [RUNGS[0], { ...RUNGS[2], hitstopMs: WEIGHT_CAP_MS + 1 }];

    const define = (): unknown => defineWeightLadder(rungs);

    expect(define).toThrow('cap');
  });
});

describe('checkWeightLadder', () => {
  it('with a heavier rung that is quieter and shakes less, lists both breaches', () => {
    const rungs = [{ ...RUNGS[1] }, { event: 'crash', hitstopMs: 150, trauma: 0.1, gainDb: -8 }];

    const breaches = checkWeightLadder(rungs);

    expect(breaches.map((b) => b.field)).toEqual(['trauma', 'gainDb']);
  });
});

describe('WeightLadder.scaled', () => {
  it('with juice off, gives zero hitstop and shake but keeps the audio gain', () => {
    const ladder = defineWeightLadder(RUNGS);

    const off = ladder.scaled('crash', { ...FULL_FEEL, shake: 0, hitStop: 0 });

    expect(off).toEqual({ hitstopMs: 0, trauma: 0, gainDb: 0 });
  });
});
