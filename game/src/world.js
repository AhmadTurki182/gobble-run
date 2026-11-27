// Gobble Run's world: the turkey, the farmer chasing it, the hazards and the corn.
// One fixed step advances everything: the turkey runs, the farmer gains on every
// stumble, hazards scroll in from the right, and the run ends caught or escaped.

import { CORN, DIFFICULTY, ESCAPE_DISTANCE, FARMER, FIELD, HAZARD, LIVES, STAGES, STEP, TURKEY } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_GOLDEN = 4;
export const EVENT_WARN = 8;
export const EVENT_OVER = 16;

const KIND_HAY = 'hay';
const KIND_FENCE = 'fence';
const KIND_OVEN = 'oven';
const KIND_PUMPKIN = 'pumpkin';
const KIND_KNIFE_FALL = 'knife-fall';
const KIND_KNIFE_SWING = 'knife-swing';
const KIND_CORN = 'corn';
const KIND_GOLDEN = 'golden';

export { KIND_CORN, KIND_FENCE, KIND_GOLDEN, KIND_HAY, KIND_KNIFE_FALL, KIND_KNIFE_SWING, KIND_OVEN, KIND_PUMPKIN };

/** The stage the turkey is running through, from the distance covered. */
export function stageFor(distance) {
  for (let i = 0; i < STAGES.length; i += 1) {
    if (distance < STAGES[i].until) return i;
  }
  return STAGES.length - 1;
}

