// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (jump when a ground obstacle is close, duck under a swinging knife,
// step aside from a falling knife, chase the nearest corn when nothing threatens),
// so the frame is what a short game really looks like and the same seed always
// gives the same frame.

import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const KITCHEN_SECONDS = 18;
const END_LIMIT_SECONDS = 600;

/** The autopilot's jump: a ground obstacle whose front edge is within this many pixels. */
const JUMP_AHEAD = 170;

/** Decide the autopilot's move for this step: jump, duck, or steer toward corn. */
export function autopilot(state) {
  const player = state.player;
  const boxX = player.x;
  let nearest = null;
  let nearestCorn = null;
  let fallingKnife = null;
  for (const item of state.items) {
    if (!item.active) continue;
    if (item.kind === 'corn' || item.kind === 'golden') {
      if (nearestCorn === null || item.x < nearestCorn.x) nearestCorn = item;
      continue;
    }
    if (item.kind === 'knife-fall') {
      // A knife falling onto the turkey's lane: step aside from its x.
      if (item.y < player.y && Math.abs(item.x + 13 - (player.x + 38)) < 110) fallingKnife = item;
      continue;
    }
    if (item.x + (item.width ?? 60) > boxX && (nearest === null || item.x < nearest.x)) nearest = item;
  }
  let jump = false;
  let duck = false;
  let move = 0;
  // 1. A falling knife overhead beats everything: step aside from it.
  if (fallingKnife !== null) {
    move = fallingKnife.x + 13 < player.x + 38 ? 1 : -1;
  }
  // 2. Jump or duck for the nearest ground hazard; a second jump in the air
  // saves the turkey when it is coming down onto one.
  if (nearest !== null) {
    if (nearest.kind === 'knife-swing') {
      duck = player.onGround && nearest.x - boxX < 260;
    } else if (nearest.x - boxX < JUMP_AHEAD) {
      if (player.onGround) jump = true;
      else if (player.airJumps < 1 && player.vy > 0) jump = true;
    }
  }
  // 3. Chase corn only when nothing threatens, it is close, and we stay in the
  // safe middle of the lane: the corn comes to the turkey anyway.
  if (fallingKnife === null && nearestCorn !== null && !jump) {
    const centre = player.x + 38;
    const target = nearestCorn.x + 15;
    const hazardFar = nearest === null || nearest.x - boxX > 350;
    if (hazardFar && Math.abs(target - centre) < 220) {
      if (target > centre + 10 && player.x < 440) move = 1;
      else if (target < centre - 10) move = -1;
    }
  }
  // 4. Otherwise drift back to the middle of the lane.
  if (fallingKnife === null && nearestCorn === null && nearest === null) {
    if (player.x > 330) move = -1;
    else if (player.x < 270) move = 1;
  }
  return { move, duck, jump };
}

/**
 * Set `world` to the named scene (start, play, kitchen or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'kitchen' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, 0, false, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'kitchen') {
    world.state.distance = 660;
    for (let i = 0; i < KITCHEN_SECONDS / STEP; i += 1) {
      const input = autopilot(world.state);
      if (world.step(STEP, input.move, input.duck, input.jump, false) & EVENT_OVER) break;
    }
    settle(world);
    return { screen: world.state.endReason !== null ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    // A hurried player who never jumps or ducks: caught out once the pace rises.
    for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
      if (world.step(STEP, 0, false, false, false) & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  for (let i = 0; i < PLAY_SECONDS / STEP; i += 1) {
    const input = autopilot(world.state);
    if (world.step(STEP, input.move, input.duck, input.jump, false) & EVENT_OVER) break;
  }
  settle(world);
  const over = world.state.endReason !== null;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}

/**
 * Let the turkey land after a timed scene, so the screenshot shows it on the
 * ground instead of at the top of a jump: a few autopilot steps, at most two
 * seconds, until it is grounded, no longer blinking from a hit, and back
 * toward the middle of the lane. Stops early if the run ends.
 */
function settle(world) {
  for (let i = 0; i < 120; i += 1) {
    const player = world.state.player;
    if (player.onGround && player.invulnerable <= 0 && player.x >= 220) return;
    const input = autopilot(world.state);
    if (world.step(STEP, input.move, input.duck, input.jump, false) & EVENT_OVER) return;
  }
}
