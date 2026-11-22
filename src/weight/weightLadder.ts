import type { FeelScale } from '../scale/feelScale';

/** How hard one event lands: freeze length, trauma added to the shake, audio gain. */
export interface WeightRung {
  readonly hitstopMs: number;
  readonly trauma: number;
  readonly gainDb: number;
}

export type WeightStep<E extends string> = WeightRung & { readonly event: E };

export interface WeightBreach<E extends string> {
  readonly lighter: E;
  readonly heavier: E;
  readonly field: keyof WeightRung;
}

export interface WeightLadder<E extends string> {
  readonly order: readonly E[];
  rung(event: E): WeightRung;
  scaled(event: E, scale: Pick<FeelScale, 'hitStop' | 'shake'>): WeightRung;
}

export const WEIGHT_CAP_MS = 250;
const FIELDS: readonly (keyof WeightRung)[] = ['hitstopMs', 'trauma', 'gainDb'];

const strip = (step: WeightRung): WeightRung => ({ hitstopMs: step.hitstopMs, trauma: step.trauma, gainDb: step.gainDb });

/** Lists every place a heavier step (later in the list) is lighter than the one before it. */
export function checkWeightLadder<E extends string>(steps: readonly WeightStep<E>[]): WeightBreach<E>[] {
  return steps.flatMap((heavier, i) => {
    const lighter = i > 0 ? steps[i - 1] : undefined;
    if (lighter === undefined) {
      return [];
    }
    return FIELDS.filter((field) => heavier[field] < lighter[field]).map((field) => ({ lighter: lighter.event, heavier: heavier.event, field }));
  });
}

/** Builds a ladder from steps ordered light to heavy; throws on a breach or a hitstop past capMs. */
export function defineWeightLadder<E extends string>(steps: readonly WeightStep<E>[], capMs = WEIGHT_CAP_MS): WeightLadder<E> {
  const breach = checkWeightLadder(steps)[0];
  if (breach !== undefined) {
    throw new Error(`weight ladder: ${breach.heavier} ${breach.field} < ${breach.lighter}`);
  }
  const over = steps.find((s) => s.hitstopMs > capMs);
  if (over !== undefined) {
    throw new Error(`weight ladder: ${over.event} hitstop ${over.hitstopMs} ms is past the ${capMs} ms cap`);
  }
  const rungs = new Map(steps.map((s) => [s.event, strip(s)]));
  const rung = (event: E): WeightRung => {
    const found = rungs.get(event);
    if (found === undefined) {
      throw new Error(`weight ladder: no rung for ${event}`);
    }
    return found;
  };
  return {
    order: steps.map((s) => s.event),
    rung,
    scaled: (event, scale): WeightRung => {
      const r = rung(event);
      return { hitstopMs: r.hitstopMs * scale.hitStop, trauma: r.trauma * scale.shake, gainDb: r.gainDb };
    },
  };
}
