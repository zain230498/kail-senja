// Choosing what bites, and how a hooked fish fights.
// A fish is picked from the current spot's table, filtered by the time of day, with
// the player's bait tilting the odds. Rare fish only show when the bait can call them.
// During a fight the fish runs in bursts: it pulls the line, gains distance and spikes
// tension, then tires. Reading the run — reeling only when it is not surging — is what
// lands a fish; mashing the reel snaps the line.

import { BAITS, LINES, RODS, SPECIES, SPOTS } from './config.js';
import { pick, range } from './random.js';

function gearById(list, id) {
  return list.find((item) => item.id === id) ?? list[0];
}

export function rodOf(gear) { return gearById(RODS, gear.rod); }
export function lineOf(gear) { return gearById(LINES, gear.line); }
export function baitOf(gear) { return gearById(BAITS, gear.bait); }

/** All species that can bite at this spot in this time slot, with the bait's odds applied. */
export function biteTable(spotId, timeId, baitId) {
  const spot = SPOTS.find((s) => s.id === spotId) ?? SPOTS[0];
  const bait = baitOf({ bait: baitId });
  const table = [];
  for (const id of spot.species) {
    const spec = SPECIES[id];
    if (!spec.times.includes(timeId)) continue;
    let weight = spec.rare ? 0.35 + bait.rare : 1;
    if (spec.bait.includes(baitId)) weight *= 1.8;
    table.push({ id, weight });
  }
  return table.length > 0 ? table : [{ id: 'mas', weight: 1 }];
}

/** Roll one fish from a bite table: species, weight, value and fight stats. */
export function rollFish(random, spotId, timeId, baitId) {
  const table = biteTable(spotId, timeId, baitId);
  let total = 0;
  for (const entry of table) total += entry.weight;
  let roll = random() * total;
  let id = table[0].id;
  for (const entry of table) {
    roll -= entry.weight;
    if (roll <= 0) { id = entry.id; break; }
  }
  const spec = SPECIES[id];
  const weightKg = range(random, spec.weightKg[0], spec.weightKg[1]);
  const value = Math.round((weightKg * spec.valuePerKg) / 500) * 500;
  return {
    id, name: spec.name, color: spec.color, belly: spec.belly, rare: !!spec.rare,
    weightKg, value, fight: spec.fight,
    // Fight state: distance in metres from the angler, stamina in seconds, run clock.
    distance: range(random, 14, 26),
    stamina: spec.stamina * range(random, 0.9, 1.15),
    runTimer: range(random, 1.2, 2.6),
    running: false,
    runTime: 0,
    depth: range(random, 0.35, 0.8),
  };
}

/**
 * One fixed step of a fight. `reeling` is true while the player holds the reel.
 * Returns the tension change to apply and whether the fish surged this step.
 * A run starts on its own timer, spikes tension and pulls distance back out; between
 * runs the fish tires, and reeling in the green zone is what brings it in.
 */
export function fightStep(fish, dt, reeling, random) {
  fish.runTimer -= dt;
  if (!fish.running && fish.runTimer <= 0) {
    fish.running = true;
    fish.runTime = 0.7 + fish.fight * 0.9 + random() * 0.5;
  }
  let tensionDelta = 0;
  let surged = false;
  if (fish.running) {
    fish.runTime -= dt;
    fish.distance += (2.2 + fish.fight * 5.5) * dt;
    tensionDelta += (15 + fish.fight * 18) * dt;
    surged = true;
    if (fish.runTime <= 0) {
      fish.running = false;
      fish.runTimer = 1.4 + random() * 2.2 - fish.fight;
    }
  } else if (reeling) {
    fish.stamina -= dt;
    fish.distance -= (3.4 + (1 - fish.fight) * 2.0) * dt;
    tensionDelta += 16 * dt;
  } else {
    fish.distance += 0.6 * dt;
    tensionDelta -= 22 * dt;
  }
  if (fish.stamina <= 0) {
    // A tired fish stops running and comes in easily.
    fish.distance -= 4.5 * dt;
    tensionDelta -= 6 * dt;
  }
  return { tensionDelta, surged };
}
