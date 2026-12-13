// The game's rules and state, with no drawing and no browser in it: the lake, the day,
// the spots, casting, waiting for a bite, the fight on the line, the catch log and the
// shop. step() advances one fixed step and returns what happened as bit flags, so the
// caller can react (sounds, announcements) without the world knowing about screens.

import {
  BAITS, CATCHES_PER_DAY, FIELD, LINES, RODS, SNAP_TIME, SLACK_LIMIT,
  SPOTS, STRIKE_WINDOW, TENSION, TIMES,
} from './config.js';
import { range } from './random.js';
import { baitOf, fightStep, lineOf, rodOf, rollFish } from './fish.js';
import { buyItem, createShop } from './shop.js';

export const EVENT_NIBBLE = 1;
export const EVENT_BITE = 2;
export const EVENT_CATCH = 4;
export const EVENT_SNAP = 8;
export const EVENT_ESCAPE = 16;
export const EVENT_DAY_END = 32;
export const EVENT_SCARE = 64;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_DAYEND = 'dayend';

/** Button rectangles in playfield coordinates; the renderer draws exactly these. */
export const BUTTONS = {
  start: { x: 490, y: 590, w: 300, h: 64 },
  nextDay: { x: 490, y: 560, w: 300, h: 60 },
  openShop: { x: 380, y: 470, w: 220, h: 52 },
  closeShop: { x: 856, y: 134, w: 120, h: 36 },
  shop: { x: 290, y: 120, w: 700, h: 500 },
};
export const SPOT_CARDS = [
  { x: 170, y: 300, w: 280, h: 190 },
  { x: 500, y: 300, w: 280, h: 190 },
  { x: 830, y: 300, w: 280, h: 190 },
];

function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function formatRp(value) {
  return 'Rp ' + Math.round(value).toLocaleString('id-ID');
}