export function createWorld(random) {
  const state = {
    time: 0,
    distance: 0,
    score: 0,
    bonus: 0,
    combo: 0,
    comboTimer: 0,
    lives: LIVES,
    farmerGap: FARMER.startGap,
    sinceHit: 99,
    warned: false,
    stage: 0,
    speed: STAGES[0].speed,
    scroll: 0,
    endReason: null,
    player: {
      x: TURKEY.x,
      y: FIELD.groundY - TURKEY.height,
      vy: 0,
      onGround: true,
      ducking: false,
      invulnerable: 0,
      runPhase: 0,
      airJumps: 0,
    },
    items: [],
    particles: [],
  };
  let spawnTimer = 1.2;

  function playerHeight() {
    return state.player.ducking ? TURKEY.duckHeight : TURKEY.height;
  }

  function playerBox() {
    const height = playerHeight();
    return {
      x: state.player.x,
      y: state.player.y + (TURKEY.height - height),
      width: TURKEY.width,
      height,
    };
  }

  function addParticles(x, y, colour, count, spread) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x,
        y,
        vx: (random() - 0.5) * spread,
        vy: -random() * spread * 0.7,
        life: 0.5 + random() * 0.4,
        age: 0,
        colour,
        size: 3 + random() * 4,
      });
    }
  }

  function spawnPattern() {
    const stage = state.stage;
    const roll = random();
    const x = FIELD.width + 80;
    if (roll < 0.34) {
      // A ground obstacle to jump over, by stage.
      const pool = stage === 0 ? [KIND_HAY, KIND_FENCE] : stage === 1 ? [KIND_HAY, KIND_FENCE, KIND_PUMPKIN] : [KIND_HAY, KIND_FENCE, KIND_OVEN, KIND_PUMPKIN];
      const kind = pool[Math.floor(random() * pool.length)];
      const dims =
        kind === KIND_HAY
          ? { width: HAZARD.hayWidth, height: HAZARD.hayHeight }
          : kind === KIND_FENCE
            ? { width: HAZARD.fenceWidth, height: HAZARD.fenceHeight }
            : kind === KIND_OVEN
              ? { width: HAZARD.ovenWidth, height: HAZARD.ovenHeight }
              : { width: HAZARD.pumpkinRadius * 2, height: HAZARD.pumpkinRadius * 2 };
      state.items.push({ kind, x, y: FIELD.groundY - dims.height, ...dims, active: true, passed: false });
      if (stage >= 1 && random() < 0.25) {
        // A second bale far enough behind the first to land between them and jump again.
        state.items.push({ kind: KIND_HAY, x: x + 260, y: FIELD.groundY - HAZARD.hayHeight, width: HAZARD.hayWidth, height: HAZARD.hayHeight, active: true, passed: false });
      }
    } else if (roll < 0.52) {
      // A falling carving knife: dodge sideways, it sticks in the dirt.
      state.items.push({
        kind: KIND_KNIFE_FALL,
        x: 520 + random() * 620,
        y: -90,
        width: HAZARD.knifeWidth,
        height: HAZARD.knifeHeight,
        fallSpeed: HAZARD.knifeFallSpeed + stage * 60,
        active: true,
        passed: false,
      });
    } else if (roll < 0.64 && stage >= 1) {
      // A knife swinging from the barn beam: duck under it.
      state.items.push({
        kind: KIND_KNIFE_SWING,
        x,
        pivotY: FIELD.groundY - 240,
        length: HAZARD.swingLength,
        angle: -0.9,
        swingSpeed: 2.1 + stage * 0.3,
        phase: random() * Math.PI * 2,
        active: true,
        passed: false,
      });
    } else if (roll < 0.9) {
      // A row of corn to run through, low or at jump height.
      const high = random() < 0.4;
      const count = 3 + Math.floor(random() * 3);
      for (let i = 0; i < count; i += 1) {
        state.items.push({
          kind: KIND_CORN,
          x: x + i * 46,
          y: high ? FIELD.groundY - 190 : FIELD.groundY - CORN.height - 6,
          width: CORN.width,
          height: CORN.height,
          active: true,
          passed: false,
        });
      }
    } else {
      // A rare golden cob, worth four corns.
      state.items.push({
        kind: KIND_GOLDEN,
        x,
        y: FIELD.groundY - 200,
        width: CORN.width + 6,
        height: CORN.height + 6,
        active: true,
        passed: false,
      });
    }
    const difficulty = Math.min(1 + (state.time / DIFFICULTY.rampSeconds) * 0.5, DIFFICULTY.max);
    spawnTimer = (1.05 + random() * 0.75) / Math.sqrt(difficulty);
  }

  function hitPlayer(events) {
    if (state.player.invulnerable > 0) return events;
    state.lives -= 1;
    state.player.invulnerable = 1.5;
    state.combo = 0;
    state.farmerGap -= FARMER.stumbleLoss;
    state.sinceHit = 0;
    state.warned = false;
    addParticles(state.player.x + 38, state.player.y + 20, '#e8a33c', 14, 260);
    addParticles(state.player.x + 38, state.player.y + 20, '#ffffff', 8, 200);
    if (state.lives <= 0 || state.farmerGap <= FARMER.catchGap) {
      state.endReason = 'caught';
      return events | EVENT_HIT | EVENT_OVER;
    }
    return events | EVENT_HIT;
  }

  function boxesOverlap(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  function reset() {
    state.time = 0;
    state.distance = 0;
    state.score = 0;
    state.bonus = 0;
    state.combo = 0;
    state.comboTimer = 0;
    state.lives = LIVES;
    state.farmerGap = FARMER.startGap;
    state.sinceHit = 99;
    state.warned = false;
    state.stage = 0;
    state.speed = STAGES[0].speed;
    state.scroll = 0;
    state.endReason = null;
    state.player.x = TURKEY.x;
    state.player.y = FIELD.groundY - TURKEY.height;
    state.player.vy = 0;
    state.player.onGround = true;
    state.player.ducking = false;
    state.player.invulnerable = 0;
    state.player.runPhase = 0;
    state.player.airJumps = 0;
    state.items.length = 0;
    state.particles.length = 0;
    spawnTimer = 1.2;
  }

  /**
   * Advance the world one fixed step. `move` is -1, 0 or 1; `duck` holds a duck;
   * `jump` is a one-shot jump press. With `attract` the turkey jogs in place and
   * nothing spawns, for the title screen backdrop. Returns an EVENT_* bitmask.
   */
  function step(dt, move, duck, jump, attract) {
    let events = 0;
    state.time += dt;
    const player = state.player;

    if (attract) {
      state.scroll += 120 * dt;
      player.runPhase += dt * 9;
      return events;
    }

    // Speed and stage grow with the distance covered.
    state.stage = stageFor(state.distance);
    const speedFactor = Math.min(1 + (state.time / DIFFICULTY.rampSeconds) * 0.35, 1.6);
    state.speed = STAGES[state.stage].speed * speedFactor;
    state.scroll += state.speed * dt;
    state.distance += (state.speed * dt) / 50;
    state.score = Math.floor(state.distance) * 10 + state.bonus;
    state.sinceHit += dt;
    if (state.sinceHit > 2.5 && state.farmerGap < FARMER.startGap) {
      state.farmerGap = Math.min(FARMER.startGap, state.farmerGap + FARMER.recoverPerSecond * dt);
    }
    if (state.farmerGap < 80 && !state.warned) {
      state.warned = true;
      events |= EVENT_WARN;
    }
    if (state.farmerGap > 130) state.warned = false;

    // The turkey: steer, jump, duck, fall. A second jump in the air saves a
    // mistimed first jump — the turkey flaps and gains height again.
    player.x = Math.min(TURKEY.maxX, Math.max(TURKEY.minX, player.x + move * TURKEY.runSpeed * dt));
    player.ducking = duck && player.onGround;
    if (jump && !player.ducking) {
      if (player.onGround) {
        player.vy = TURKEY.jumpVelocity;
        player.onGround = false;
      } else if (player.airJumps < 1) {
        player.airJumps += 1;
        player.vy = TURKEY.airJumpVelocity;
        addParticles(player.x + 38, player.y + 50, '#ffffff', 8, 120);
      }
    }
    player.vy += TURKEY.gravity * dt;
    player.y += player.vy * dt;
    const floorY = FIELD.groundY - TURKEY.height;
    if (player.y >= floorY) {
      player.y = floorY;
      player.vy = 0;
      player.onGround = true;
      player.airJumps = 0;
    }
    if (player.invulnerable > 0) player.invulnerable -= dt;
    player.runPhase += dt * (player.onGround ? 11 : 4);
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }

    // Spawning.
    spawnTimer -= dt;
    if (spawnTimer <= 0) spawnPattern();

    // Items: scroll, fall, swing, collide, collect.
    const box = playerBox();
    for (let i = 0; i < state.items.length; i += 1) {
      const item = state.items[i];
      if (!item.active) continue;
      if (item.kind === KIND_KNIFE_FALL) {
        item.y += item.fallSpeed * dt;
        if (item.y > FIELD.groundY - 10) item.active = false;
      } else if (item.kind === KIND_KNIFE_SWING) {
        item.x -= state.speed * dt;
        item.angle = Math.sin(state.time * item.swingSpeed + item.phase) * 0.9;
        const bladeX = item.x + Math.sin(item.angle) * item.length;
        const bladeY = item.pivotY + Math.cos(item.angle) * item.length;
        // Blade tip is a circle; the turkey ducks under its lowest swing.
        const closestX = Math.max(box.x, Math.min(bladeX, box.x + box.width));
        const closestY = Math.max(box.y, Math.min(bladeY, box.y + box.height));
        const dx = bladeX - closestX;
        const dy = bladeY - closestY;
        if (dx * dx + dy * dy < 30 * 30) events = hitPlayer(events);
        if (item.x < -160) item.active = false;
        continue;
      } else {
        item.x -= state.speed * dt;
        if (item.kind === KIND_PUMPKIN) item.roll = (item.roll ?? 0) + (state.speed * dt) / HAZARD.pumpkinRadius;
        if (item.x + item.width < -80) item.active = false;
      }
      if (!item.active) continue;
      if (item.kind === KIND_CORN || item.kind === KIND_GOLDEN) {
        if (boxesOverlap(box, item)) {
          item.active = false;
          state.combo += 1;
          state.comboTimer = 3;
          const points = item.kind === KIND_GOLDEN ? CORN.goldenPoints : CORN.points;
          state.bonus += points * (1 + Math.floor(state.combo / 4));
          addParticles(item.x + 15, item.y + 15, item.kind === KIND_GOLDEN ? '#ffe066' : '#f2c94c', 8, 140);
          events |= item.kind === KIND_GOLDEN ? EVENT_GOLDEN : EVENT_PICKUP;
        }
        continue;
      }
      if (boxesOverlap(box, item)) {
        events = hitPlayer(events);
        item.active = false;
        if (events & EVENT_OVER) break;
      } else if (!item.passed && item.x + item.width < player.x) {
        item.passed = true;
        state.bonus += 5;
      }
    }
    state.items = state.items.filter((item) => item.active);

    // Particles.
    for (let i = 0; i < state.particles.length; i += 1) {
      const p = state.particles[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 500 * dt;
    }
    state.particles = state.particles.filter((p) => p.age < p.life);

    // The escape: reach the forest gate at the end of the kitchen.
    if (state.distance >= ESCAPE_DISTANCE && state.endReason === null) {
      state.endReason = 'escaped';
      return events | EVENT_OVER;
    }
    return events;
  }

  return { state, reset, step };
}
