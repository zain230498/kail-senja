// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and day end, with the
// shop as an overlay on play and day end.
//
// ?seed=N fixes the lake's random draws. ?shot=cover|shop|dawn|night (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BITE, EVENT_CATCH, EVENT_ESCAPE, EVENT_NIBBLE, EVENT_SCARE, EVENT_SNAP, SCREEN_DAYEND, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_SHOP, ACTION_SPOT_1, ACTION_SPOT_2, ACTION_SPOT_3, createInput } from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
window.__kailSenja = world; // debug handle for play-testing; harmless in production.
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best day then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let reelSoundAt = 0;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each catch.
  function announce(message) {
    status.textContent = message;
  }

  function react(events) {
    if (events & EVENT_NIBBLE) audio.nibble();
    if (events & EVENT_BITE) audio.bite();
    if (events & EVENT_CATCH) {
      audio.catchFanfare();
      audio.coin();
      const fish = world.state.caughtFish;
      if (fish) announce(`Dapat ${fish.name} ${fish.weightKg.toFixed(1)} kilogram, ${world.formatRp(fish.value)}.`);
      if (world.state.dayWorth > best) {
        best = world.state.dayWorth;
        saveBest(best);
      }
    }
    if (events & EVENT_SNAP) audio.snap();
    if (events & EVENT_ESCAPE) audio.escape();
    if (events & EVENT_SCARE) audio.escape();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const tap0 = input.takeTap();
    const mouse = input.mouse();
    let actions = input.takeActions();
    const held = input.isHeld();
    if (held) audio.unlock();
    let tap = tap0;
    while (accumulator >= STEP) {
      const events = world.step(STEP, {
        held,
        tap,
        mouseX: mouse.x,
        mouseY: mouse.y,
        actions,
      });
      // Consume one-shot input on the first sub-step only.
      tap = false;
      actions = 0;
      react(events);
      accumulator -= STEP;
      if (world.state.phase === 'fight' && held && now - reelSoundAt > 120) {
        audio.reel();
        reelSoundAt = now;
      }
    }
    const screen = world.state.screen;
    renderer.draw(world, screen, best);
    void screen;
  }

  // Leaving the tab pauses a running game rather than letting fish bite unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && world.state.screen === SCREEN_PLAY) world.state.screen = SCREEN_PAUSED;
  });

  announce('Kail Senja. Pilih spot, lalu tekan Spasi atau klik untuk mulai memancing.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