export function createWorld(random) {
  const shop = createShop();
  const state = {
    screen: SCREEN_TITLE,
    shopOpen: false,
    day: 1,
    timeIndex: 0,
    coins: 0,
    dayWorth: 0,
    catchesToday: 0,
    totalCaught: 0,
    biggest: null,
    spotId: 'dermaga',
    phase: 'idle',
    charge: 0,
    chargeDir: 1,
    castX: 0,
    bobber: { x: 0, y: FIELD.waterTop + 120, dip: 0 },
    waitTimer: 0,
    waitTotal: 1,
    nibblesDone: 0,
    biteTimer: 0,
    fish: null,
    tension: 0,
    slackTime: 0,
    snapTime: 0,
    reelClicks: 0,
    caughtFish: null,
    cardTimer: 0,
    log: [],
    message: '',
    messageTimer: 0,
    elapsed: 0,
    shadows: [],
    particles: [],
  };

  function spot() {
    return SPOTS.find((s) => s.id === state.spotId) ?? SPOTS[0];
  }
  function timeOfDay() {
    return TIMES[state.timeIndex];
  }
  function say(text, seconds = 2.5) {
    state.message = text;
    state.messageTimer = seconds;
  }
  function spawnSplash(x, y, count, color) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x, y,
        vx: (random() - 0.5) * 160,
        vy: -range(random, 60, 220),
        life: range(random, 0.3, 0.7),
        color: color ?? '#cfeefb',
      });
    }
  }
  function resetShadows() {
    state.shadows = [];
    for (let i = 0; i < 5; i += 1) {
      state.shadows.push({
        x: range(random, 500, 1220),
        y: range(random, FIELD.waterTop + 60, 660),
        speed: range(random, 12, 30) * (random() < 0.5 ? 1 : -1),
        size: range(random, 26, 60),
        wobble: random() * Math.PI * 2,
      });
    }
  }

  function startDay() {
    state.screen = SCREEN_PLAY;
    state.shopOpen = false;
    state.phase = 'idle';
    state.catchesToday = 0;
    state.dayWorth = 0;
    state.log = [];
    state.fish = null;
    state.caughtFish = null;
    state.tension = 0;
    resetShadows();
    say(`Hari ${state.day} — ${spot().name}. Klik dan tahan untuk melempar.`, 3.5);
  }

  function nextDay() {
    state.day += 1;
    state.timeIndex = 0;
    startDay();
  }

  function endDay() {
    state.screen = SCREEN_DAYEND;
    state.phase = 'idle';
    state.fish = null;
    return EVENT_DAY_END;
  }

  function startCast() {
    state.phase = 'charging';
    state.charge = 0;
    state.chargeDir = 1;
  }

  function doCast() {
    const rod = rodOf(shop.gear);
    const power = state.charge / 100;
    const maxReach = 430 + rod.cast * 4.4 + spot().castBonus * 6;
    state.castX = 470 + power * maxReach;
    state.castX = Math.min(state.castX, 1210);
    state.bobber.x = state.castX;
    state.bobber.y = FIELD.waterTop + range(random, 90, 260);
    state.bobber.dip = 0;
    state.phase = 'waiting';
    const bait = baitOf(shop.gear);
    const line = lineOf(shop.gear);
    const base = range(random, 4.5, 8.5) / (bait.bite * line.bite * spot().calm);
    state.waitTotal = Math.max(2.5, base);
    state.waitTimer = state.waitTotal;
    state.nibblesDone = 0;
    spawnSplash(state.bobber.x, state.bobber.y, 10);
    say('Umpan mendarat… tunggu sambaran.');
  }

  function hookFish() {
    state.fish = rollFish(random, state.spotId, timeOfDay().id, shop.gear.bait);
    state.phase = 'fight';
    state.tension = 32;
    state.slackTime = 0;
    state.snapTime = 0;
    state.bobber.y = FIELD.waterTop + 90;
    spawnSplash(state.bobber.x, state.bobber.y, 16);
    say(`${state.fish.name} menyambar! Tahan untuk menggulung, lepas saat tegang!`, 3);
    return EVENT_BITE;
  }

  function landFish() {
    const fish = state.fish;
    state.caughtFish = fish;
    state.fish = null;
    state.phase = 'caught';
    state.cardTimer = 3.2;
    state.catchesToday += 1;
    state.totalCaught += 1;
    state.coins += fish.value;
    state.dayWorth += fish.value;
    state.log.push({ name: fish.name, weightKg: fish.weightKg, value: fish.value, time: timeOfDay().label });
    if (!state.biggest || fish.weightKg > state.biggest.weightKg) state.biggest = fish;
    state.timeIndex = (state.timeIndex + 1) % TIMES.length;
    spawnSplash(state.bobber.x, state.bobber.y, 22, '#ffe9a8');
    return EVENT_CATCH;
  }

  function loseFish(kind) {
    state.fish = null;
    state.phase = 'idle';
    state.tension = 0;
    if (kind === 'snap') {
      say('Senar putus! Ikan besar itu lepas…');
      return EVENT_SNAP;
    }
    if (kind === 'escape') {
      say('Ikan kabur ke tengah telaga…');
      return EVENT_ESCAPE;
    }
    say('Ikan lepas…');
    return EVENT_ESCAPE;
  }

  /** A tap (short click / Space) in the current screen. Returns events. */
  function tap(x, y) {
    if (state.screen === SCREEN_TITLE) {
      for (let i = 0; i < SPOT_CARDS.length; i += 1) {
        if (inside(SPOT_CARDS[i], x, y)) {
          state.spotId = SPOTS[i].id;
          say(`${SPOTS[i].name} dipilih. ${SPOTS[i].blurb}`);
          return 0;
        }
      }
      if (inside(BUTTONS.start, x, y)) { startDay(); return 0; }
      return 0;
    }
    if (state.screen === SCREEN_DAYEND) {
      if (state.shopOpen) return tapShop(x, y);
      if (inside(BUTTONS.nextDay, x, y)) { nextDay(); return 0; }
      if (inside(BUTTONS.openShop, x, y)) { state.shopOpen = true; return 0; }
      return 0;
    }
    if (state.screen !== SCREEN_PLAY) return 0;
    if (state.shopOpen) return tapShop(x, y);
    if (state.phase === 'waiting') {
      // A strike before the real bite scares the fish away.
      state.phase = 'idle';
      say('Terlalu cepat! Ikan kabur.');
      return EVENT_SCARE;
    }
    if (state.phase === 'bite') return hookFish();
    if (state.phase === 'caught') {
      state.cardTimer = 0;
      return 0;
    }
    return 0;
  }

  /** A tap while the shop panel is open. Returns events (none: shop is silent). */
  function tapShop(x, y) {
    if (inside(BUTTONS.closeShop, x, y)) { state.shopOpen = false; return 0; }
    const panel = BUTTONS.shop;
    const sections = [
      { key: 'rod', items: RODS },
      { key: 'line', items: LINES },
      { key: 'bait', items: BAITS },
    ];
    let rowY = panel.y + 64;
    for (const section of sections) {
      rowY += 24;
      for (const item of section.items) {
        const rect = { x: panel.x + 24, y: rowY, w: panel.w - 48, h: 30 };
        if (inside(rect, x, y)) {
          const before = state.coins;
          const result = buyItem(shop, state.coins, section.key, item.id);
          state.coins = result.coins;
          if (result.result === 'bought') say(`${item.name} dibeli ${formatRp(before - state.coins)} dan dipakai.`);
          else if (result.result === 'equipped') say(`${item.name} dipakai.`);
          else if (result.result === 'poor') say(`Uang tidak cukup untuk ${item.name}.`);
          return 0;
        }
        rowY += 30;
      }
      rowY += 8;
    }
    return 0;
  }

  /**
   * One fixed step. `input` carries the frame's held state, one tap (with its
   * playfield coordinates) and one-shot action flags. Returns event bit flags.
   */
  function step(dt, input) {
    let events = 0;
    state.elapsed += dt;
    if (state.messageTimer > 0) {
      state.messageTimer -= dt;
      if (state.messageTimer <= 0) state.message = '';
    }
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 420 * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    for (const shadow of state.shadows) {
      shadow.x += shadow.speed * dt;
      shadow.wobble += dt * 2;
      if (shadow.x < 480) { shadow.x = 480; shadow.speed = Math.abs(shadow.speed); }
      if (shadow.x > 1230) { shadow.x = 1230; shadow.speed = -Math.abs(shadow.speed); }
    }

    if (input.tap) events |= tap(input.mouseX, input.mouseY);

    if (input.actions) {
      const a = input.actions;
      if (a & 2 && state.screen === SCREEN_PLAY && !state.shopOpen) {
        state.screen = SCREEN_PAUSED;
      } else if (a & 2 && state.screen === SCREEN_PAUSED) {
        state.screen = SCREEN_PLAY;
      } else if (a & 4 && (state.screen === SCREEN_PLAY || state.screen === SCREEN_DAYEND)) {
        state.shopOpen = !state.shopOpen;
      } else if (a & 8 && state.screen === SCREEN_TITLE) state.spotId = SPOTS[0].id;
      else if (a & 16 && state.screen === SCREEN_TITLE) state.spotId = SPOTS[1].id;
      else if (a & 32 && state.screen === SCREEN_TITLE) state.spotId = SPOTS[2].id;
      else if (a & 1 && state.screen === SCREEN_TITLE) startDay();
      else if (a & 1 && state.screen === SCREEN_DAYEND && !state.shopOpen) nextDay();
    }

    if (state.screen !== SCREEN_PLAY || state.shopOpen) {
      state.wasHeld = input.held;
      return events;
    }

    if (state.phase === 'idle') {
      if (input.held && !state.wasHeld) startCast();
    } else if (state.phase === 'charging') {
      state.charge += state.chargeDir * 90 * dt;
      if (state.charge >= 100) { state.charge = 100; state.chargeDir = -1; }
      if (state.charge <= 0) { state.charge = 0; state.chargeDir = 1; }
      if (!input.held && state.wasHeld) doCast();
    } else if (state.phase === 'waiting') {
      state.waitTimer -= dt;
      const progress = 1 - state.waitTimer / state.waitTotal;
      state.bobber.dip = Math.max(0, Math.sin(state.elapsed * 2.2)) * 2;
      if (state.nibblesDone === 0 && progress > 0.55) {
        state.nibblesDone = 1;
        state.bobber.dip = 7;
        events |= EVENT_NIBBLE;
        say('Ada yang menyentuh umpan…');
      } else if (state.nibblesDone === 1 && progress > 0.82) {
        state.nibblesDone = 2;
        state.bobber.dip = 9;
        events |= EVENT_NIBBLE;
      }
      if (state.waitTimer <= 0) {
        state.phase = 'bite';
        state.biteTimer = STRIKE_WINDOW;
        state.bobber.dip = 16;
        events |= EVENT_BITE;
        say('STRIKE! Tekan sekarang!');
      }
    } else if (state.phase === 'bite') {
      state.biteTimer -= dt;
      state.bobber.dip = 14 + Math.sin(state.elapsed * 30) * 4;
      if (state.biteTimer <= 0) {
        state.phase = 'idle';
        say('Terlambat — ikan membawa umpanmu.');
        events |= EVENT_ESCAPE;
      }
    } else if (state.phase === 'fight' && state.fish) {
      const fish = state.fish;
      const { tensionDelta } = fightStep(fish, dt, input.held, random);
      state.tension = Math.max(0, Math.min(115, state.tension + tensionDelta - 9 * dt));
      if (input.held) state.reelClicks += 1;
      const line = lineOf(shop.gear);
      const rod = rodOf(shop.gear);
      const snapAt = 88 + (line.snap - 90) * 0.5 + (rod.cap - 72) * 0.4;
      if (state.tension < TENSION.slackMax) {
        state.slackTime += dt;
        if (state.slackTime > SLACK_LIMIT && fish.running) events |= loseFish('escape');
      } else state.slackTime = 0;
      if (state.tension > snapAt) {
        state.snapTime += dt;
        if (state.snapTime > SNAP_TIME) events |= loseFish('snap');
      } else state.snapTime = 0;
      if (state.fish && fish.distance > 36) events |= loseFish('escape');
      if (state.fish && fish.distance <= 2) {
        events |= landFish();
        if (state.catchesToday >= CATCHES_PER_DAY) state.pendingDayEnd = true;
      }
      // The fish shows near the bobber, fighting on the surface.
      state.bobber.x = Math.max(500, Math.min(1220, state.castX - fish.distance * 9));
      state.bobber.y = FIELD.waterTop + 110 + Math.sin(state.elapsed * 6) * 8;
    } else if (state.phase === 'caught') {
      state.cardTimer -= dt;
      if (state.cardTimer <= 0) {
        state.phase = 'idle';
        state.caughtFish = null;
        if (state.pendingDayEnd) {
          state.pendingDayEnd = false;
          events |= endDay();
        }
      }
    }

    state.wasHeld = input.held;
    return events;
  }

  /** Deterministic staged scenes for screenshots: ?shot=cover|shop|dawn|night. */
  function stageScene(name, seedRandom) {
    const r = seedRandom ?? random;
    resetShadows();
    state.screen = SCREEN_PLAY;
    state.shopOpen = false;
    state.day = 1;
    state.coins = 0;
    state.dayWorth = 0;
    state.log = [];
    state.catchesToday = 0;
    state.totalCaught = 0;
    state.biggest = null;
    state.fish = null;
    state.caughtFish = null;
    state.tension = 0;
    state.message = '';
    if (name === 'shop') {
      state.screen = SCREEN_DAYEND;
      state.shopOpen = true;
      state.timeIndex = 3;
      state.coins = 412000;
      state.dayWorth = 412000;
      state.catchesToday = 6;
      state.totalCaught = 6;
      state.log = [
        { name: 'Ikan Mas', weightKg: 1.4, value: 17000, time: 'Pagi' },
        { name: 'Ikan Nila', weightKg: 1.1, value: 11000, time: 'Siang' },
        { name: 'Gurame', weightKg: 2.2, value: 55000, time: 'Siang' },
        { name: 'Lele', weightKg: 2.6, value: 39000, time: 'Senja' },
        { name: 'Gabus', weightKg: 3.1, value: 93000, time: 'Senja' },
        { name: 'Patin', weightKg: 3.4, value: 61000, time: 'Malam' },
      ];
      state.biggest = { name: 'Patin', weightKg: 3.4 };
      state.spotId = 'lubuk';
    } else if (name === 'dawn') {
      state.timeIndex = 0;
      state.spotId = 'teratai';
      state.phase = 'waiting';
      state.castX = 760;
      state.bobber = { x: 760, y: FIELD.waterTop + 150, dip: 8 };
      state.waitTotal = 6;
      state.waitTimer = 2.4;
      state.nibblesDone = 1;
      state.coins = 11000;
      state.dayWorth = 11000;
      state.catchesToday = 1;
      state.totalCaught = 1;
      state.log = [{ name: 'Ikan Nila', weightKg: 1.1, value: 11000, time: 'Pagi' }];
      state.message = 'Ada yang menyentuh umpan…';
      state.messageTimer = 99;
    } else if (name === 'night') {
      state.timeIndex = 3;
      state.spotId = 'teratai';
      state.phase = 'fight';
      state.castX = 900;
      state.bobber = { x: 820, y: FIELD.waterTop + 120, dip: 0 };
      state.fish = {
        id: 'lele', name: 'Lele', color: '#3d4450', belly: '#9aa5b1', rare: false,
        weightKg: 2.1, value: 32000, fight: 0.5, distance: 12, stamina: 7,
        runTimer: 1.5, running: true, runTime: 0.8, depth: 0.6,
      };
      state.tension = 78;
      state.coins = 43000;
      state.dayWorth = 43000;
      state.catchesToday = 2;
      state.totalCaught = 2;
      state.log = [
        { name: 'Ikan Nila', weightKg: 1.1, value: 11000, time: 'Malam' },
        { name: 'Gurame', weightKg: 1.3, value: 32000, time: 'Malam' },
      ];
      state.message = 'Lele menyambar! Tahan untuk menggulung!';
      state.messageTimer = 99;
    } else {
      // cover: a senja fight on the deep spot, fish on the line, log full.
      state.timeIndex = 2;
      state.spotId = 'lubuk';
      state.phase = 'fight';
      state.castX = 980;
      state.bobber = { x: 880, y: FIELD.waterTop + 120, dip: 0 };
      state.fish = {
        id: 'gabus', name: 'Gabus', color: '#4a6741', belly: '#b9c98f', rare: false,
        weightKg: 2.4, value: 72000, fight: 0.75, distance: 9, stamina: 9,
        runTimer: 1.8, running: false, runTime: 0, depth: 0.5,
      };
      state.tension = 62;
      state.coins = 86000;
      state.dayWorth = 86000;
      state.catchesToday = 3;
      state.totalCaught = 3;
      state.log = [
        { name: 'Ikan Mas', weightKg: 1.4, value: 17000, time: 'Pagi' },
        { name: 'Ikan Nila', weightKg: 1.1, value: 11000, time: 'Siang' },
        { name: 'Gurame', weightKg: 2.2, value: 55000, time: 'Senja' },
      ];
      state.biggest = { name: 'Gurame', weightKg: 2.2 };
      state.message = 'Gabus menyambar! Jaga tegangan di zona hijau!';
      state.messageTimer = 99;
      void r;
    }
    return state;
  }

  resetShadows();
  return {
    state, shop, spot, timeOfDay, formatRp,
    step, tap, startDay, nextDay, stageScene,
  };
}
