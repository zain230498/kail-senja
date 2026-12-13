// The screenshot scenes behind ?shot=cover|shop|dawn|night. Each one stages a real
// game state through the world's own stageScene (the same rules, the same renderer),
// so the frame is what a short game really looks like and the same seed always gives
// the same frame. The first screenshot by name is the cover.

import { SCREEN_DAYEND, SCREEN_PLAY } from './world.js';

export function stageShot(name, world) {
  world.stageScene(name);
  const over = world.state.screen === SCREEN_DAYEND;
  return { screen: over ? SCREEN_DAYEND : SCREEN_PLAY, best: world.state.dayWorth };
}
