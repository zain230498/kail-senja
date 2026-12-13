// The lakeside shop: what is for sale, what the player owns, and buying/equipping.
// Money is Rp; a purchase only happens when the player can afford it, and buying a
// piece of gear equips it at once. Bait, rods and lines are permanent once owned.

import { BAITS, LINES, RODS } from './config.js';

export const SHOP_SECTIONS = [
  { key: 'rod', title: 'Joran', items: RODS },
  { key: 'line', title: 'Senar', items: LINES },
  { key: 'bait', title: 'Umpan', items: BAITS },
];

/** Fresh shop state: the starter rod, line and bait, nothing else owned. */
export function createShop() {
  return {
    gear: { rod: 'bambu', line: 'nilon', bait: 'cacing' },
    owned: { rod: ['bambu'], line: ['nilon'], bait: ['cacing'] },
  };
}

/** The price of an item the player does not own yet; 0 when already owned. */
export function priceOf(shop, sectionKey, itemId) {
  if (shop.owned[sectionKey].includes(itemId)) return 0;
  const section = SHOP_SECTIONS.find((s) => s.key === sectionKey);
  const item = section.items.find((i) => i.id === itemId);
  return item ? item.price : 0;
}

/**
 * Buy (and equip) an item. Returns 'bought', 'equipped', 'owned' or 'poor'.
 * 'bought' means coins were spent; 'equipped' means it was already owned.
 */
export function buyItem(shop, coins, sectionKey, itemId) {
  if (shop.gear[sectionKey] === itemId) return { result: 'owned', coins };
  if (shop.owned[sectionKey].includes(itemId)) {
    shop.gear[sectionKey] = itemId;
    return { result: 'equipped', coins };
  }
  const price = priceOf(shop, sectionKey, itemId);
  if (coins < price) return { result: 'poor', coins };
  shop.owned[sectionKey].push(itemId);
  shop.gear[sectionKey] = itemId;
  return { result: 'bought', coins: coins - price };
}

/** One-line summary of the equipped gear for the HUD. */
export function gearSummary(shop) {
  const rod = RODS.find((r) => r.id === shop.gear.rod);
  const line = LINES.find((l) => l.id === shop.gear.line);
  const bait = BAITS.find((b) => b.id === shop.gear.bait);
  return `${rod.name} · ${line.name} · ${bait.name}`;
}
