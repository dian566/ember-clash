// Everything the eye sees: the Lantern Isles stage, two vector-drawn fighters,
// health and meter bars, sparks, banners and the menus. All art is drawn by
// code — no images, no fonts fetched, nothing over the network.

import { FIELD, FIGHTER, PALETTE, DISPLAY_FONT, FONT } from './config.js';
import { PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END, timerSeconds } from './combat.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_HOWTO = 'howto';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const LANTERNS = [
  { x: 120, y: 150, r: 22, sway: 0.9 }, { x: 300, y: 120, r: 16, sway: 1.3 },
  { x: 520, y: 158, r: 20, sway: 0.7 }, { x: 760, y: 126, r: 16, sway: 1.1 },
  { x: 980, y: 152, r: 22, sway: 0.8 }, { x: 1160, y: 122, r: 17, sway: 1.2 },
];

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, font, align, baseline) {
  ctx.fillStyle = color;
  ctx.font = `${size}px ${font ?? FONT}`;
  ctx.textAlign = align ?? 'center';
  ctx.textBaseline = baseline ?? 'middle';
  ctx.fillText(str, x, y);
}

function outlineText(ctx, str, x, y, size, color, font, align) {
  ctx.font = `${size}px ${font ?? DISPLAY_FONT}`;
  ctx.textAlign = align ?? 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeStyle = 'rgba(20, 8, 30, 0.9)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = FIELD.width * dpr;
    canvas.height = FIELD.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  fit();
  window.addEventListener('resize', fit);

  function drawStage(time) {
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY + 2);
    // Low sun.
    const sun = ctx.createRadialGradient(640, 470, 10, 640, 470, 190);
    sun.addColorStop(0, 'rgba(255, 210, 63, 0.95)');
    sun.addColorStop(0.4, 'rgba(255, 150, 60, 0.55)');
    sun.addColorStop(1, 'rgba(255, 150, 60, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(380, 220, 520, 420);
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(640, 470, 62, 0, Math.PI * 2);
    ctx.fill();
    // Mountains.
    ctx.fillStyle = PALETTE.mountainFar;
    ctx.beginPath();
    ctx.moveTo(0, 560);
    ctx.lineTo(180, 380); ctx.lineTo(360, 540); ctx.lineTo(560, 400);
    ctx.lineTo(760, 560); ctx.lineTo(980, 390); ctx.lineTo(1180, 550);
    ctx.lineTo(1280, 470); ctx.lineTo(1280, 620); ctx.lineTo(0, 620);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.mountainNear;
    ctx.beginPath();
    ctx.moveTo(0, 600);
    ctx.lineTo(240, 480); ctx.lineTo(480, 590); ctx.lineTo(760, 470);
    ctx.lineTo(1020, 600); ctx.lineTo(1280, 500); ctx.lineTo(1280, 620);
    ctx.lineTo(0, 620);
    ctx.closePath();
    ctx.fill();
    // Stone gate silhouette.
    ctx.fillStyle = PALETTE.gate;
    ctx.fillRect(60, 300, 26, 320);
    ctx.fillRect(1194, 300, 26, 320);
    ctx.fillRect(40, 282, 66, 22);
    ctx.fillRect(1174, 282, 66, 22);
    // Lantern strings with a gentle sway.
    ctx.strokeStyle = 'rgba(20, 10, 26, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(86, 322);
    ctx.quadraticCurveTo(640, 210, 1194, 322);
    ctx.stroke();
    for (const l of LANTERNS) {
      const sway = Math.sin(time * l.sway + l.x) * 5;
      const x = l.x + sway;
      ctx.strokeStyle = 'rgba(20, 10, 26, 0.8)';
      ctx.beginPath();
      ctx.moveTo(x, 300 + Math.sin(l.x) * 8);
      ctx.lineTo(x, l.y);
      ctx.stroke();
      const glow = ctx.createRadialGradient(x, l.y, 2, x, l.y, l.r * 2.2);
      glow.addColorStop(0, 'rgba(255, 179, 71, 0.85)');
      glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - l.r * 2.2, l.y - l.r * 2.2, l.r * 4.4, l.r * 4.4);
      ctx.fillStyle = '#ff8c2e';
      ctx.beginPath();
      ctx.ellipse(x, l.y, l.r * 0.72, l.r, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(x - 2, l.y - l.r * 0.55, 4, l.r * 1.1);
    }
    // Wooden floor.
    ctx.fillStyle = PALETTE.floor;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.floorTop;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
    ctx.strokeStyle = PALETTE.floorLine;
    ctx.lineWidth = 2;
    for (let x = 0; x < FIELD.width; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, FIELD.groundY + 10);
      ctx.lineTo(x - 24, FIELD.height);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY + 52);
    ctx.lineTo(FIELD.width, FIELD.groundY + 52);
    ctx.stroke();
  }

  function drawShadow(f) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(f.x, FIELD.groundY + 8, 52, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  /** Attack reach: how far the striking limb extends right now (0..1). */
  function attackExtension(f) {
    if (f.state !== 'attack') return 0;
    if (f.moveKey === 'special') {
      if (f.charging) return 0.6;
      const spec = f.def.id === 'kira' ? 14 : 12;
      return f.stateFrame >= spec ? 0.7 : Math.min(1, f.stateFrame / spec) * 0.4;
    }
    if (!f.move) return 0;
    const { startup, active } = f.move;
    if (f.stateFrame < startup) return (f.stateFrame / startup) * 0.35;
    if (f.stateFrame < startup + active) return 1;
    return Math.max(0, 1 - (f.stateFrame - startup - active) / f.move.recovery);
  }

  function drawFighter(f, time) {
    const d = f.def;
    const dir = f.facing;
    drawShadow(f);
    ctx.save();
    ctx.translate(f.x, f.y);
    if (f.state === 'ko') {
      // Lying flat, stars circling.
      ctx.rotate(dir * Math.PI * 0.02);
      ctx.translate(0, -18);
      drawBodyLying(f, d);
      ctx.restore();
      return;
    }
    const bob = f.state === 'idle' ? Math.sin(time * 2.4 + f.x) * 2.5 : 0;
    const lean = f.state === 'hitstun' ? -0.22 * dir : f.state === 'attack' ? 0.14 * dir : 0;
    const jumpLift = f.onGround ? 0 : -Math.min(90, (FIELD.groundY - f.y) * 0.55);
    ctx.translate(0, bob + jumpLift);
    ctx.rotate(lean * 0.4);
    const ext = attackExtension(f);
    const blocking = f.state === 'block' || f.state === 'blockstun';
    // Tail (Kira) behind the body.
    if (d.id === 'kira') {
      ctx.fillStyle = d.dark;
      ctx.beginPath();
      ctx.moveTo(-dir * 18, -72);
      ctx.quadraticCurveTo(-dir * 62, -96 - Math.sin(time * 3 + f.x) * 6, -dir * 52, -46);
      ctx.quadraticCurveTo(-dir * 34, -52, -dir * 18, -56);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = d.light;
      ctx.beginPath();
      ctx.moveTo(-dir * 50, -52);
      ctx.quadraticCurveTo(-dir * 60, -72, -dir * 46, -66);
      ctx.quadraticCurveTo(-dir * 40, -54, -dir * 50, -52);
      ctx.closePath();
      ctx.fill();
    }
    // Legs.
    const walkSwing = f.state === 'walk' ? Math.sin(f.walkPhase * 0.45) * 14 : 0;
    const crouch = blocking ? 12 : 0;
    limb(ctx, -8, -78 + crouch, -14 + walkSwing, 0, 13, d.dark);
    limb(ctx, 8, -78 + crouch, 16 - walkSwing, 0, 13, d.dark);
    ctx.fillStyle = d.trim;
    ctx.fillRect(-20 + walkSwing, -6, 12, 7);
    ctx.fillRect(10 - walkSwing, -6, 12, 7);
    // Torso.
    ctx.fillStyle = d.body;
    rr(ctx, -26, -128 + crouch, 52, 56 + (blocking ? 6 : 0), 16);
    ctx.fill();
    ctx.fillStyle = d.dark;
    ctx.fillRect(-26, -86 + crouch, 52, 8);
    ctx.fillStyle = d.accent;
    ctx.fillRect(-26, -80 + crouch, 52, 4);
    // Bram's stone pauldrons.
    if (d.id === 'bram') {
      ctx.fillStyle = d.dark;
      ctx.beginPath();
      ctx.arc(-24, -122 + crouch, 15, 0, Math.PI * 2);
      ctx.arc(24, -122 + crouch, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = d.light;
      ctx.beginPath();
      ctx.arc(-24, -126 + crouch, 7, 0, Math.PI * 2);
      ctx.arc(24, -126 + crouch, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    // Back arm.
    limb(ctx, -dir * 6, -116 + crouch, -dir * 26, -84 + crouch, 11, d.dark);
    // Head.
    const headY = -146 + crouch;
    if (d.id === 'kira') {
      ctx.fillStyle = d.body;
      ctx.beginPath();
      ctx.moveTo(-20 * dir, headY + 4);
      ctx.lineTo(-30 * dir, headY - 26);
      ctx.lineTo(-6 * dir, headY - 10);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(20 * dir, headY + 4);
      ctx.lineTo(30 * dir, headY - 26);
      ctx.lineTo(6 * dir, headY - 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = d.light;
      ctx.beginPath();
      ctx.moveTo(-18 * dir, headY - 2);
      ctx.lineTo(-24 * dir, headY - 18);
      ctx.lineTo(-10 * dir, headY - 8);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(18 * dir, headY - 2);
      ctx.lineTo(24 * dir, headY - 18);
      ctx.lineTo(10 * dir, headY - 8);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = d.dark;
      ctx.beginPath();
      ctx.arc(-18, headY - 4, 9, 0, Math.PI * 2);
      ctx.arc(18, headY - 4, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = d.body;
    ctx.beginPath();
    ctx.arc(0, headY, 24, 0, Math.PI * 2);
    ctx.fill();
    // Face: eyes toward the foe, brow when attacking.
    const eyeX = 8 * dir;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(eyeX - 4, headY - 4, 5, 0, Math.PI * 2);
    ctx.arc(eyeX + 9, headY - 4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1026';
    ctx.beginPath();
    ctx.arc(eyeX - 2, headY - 4, 2.6, 0, Math.PI * 2);
    ctx.arc(eyeX + 11, headY - 4, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1a1026';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(eyeX - 10, headY - 13 - (f.state === 'attack' ? 3 : 0));
    ctx.lineTo(eyeX + 2, headY - 11);
    ctx.stroke();
    if (d.id === 'bram') {
      ctx.fillStyle = d.trim;
      ctx.fillRect(-4, headY - 24, 8, 18);
    } else {
      // Kira's ember scarf.
      ctx.fillStyle = d.accent;
      ctx.fillRect(-26, -128 + crouch, 52, 7);
      ctx.beginPath();
      ctx.moveTo(-dir * 20, -124 + crouch);
      ctx.lineTo(-dir * 44, -108 + Math.sin(time * 4) * 4);
      ctx.lineTo(-dir * 34, -120 + crouch);
      ctx.closePath();
      ctx.fill();
    }
    // Front arm / striking limb.
    const shoulderX = dir * 10;
    const shoulderY = -114 + crouch;
    if (f.state === 'attack' && f.moveKey) {
      const reach = 34 + ext * 52;
      const isKick = f.moveKey === 'kick' || (f.move && f.move.name === 'Tail Sweep') || (f.move && f.move.name === 'Quake Slam');
      if (isKick) {
        limb(ctx, 0, -70 + crouch, dir * reach, -58 + crouch, 13, d.dark);
        ctx.fillStyle = d.trim;
        ctx.fillRect(dir * reach - (dir > 0 ? 0 : 14), -64 + crouch, 14, 8);
      } else if (f.moveKey === 'special' && d.id === 'kira') {
        limb(ctx, shoulderX, shoulderY, shoulderX + dir * reach, shoulderY - 6, 11, d.body);
        const glow = ctx.createRadialGradient(shoulderX + dir * reach, shoulderY - 6, 2, shoulderX + dir * reach, shoulderY - 6, 26);
        glow.addColorStop(0, 'rgba(255, 210, 63, 0.95)');
        glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(shoulderX + dir * reach, shoulderY - 6, 26, 0, Math.PI * 2);
        ctx.fill();
      } else {
        limb(ctx, shoulderX, shoulderY, shoulderX + dir * reach, shoulderY + (f.move && f.move.name === 'Quake Slam' ? 26 : 2), 12, d.body);
        ctx.fillStyle = d.trim;
        ctx.beginPath();
        ctx.arc(shoulderX + dir * reach, shoulderY + 2, 9, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (blocking) {
      limb(ctx, shoulderX, shoulderY, shoulderX + dir * 26, shoulderY - 22, 11, d.body);
      limb(ctx, -dir * 8, shoulderY, dir * 18, shoulderY - 16, 11, d.dark);
      ctx.strokeStyle = 'rgba(159, 216, 255, 0.85)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(dir * 34, -96 + crouch, 34, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
    } else if (f.state === 'win') {
      limb(ctx, shoulderX, shoulderY, shoulderX + dir * 14, shoulderY - 52, 11, d.body);
      ctx.fillStyle = d.accent;
      ctx.beginPath();
      ctx.arc(shoulderX + dir * 14, shoulderY - 56, 8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const guardBob = Math.sin(time * 3 + f.x) * 3;
      limb(ctx, shoulderX, shoulderY, shoulderX + dir * 24, shoulderY + 10 + guardBob, 11, d.body);
    }
    ctx.restore();
  }

  function drawBodyLying(f, d) {
    const dir = f.facing;
    limb(ctx, -30, -8, 30, -8, 13, d.dark);
    ctx.fillStyle = d.body;
    rr(ctx, -44, -34, 88, 34, 14);
    ctx.fill();
    ctx.fillStyle = d.body;
    ctx.beginPath();
    ctx.arc(52 * dir, -20, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(52 * dir + 6 * dir, -26, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1026';
    ctx.beginPath();
    ctx.arc(52 * dir + 7 * dir, -26, 2, 0, Math.PI * 2);
    ctx.fill();
    // Dizzy stars.
    for (let i = 0; i < 3; i += 1) {
      const a = (f.stateFrame * 0.08 + i * 2.1);
      const sx = 52 * dir + Math.cos(a) * 30;
      const sy = -52 + Math.sin(a) * 10;
      ctx.fillStyle = PALETTE.spark;
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★', sx, sy);
    }
  }

  function healthColor(hp) {
    if (hp > 50) return PALETTE.healthFull;
    if (hp > 25) return PALETTE.healthMid;
    return PALETTE.healthLow;
  }

  function drawHud(match) {
    const [a, b] = match.fighters;
    const barW = 470;
    const barH = 24;
    const y = 26;
    // Name plates.
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, 24, y - 6, barW + 16, 78, 10);
    ctx.fill();
    rr(ctx, FIELD.width - 24 - barW - 16, y - 6, barW + 16, 78, 10);
    ctx.fill();
    // Health bars drain toward the centre.
    ctx.fillStyle = '#241a30';
    ctx.fillRect(32, y, barW, barH);
    ctx.fillRect(FIELD.width - 32 - barW, y, barW, barH);
    ctx.fillStyle = healthColor(a.health);
    const aW = Math.max(0, (barW * a.health) / FIGHTER.maxHealth);
    ctx.fillRect(32 + barW - aW, y, aW, barH);
    ctx.fillStyle = healthColor(b.health);
    const bW = Math.max(0, (barW * b.health) / FIGHTER.maxHealth);
    ctx.fillRect(FIELD.width - 32 - barW, y, bW, barH);
    ctx.strokeStyle = 'rgba(255, 243, 214, 0.6)';
    ctx.lineWidth = 2;
    ctx.strokeRect(32, y, barW, barH);
    ctx.strokeRect(FIELD.width - 32 - barW, y, barW, barH);
    text(ctx, a.def.name, 40, y + barH + 18, 17, a.def.light, DISPLAY_FONT, 'left');
    text(ctx, b.def.name, FIELD.width - 40, y + barH + 18, 17, b.def.light, DISPLAY_FONT, 'right');
    // Round pips sit on the name line, clear of the meter bar below.
    for (let i = 0; i < 2; i += 1) {
      ctx.fillStyle = i < a.roundsWon ? a.def.accent : 'rgba(255, 243, 214, 0.25)';
      ctx.beginPath();
      ctx.arc(118 + i * 24, y + barH + 18, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i < b.roundsWon ? b.def.accent : 'rgba(255, 243, 214, 0.25)';
      ctx.beginPath();
      ctx.arc(FIELD.width - 118 - i * 24, y + barH + 18, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    // Meter bars.
    const meterW = 300;
    ctx.fillStyle = '#241a30';
    ctx.fillRect(32, y + 58, meterW, 8);
    ctx.fillRect(FIELD.width - 32 - meterW, y + 58, meterW, 8);
    ctx.fillStyle = PALETTE.meter;
    ctx.fillRect(32, y + 58, (meterW * a.meter) / FIGHTER.maxMeter, 8);
    ctx.fillRect(FIELD.width - 32 - meterW + meterW * (1 - b.meter / FIGHTER.maxMeter), y + 58, (meterW * b.meter) / FIGHTER.maxMeter, 8);
    text(ctx, a.meter >= FIGHTER.specialCost ? 'SPECIAL READY — H' : 'METER', 32 + meterW + 10, y + 62, 11, a.meter >= FIGHTER.specialCost ? PALETTE.meter : PALETTE.muted, FONT, 'left');
    text(ctx, b.meter >= FIGHTER.specialCost ? 'SPECIAL READY — /' : 'METER', FIELD.width - 32 - meterW - 10, y + 62, 11, b.meter >= FIGHTER.specialCost ? PALETTE.meter : PALETTE.muted, FONT, 'right');
    // Timer.
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath();
    ctx.arc(FIELD.width / 2, 52, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.text;
    ctx.lineWidth = 3;
    ctx.stroke();
    const secs = timerSeconds(match);
    text(ctx, String(secs), FIELD.width / 2, 54, 30, secs <= 10 ? PALETTE.ko : PALETTE.text, DISPLAY_FONT);
    text(ctx, `ROUND ${match.round}`, FIELD.width / 2, 100, 13, PALETTE.muted, FONT);
  }

  function drawProjectiles(match) {
    for (const p of match.projectiles) {
      const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.size * 2);
      glow.addColorStop(0, 'rgba(255, 230, 120, 0.95)');
      glow.addColorStop(0.5, 'rgba(255, 140, 46, 0.6)');
      glow.addColorStop(1, 'rgba(255, 140, 46, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawParticles(match) {
    for (const p of match.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const f of match.floats) {
      ctx.globalAlpha = Math.max(0, f.life / 45);
      outlineText(ctx, f.text, f.x, f.y, 20, f.color, DISPLAY_FONT);
    }
    ctx.globalAlpha = 1;
  }

  function drawBanner(big, small) {
    ctx.fillStyle = 'rgba(16, 10, 26, 0.55)';
    ctx.fillRect(0, 250, FIELD.width, 150);
    outlineText(ctx, big, FIELD.width / 2, 305, 84, '#fff3d6', DISPLAY_FONT);
    if (small) text(ctx, small, FIELD.width / 2, 362, 20, PALETTE.muted, FONT);
  }

  function drawButton(b) {
    ctx.fillStyle = b.primary ? '#e8632c' : 'rgba(255, 243, 214, 0.12)';
    rr(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fill();
    ctx.strokeStyle = b.primary ? '#ffd23f' : 'rgba(255, 243, 214, 0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 22, '#fff3d6', DISPLAY_FONT);
  }

  function drawTitle(match, record, time) {
    drawStage(time);
    const [a, b] = match.fighters;
    // Posed fighters flanking the logo.
    const poseA = { ...a, x: 300, y: FIELD.groundY, state: 'idle', stateFrame: 0, move: null, moveKey: null, facing: 1, onGround: true, vx: 0, walkPhase: 0 };
    const poseB = { ...b, x: 980, y: FIELD.groundY, state: 'idle', stateFrame: 0, move: null, moveKey: null, facing: -1, onGround: true, vx: 0, walkPhase: 0 };
    drawFighter(poseA, time);
    drawFighter(poseB, time);
    outlineText(ctx, 'EMBER CLASH', FIELD.width / 2, 150, 92, '#ffd23f', DISPLAY_FONT);
    text(ctx, 'A two-player duel on the Lantern Isles', FIELD.width / 2, 212, 22, PALETTE.text, FONT);
    text(ctx, 'KIRA, the Ember Fox  •  BRAM, the Stone Badger', FIELD.width / 2, 244, 17, PALETTE.muted, FONT);
    const buttons = [
      { id: 'fight', label: '▶  FIGHT', x: FIELD.width / 2 - 260, y: 300, w: 240, h: 64, primary: true },
      { id: 'howto', label: 'HOW TO PLAY', x: FIELD.width / 2 + 20, y: 300, w: 240, h: 64, primary: false },
    ];
    for (const btn of buttons) drawButton(btn);
    // A dark panel keeps the control lines readable over the sun and mountains.
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, 330, 388, 620, 96, 12);
    ctx.fill();
    text(ctx, 'Player 1: A/D move · W jump · S block · F jab · G sweep · H foxfire', FIELD.width / 2, 408, 16, PALETTE.text, FONT);
    text(ctx, 'Player 2: ←/→ move · ↑ jump · ↓ block · , jab · . heavy · / charge', FIELD.width / 2, 434, 16, PALETTE.text, FONT);
    text(ctx, 'Best of 3 rounds · 60 second clock · first to 2 round wins takes the match', FIELD.width / 2, 464, 16, PALETTE.text, FONT);
    if (record && (record.kiraWins > 0 || record.bramWins > 0)) {
      text(ctx, `Match record — Kira ${record.kiraWins} · Bram ${record.bramWins}`, FIELD.width / 2, 512, 16, PALETTE.text, FONT);
    }
    text(ctx, 'Click FIGHT or press Enter · P pauses · M toggles music', FIELD.width / 2, 560, 14, PALETTE.muted, FONT);
    return buttons;
  }

  function drawHowto(match) {
    drawStage(0);
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, 140, 70, 1000, 560, 16);
    ctx.fill();
    outlineText(ctx, 'HOW TO PLAY', FIELD.width / 2, 118, 40, '#ffd23f', DISPLAY_FONT);
    text(ctx, 'Two fighters, one screen. Read your opponent, mind your range, spend your meter.', FIELD.width / 2, 158, 16, PALETTE.muted, FONT);
    const rows = [
      ['MOVE', 'KIRA (P1)', 'BRAM (P2)', 'WHAT IT DOES'],
      ['Jab', 'F — Ember Jab · 5 dmg', ', — Boulder Jab · 5 dmg', 'Fast, short reach. Interrupts.'],
      ['Kick', 'G — Tail Sweep · 8 dmg', '. — Heavy Blow · 12 dmg', 'Kira sweeps low; Bram swings hard.'],
      ['Special (50 meter)', 'H — Foxfire Bolt · 11 dmg', '/ — Stone Charge · 12 dmg', 'Fireball across the stage / a lunging shoulder.'],
      ['Block', 'Hold S', 'Hold ↓', 'No damage, 1 chip. Meter still builds.'],
      ['Jump', 'W', '↑', 'Dodge the fireball, cross over.'],
    ];
    let y = 200;
    for (let i = 0; i < rows.length; i += 1) {
      const r = rows[i];
      text(ctx, r[0], 180, y, i === 0 ? 15 : 17, i === 0 ? PALETTE.muted : PALETTE.text, i === 0 ? FONT : DISPLAY_FONT, 'left');
      text(ctx, r[1], 330, y, i === 0 ? 15 : 16, '#ffb347', FONT, 'left');
      text(ctx, r[2], 600, y, i === 0 ? 15 : 16, '#8fd0d8', FONT, 'left');
      text(ctx, r[3], 870, y, i === 0 ? 15 : 16, PALETTE.muted, FONT, 'left');
      y += i === 0 ? 34 : 44;
    }
    text(ctx, 'Hitstop freezes the fight on every clean hit. Blocked hits still build meter.', FIELD.width / 2, 520, 15, PALETTE.muted, FONT);
    text(ctx, 'Win the round by KO or by having more health when the clock hits zero.', FIELD.width / 2, 546, 15, PALETTE.muted, FONT);
    const buttons = [
      { id: 'back', label: '◀  BACK', x: FIELD.width / 2 - 220, y: 576, w: 200, h: 48, primary: false },
      { id: 'fight', label: '▶  FIGHT', x: FIELD.width / 2 + 20, y: 576, w: 200, h: 48, primary: true },
    ];
    for (const btn of buttons) drawButton(btn);
    return buttons;
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(16, 10, 26, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    outlineText(ctx, 'PAUSED', FIELD.width / 2, 260, 64, '#fff3d6', DISPLAY_FONT);
    text(ctx, 'Take a breath. The lanterns will wait.', FIELD.width / 2, 320, 18, PALETTE.muted, FONT);
    const buttons = [
      { id: 'resume', label: '▶  RESUME', x: FIELD.width / 2 - 260, y: 380, w: 240, h: 60, primary: true },
      { id: 'quit', label: 'QUIT TO TITLE', x: FIELD.width / 2 + 20, y: 380, w: 240, h: 60, primary: false },
    ];
    for (const btn of buttons) drawButton(btn);
    return buttons;
  }

  function drawMatchEnd(match) {
    const w = match.matchWinner;
    ctx.fillStyle = 'rgba(16, 10, 26, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    outlineText(ctx, `${w.def.name} WINS!`, FIELD.width / 2, 240, 76, w.def.accent, DISPLAY_FONT);
    text(ctx, w.def.title, FIELD.width / 2, 300, 20, PALETTE.text, FONT);
    text(ctx, `Rounds ${w.roundsWon} — ${match.fighters.find((f) => f !== w).roundsWon} · ${w.def.blurb}`, FIELD.width / 2, 336, 16, PALETTE.muted, FONT);
    const buttons = [
      { id: 'rematch', label: '↻  REMATCH', x: FIELD.width / 2 - 260, y: 400, w: 240, h: 60, primary: true },
      { id: 'menu', label: 'TITLE SCREEN', x: FIELD.width / 2 + 20, y: 400, w: 240, h: 60, primary: false },
    ];
    for (const btn of buttons) drawButton(btn);
    text(ctx, 'or press R for a rematch', FIELD.width / 2, 500, 15, PALETTE.muted, FONT);
    return buttons;
  }

  /** Paint one frame. Returns the clickable buttons on this screen. */
  function draw(state) {
    const { match, screen, record, time } = state;
    ctx.save();
    if (match.shake > 0 && screen === SCREEN_PLAY) {
      ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
    }
    if (screen === SCREEN_TITLE) return finish(drawTitle(match, record, time));
    if (screen === SCREEN_HOWTO) return finish(drawHowto(match));
    drawStage(time);
    for (const f of match.fighters) drawFighter(f, time);
    drawProjectiles(match);
    drawParticles(match);
    drawHud(match);
    let buttons = [];
    if (match.phase === PHASE_INTRO) {
      const n = match.phaseFrame;
      if (n < 50) drawBanner(`ROUND ${match.round}`, 'First to 2 rounds takes the match');
      else drawBanner('FIGHT!', '');
    } else if (match.phase === PHASE_ROUND_END) {
      const w = match.roundWinner;
      if (w) drawBanner('K.O.!', `${w.def.name} takes round ${match.round}`);
      else drawBanner('TIME!', 'Even health — the round is replayed');
    }
    if (screen === SCREEN_PAUSED) buttons = drawPaused();
    if (screen === SCREEN_OVER || match.phase === PHASE_MATCH_END) buttons = drawMatchEnd(match);
    return finish(buttons);

    function finish(buttonsOut) {
      ctx.restore();
      return buttonsOut;
    }
  }

  return { draw };
}
