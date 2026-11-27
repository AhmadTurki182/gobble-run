// Gobble Run's renderer: every pixel is drawn here — the autumn farm, the turkey,
// the farmer, the hazards, the HUD and the screens. The playfield is a fixed
// 1280x720 logical area, scaled to the window.

import { ESCAPE_DISTANCE, FARMER, FIELD, HAZARD, PALETTE, STAGES, TURKEY } from './config.js';
import { KIND_CORN, KIND_FENCE, KIND_GOLDEN, KIND_HAY, KIND_KNIFE_FALL, KIND_KNIFE_SWING, KIND_OVEN, KIND_PUMPKIN } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const ratio = window.devicePixelRatio || 1;
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.floor(width * ratio);
    canvas.height = Math.floor(height * ratio);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const offsetX = (canvas.width - FIELD.width * scale) / 2;
    const offsetY = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    ctx.fillStyle = '#241608';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  function drawBackground(state) {
    const scroll = state.scroll;
    // Autumn sky.
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY + 2);
    // Sun.
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(1080, 110, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 233, 168, 0.35)';
    ctx.beginPath();
    ctx.arc(1080, 110, 74, 0, Math.PI * 2);
    ctx.fill();
    // Clouds, drifting slowly.
    ctx.fillStyle = 'rgba(255, 246, 232, 0.85)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 360 - scroll * 0.08) % 1400 + 1400) % 1400 - 60;
      const cy = 70 + i * 46;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 62, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 44, cy + 6, 44, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Far hills.
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, 470);
    for (let x = 0; x <= FIELD.width; x += 80) {
      ctx.lineTo(x, 470 - Math.sin((x + scroll * 0.15) * 0.004) * 46 - 20);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.lineTo(0, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    // Barn on the far hill, then trees.
    const barnX = 900 - ((scroll * 0.15) % 1500);
    ctx.fillStyle = PALETTE.barn;
    ctx.fillRect(barnX, 380, 130, 90);
    ctx.fillStyle = PALETTE.barnRoof;
    ctx.beginPath();
    ctx.moveTo(barnX - 10, 382);
    ctx.lineTo(barnX + 65, 330);
    ctx.lineTo(barnX + 140, 382);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff6e8';
    ctx.fillRect(barnX + 52, 420, 26, 50);
    ctx.fillStyle = PALETTE.tree;
    for (let i = 0; i < 6; i += 1) {
      const tx = ((i * 260 - scroll * 0.3) % 1500 + 1500) % 1500 - 100;
      ctx.beginPath();
      ctx.arc(tx, 430, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.treeDark;
      ctx.fillRect(tx - 5, 430, 10, 44);
      ctx.fillStyle = PALETTE.tree;
    }
    // Near hill and fence posts scrolling past.
    ctx.fillStyle = PALETTE.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, 540);
    for (let x = 0; x <= FIELD.width; x += 90) {
      ctx.lineTo(x, 540 - Math.sin((x + scroll * 0.4) * 0.006) * 18);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.lineTo(0, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.fence;
    for (let x = -((scroll * 0.9) % 120); x < FIELD.width + 120; x += 120) {
      ctx.fillRect(x, 520, 10, 62);
      ctx.fillRect(x + 10, 528, 110, 8);
      ctx.fillRect(x + 10, 552, 110, 8);
    }
    // Ground.
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.groundTop;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
    ctx.fillStyle = PALETTE.grass;
    for (let x = -((scroll) % 46); x < FIELD.width; x += 46) {
      ctx.beginPath();
      ctx.moveTo(x, FIELD.groundY + 10);
      ctx.lineTo(x + 6, FIELD.groundY - 4);
      ctx.lineTo(x + 12, FIELD.groundY + 10);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawTurkey(x, y, phase, ducking, invulnerable, time) {
    if (invulnerable > 0 && Math.floor(time * 14) % 2 === 0) return;
    ctx.save();
    ctx.translate(x, y);
    const bob = Math.sin(phase) * 2;
    // Tail fan.
    for (let i = 0; i < 4; i += 1) {
      const angle = -0.9 + i * 0.6;
      ctx.save();
      ctx.translate(8, 22 + bob);
      ctx.rotate(angle);
      ctx.fillStyle = PALETTE.turkeyTail[i];
      ctx.beginPath();
      ctx.ellipse(-16, -22, 10, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body, with a dark outline so it reads against the brown ground.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(34, 30 + bob, 34, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3a2410';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Cream belly.
    ctx.fillStyle = '#e8d9b0';
    ctx.beginPath();
    ctx.ellipse(38, 40 + bob, 16, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing.
    ctx.fillStyle = PALETTE.turkeyWing;
    ctx.beginPath();
    ctx.ellipse(28, 28 + bob, 18, 12, -0.4, 0, Math.PI * 2);
    ctx.fill();
    if (!ducking) {
      // Legs, running.
      const swing = Math.sin(phase) * 10;
      ctx.strokeStyle = PALETTE.turkeyLeg;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(28, 52 + bob);
      ctx.lineTo(24 + swing, 66);
      ctx.moveTo(44, 52 + bob);
      ctx.lineTo(48 - swing, 66);
      ctx.stroke();
    }
    // Head and neck.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.fillRect(58, 2 + bob, 10, 22);
    ctx.fillStyle = PALETTE.turkeyHead;
    ctx.beginPath();
    ctx.arc(64, 2 + bob, 13, 0, Math.PI * 2);
    ctx.fill();
    // Beak and wattle.
    ctx.fillStyle = PALETTE.turkeyBeak;
    ctx.beginPath();
    ctx.moveTo(76, 0 + bob);
    ctx.lineTo(88, 4 + bob);
    ctx.lineTo(76, 8 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyWattle;
    ctx.beginPath();
    ctx.ellipse(68, 12 + bob, 4, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // Eye.
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath();
    ctx.arc(67, -1 + bob, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFarmer(x, gap, time) {
    const bob = Math.sin(time * 10) * 3;
    ctx.save();
    ctx.translate(x, FIELD.groundY - 108 + bob);
    // Legs pumping.
    const swing = Math.sin(time * 10) * 12;
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(20, 78);
    ctx.lineTo(14 + swing, 106);
    ctx.moveTo(42, 78);
    ctx.lineTo(48 - swing, 106);
    ctx.stroke();
    // Body and overalls.
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fillRect(8, 34, 54, 48);
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(8, 56, 54, 28);
    ctx.fillRect(20, 34, 8, 24);
    ctx.fillRect(42, 34, 8, 24);
    // Reaching arms.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(58, 44);
    ctx.lineTo(82, 34 + Math.sin(time * 10) * 4);
    ctx.moveTo(58, 58);
    ctx.lineTo(80, 56);
    ctx.stroke();
    // Head.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(36, 20, 17, 0, Math.PI * 2);
    ctx.fill();
    // Straw hat.
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(36, 8, 30, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(36, 6, 15, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHatBand;
    ctx.fillRect(21, 4, 30, 5);
    // Angry eyes and moustache.
    ctx.strokeStyle = '#1c1c1c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(26, 16);
    ctx.lineTo(34, 19);
    ctx.moveTo(46, 16);
    ctx.lineTo(38, 19);
    ctx.stroke();
    ctx.fillStyle = '#5e3a1e';
    ctx.fillRect(30, 26, 14, 4);
    ctx.restore();
    if (gap < 80) {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = `900 22px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText("HE'S RIGHT BEHIND YOU!", FIELD.width / 2, 108);
    }
  }

  function drawHay(item) {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 2, item.height / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a87a28';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 2 - 8, item.height / 2 - 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(item.x + 12, item.y + 8);
    ctx.lineTo(item.x + item.width - 12, item.y + item.height - 8);
    ctx.moveTo(item.x + item.width - 12, item.y + 8);
    ctx.lineTo(item.x + 12, item.y + item.height - 8);
    ctx.stroke();
  }

  function drawFence(item) {
    ctx.fillStyle = PALETTE.fence;
    ctx.fillRect(item.x, item.y + 10, 8, item.height - 10);
    ctx.fillRect(item.x + item.width - 8, item.y + 10, 8, item.height - 10);
    ctx.fillRect(item.x, item.y + 16, item.width, 8);
    ctx.fillRect(item.x, item.y + 38, item.width, 8);
    ctx.beginPath();
    ctx.moveTo(item.x, item.y + 10);
    ctx.lineTo(item.x + item.width / 2, item.y);
    ctx.lineTo(item.x + item.width, item.y + 10);
    ctx.closePath();
    ctx.fill();
  }

  function drawOven(item, time) {
    const glow = 0.5 + Math.sin(time * 6) * 0.3;
    ctx.fillStyle = `rgba(255, 154, 31, ${0.25 * glow})`;
    ctx.beginPath();
    ctx.arc(item.x + item.width / 2, item.y + item.height / 2, 84, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.ovenBody;
    roundRect(ctx, item.x, item.y, item.width, item.height, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.ovenDoor;
    roundRect(ctx, item.x + 14, item.y + 30, item.width - 28, 40, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.ovenFire;
    ctx.beginPath();
    ctx.moveTo(item.x + 24, item.y + 62);
    ctx.quadraticCurveTo(item.x + 34, item.y + 38 + Math.sin(time * 9) * 5, item.x + 48, item.y + 62);
    ctx.quadraticCurveTo(item.x + 62, item.y + 38 - Math.sin(time * 9) * 5, item.x + 72, item.y + 62);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d7dce4';
    for (let i = 0; i < 3; i += 1) ctx.fillRect(item.x + 22 + i * 22, item.y + 12, 12, 5);
    ctx.fillStyle = PALETTE.ovenGlow;
    ctx.font = `900 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('HOT!', item.x + item.width / 2, item.y - 8);
  }

  function drawPumpkin(item) {
    ctx.save();
    ctx.translate(item.x + HAZARD.pumpkinRadius, item.y + HAZARD.pumpkinRadius);
    ctx.rotate(item.roll ?? 0);
    ctx.fillStyle = '#e8862e';
    ctx.beginPath();
    ctx.arc(0, 0, HAZARD.pumpkinRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b85c14';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.ellipse(i * 9, 0, 5, HAZARD.pumpkinRadius - 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#5d8a2a';
    ctx.fillRect(-3, -HAZARD.pumpkinRadius - 6, 6, 10);
    ctx.restore();
  }

  function drawKnifeFall(item) {
    ctx.save();
    ctx.translate(item.x + item.width / 2, item.y + item.height / 2);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-6, -32);
    ctx.lineTo(6, -32);
    ctx.lineTo(0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-5, -32, 10, 18);
    ctx.restore();
  }

  function drawKnifeSwing(item) {
    const bladeX = item.x + Math.sin(item.angle) * item.length;
    const bladeY = item.pivotY + Math.cos(item.angle) * item.length;
    // The beam the knife hangs from.
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(item.x - 70, item.pivotY - 14, 140, 12);
    ctx.strokeStyle = '#8a8a92';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(item.x, item.pivotY);
    ctx.lineTo(bladeX, bladeY);
    ctx.stroke();
    ctx.save();
    ctx.translate(bladeX, bladeY);
    ctx.rotate(item.angle);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-8, -26);
    ctx.lineTo(8, -26);
    ctx.lineTo(0, 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-6, -34, 12, 12);
    ctx.restore();
  }

  function drawCorn(item, golden) {
    ctx.save();
    ctx.translate(item.x + item.width / 2, item.y + item.height / 2);
    if (golden) {
      ctx.fillStyle = 'rgba(255, 224, 102, 0.4)';
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = golden ? PALETTE.goldCorn : PALETTE.corn;
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c99a1e';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 6 - 8, -10);
      ctx.lineTo(i * 6 - 8, 10);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.cornHusk;
    ctx.beginPath();
    ctx.moveTo(-10, 8);
    ctx.lineTo(-16, 20);
    ctx.lineTo(-4, 14);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10, 8);
    ctx.lineTo(16, 20);
    ctx.lineTo(4, 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      ctx.fillStyle = p.colour;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function heart(x, y, filled) {
    ctx.fillStyle = filled ? PALETTE.heart : 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    ctx.bezierCurveTo(x - 12, y - 4, x - 6, y - 14, x, y - 6);
    ctx.bezierCurveTo(x + 6, y - 14, x + 12, y - 4, x, y + 8);
    ctx.fill();
  }

  function drawHud(state, best) {
    const stageName = STAGES[state.stage].name;
    // Top panel.
    ctx.fillStyle = 'rgba(43, 29, 18, 0.72)';
    roundRect(ctx, 16, 14, 430, 86, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    ctx.font = `900 26px ${FONT}`;
    ctx.fillText(`SCORE ${state.score}`, 32, 48);
    ctx.font = `700 16px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`BEST ${Math.max(best, state.score)}`, 32, 76);
    if (state.combo >= 2) {
      ctx.fillStyle = PALETTE.goldCorn;
      ctx.font = `900 20px ${FONT}`;
      ctx.fillText(`COMBO x${state.combo}`, 300, 48);
    }
    // Distance progress, top centre.
    const barX = 480;
    const barW = 320;
    ctx.fillStyle = 'rgba(43, 29, 18, 0.72)';
    roundRect(ctx, barX - 10, 14, barW + 20, 86, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `900 18px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${stageName}  •  ${Math.floor(state.distance)}m / ${ESCAPE_DISTANCE}m`, barX + barW / 2, 40);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    roundRect(ctx, barX, 56, barW, 14, 7);
    ctx.fill();
    ctx.fillStyle = PALETTE.ovenGlow;
    roundRect(ctx, barX, 56, barW * Math.min(1, state.distance / ESCAPE_DISTANCE), 14, 7);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText('FOREST GATE', barX + barW / 2, 92);
    // Lives, top right.
    ctx.fillStyle = 'rgba(43, 29, 18, 0.72)';
    roundRect(ctx, FIELD.width - 176, 14, 160, 86, 12);
    ctx.fill();
    for (let i = 0; i < 3; i += 1) heart(FIELD.width - 146 + i * 48, 52, i < state.lives);
    // Farmer meter, left edge under the panel.
    ctx.fillStyle = 'rgba(43, 29, 18, 0.72)';
    roundRect(ctx, 16, 112, 200, 34, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `900 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('FARMER', 28, 134);
    const closeness = 1 - state.farmerGap / FARMER.startGap;
    ctx.fillStyle = closeness > 0.65 ? PALETTE.danger : PALETTE.ovenGlow;
    roundRect(ctx, 104, 120, 96 * closeness, 16, 8);
    ctx.fill();
  }

  function drawPanel(title, lines, accent) {
    ctx.fillStyle = 'rgba(20, 12, 6, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, FIELD.width / 2 - 330, 150, 660, 420, 18);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    roundRect(ctx, FIELD.width / 2 - 330, 150, 660, 420, 18);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.font = `900 54px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(title, FIELD.width / 2, 230);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `400 21px ${FONT}`;
    lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, 290 + i * 36));
  }

  function drawTitle(state, best) {
    drawBackground(state);
    // A big turkey on the title screen.
    drawTurkey(190, 420, state.time * 3, false, 0, state.time);
    drawFarmer(60, 230, state.time);
    ctx.fillStyle = 'rgba(20, 12, 6, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `900 96px ${FONT}`;
    ctx.fillText('GOBBLE RUN', FIELD.width / 2, 190);
    ctx.fillStyle = PALETTE.ovenGlow;
    ctx.font = `900 34px ${FONT}`;
    ctx.fillText('THE GREAT THANKSGIVING ESCAPE', FIELD.width / 2, 240);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `400 22px ${FONT}`;
    ctx.fillText('The farmer wants you for dinner. Run from the farmyard,', FIELD.width / 2, 320);
    ctx.fillText('through the barn, out of the kitchen — and reach the forest gate.', FIELD.width / 2, 350);
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText('← → move   •   SPACE / click jump   •   SPACE again mid-air: double jump', FIELD.width / 2, 420);
    ctx.fillText('↓ duck under the swinging knife   •   grab corn for points   •   a stumble brings the farmer closer!', FIELD.width / 2, 452);
    ctx.fillStyle = PALETTE.goldCorn;
    ctx.font = `900 28px ${FONT}`;
    const pulse = 0.7 + Math.sin(state.time * 4) * 0.3;
    ctx.globalAlpha = pulse;
    ctx.fillText('PRESS SPACE OR CLICK TO START', FIELD.width / 2, 520);
    ctx.globalAlpha = 1;
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `700 20px ${FONT}`;
      ctx.fillText(`BEST SCORE ${best}`, FIELD.width / 2, 560);
    }
  }

  function drawOver(state, best) {
    const escaped = state.endReason === 'escaped';
    drawPanel(
      escaped ? 'ESCAPED!' : 'CAUGHT!',
      escaped
        ? ['You made it through the kitchen and out the forest gate!', `Score ${state.score}  •  ${Math.floor(state.distance)}m run  •  Best ${Math.max(best, state.score)}`, 'The turkey lives to gobble another day.']
        : ['The farmer got you — dinner is served.', `Score ${state.score}  •  ${Math.floor(state.distance)}m run  •  Best ${Math.max(best, state.score)}`, 'Press R or click to run again.'],
      escaped ? PALETTE.goldCorn : PALETTE.danger,
    );
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 12, 6, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `900 54px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', FIELD.width / 2, 340);
    ctx.font = `400 22px ${FONT}`;
    ctx.fillText('Press P to keep running.', FIELD.width / 2, 390);
  }

  function draw(state, screen, best) {
    fit();
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }
    drawBackground(state);
    // Items behind the turkey first, then the farmer, then the turkey.
    for (const item of state.items) {
      if (item.kind === KIND_HAY) drawHay(item);
      else if (item.kind === KIND_FENCE) drawFence(item);
      else if (item.kind === KIND_OVEN) drawOven(item, state.time);
      else if (item.kind === KIND_PUMPKIN) drawPumpkin(item);
      else if (item.kind === KIND_KNIFE_FALL) drawKnifeFall(item);
      else if (item.kind === KIND_KNIFE_SWING) drawKnifeSwing(item);
      else if (item.kind === KIND_CORN) drawCorn(item, false);
      else if (item.kind === KIND_GOLDEN) drawCorn(item, true);
    }
    const player = state.player;
    drawFarmer(player.x - state.farmerGap - 70, state.farmerGap, state.time);
    drawTurkey(player.x, player.y, player.runPhase, player.ducking, player.invulnerable, state.time);
    drawParticles(state);
    drawHud(state, best);
    if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw };
}
