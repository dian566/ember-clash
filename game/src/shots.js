// Staged scenes for screenshots: ?shot=start|fight|clash|ko (with &seed=N) puts
// the match in a fixed, readable pose instead of running the loop, paints it
// twice and sets window.__shotReady. The scenes use the real game state, so
// every screenshot is a true render of the game's own code.

import { FIELD, FIGHTER } from './config.js';
import { PHASE_FIGHT, PHASE_MATCH_END, PHASE_ROUND_END, createMatch, startMatch } from './combat.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Build the match for a named shot; returns { match, screen }. */
export function stageShot(name, seed) {
  const match = createMatch(seed);
  startMatch(match);
  const [kira, bram] = match.fighters;

  if (name === 'start') {
    return { match, screen: SCREEN_TITLE };
  }
  if (name === 'fight') {
    match.phase = PHASE_FIGHT;
    match.phaseFrame = 10;
    match.timerFrames = 47 * 60;
    kira.x = 520;
    bram.x = 700;
    kira.health = 68;
    bram.health = 74;
    kira.meter = 62;
    bram.meter = 34;
    kira.state = 'attack';
    kira.stateFrame = 9; // Tail Sweep, mid-swing.
    kira.moveKey = 'sweep';
    kira.move = { damage: 8, range: 126, startup: 9, active: 4, recovery: 16, hitstun: 16, blockstun: 10, knockback: 200, chip: 1 };
    bram.state = 'hitstun';
    bram.stateFrame = 4;
    bram.hitstun = 16;
    bram.health = 74;
    for (let i = 0; i < 16; i += 1) {
      match.particles.push({
        x: 640 + (i % 5) * 12 - 24, y: FIELD.groundY - 110 + ((i * 7) % 40) - 20,
        vx: (i - 8) * 14, vy: -60 - (i % 4) * 20, life: 20, maxLife: 26, size: 5, color: '#ffe066',
      });
    }
    match.floats.push({ x: 660, y: FIELD.groundY - 170, text: '-8', color: '#ffe066', life: 40 });
    return { match, screen: SCREEN_PLAY };
  }
  if (name === 'clash') {
    match.phase = PHASE_FIGHT;
    match.phaseFrame = 10;
    match.timerFrames = 32 * 60;
    kira.x = 470;
    bram.x = 800;
    kira.health = 55;
    bram.health = 49;
    kira.meter = 12;
    bram.meter = 8;
    kira.state = 'attack';
    kira.stateFrame = 15; // Foxfire just left her paw.
    kira.moveKey = 'special';
    bram.state = 'attack';
    bram.stateFrame = 14; // Stone Charge, driving forward.
    bram.moveKey = 'special';
    bram.charging = true;
    match.projectiles.push({
      x: 620, y: FIELD.groundY - 116, vx: 620, damage: 11, size: 26, owner: kira, age: 3, alive: true,
    });
    for (let i = 0; i < 20; i += 1) {
      match.particles.push({
        x: 600 + (i % 6) * 10 - 25, y: FIELD.groundY - 116 + ((i * 11) % 50) - 25,
        vx: (i - 10) * 18, vy: -80 - (i % 5) * 16, life: 22, maxLife: 26, size: 5, color: i % 2 ? '#ff9a3c' : '#ffe066',
      });
    }
    match.floats.push({ x: 620, y: FIELD.groundY - 190, text: 'FOXFIRE!', color: '#ffb347', life: 40 });
    return { match, screen: SCREEN_PLAY };
  }
  if (name === 'ko') {
    match.phase = PHASE_ROUND_END;
    match.phaseFrame = 30;
    match.timerFrames = 18 * 60;
    match.round = 2;
    kira.roundsWon = 1;
    bram.roundsWon = 1;
    kira.health = 41;
    bram.health = 0;
    kira.meter = 88;
    kira.state = 'win';
    kira.stateFrame = 20;
    kira.x = 560;
    bram.state = 'ko';
    bram.stateFrame = 40;
    bram.x = 760;
    match.roundWinner = kira;
    for (let i = 0; i < 24; i += 1) {
      match.particles.push({
        x: 760 + (i % 6) * 14 - 35, y: FIELD.groundY - 60 + ((i * 13) % 60) - 30,
        vx: (i - 12) * 16, vy: -90 - (i % 5) * 18, life: 22, maxLife: 26, size: 6, color: '#ffe066',
      });
    }
    match.floats.push({ x: 700, y: FIELD.groundY - 200, text: '-13', color: '#ffe066', life: 30 });
    return { match, screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    match.phase = PHASE_MATCH_END;
    match.phaseFrame = 10;
    match.round = 3;
    kira.roundsWon = 2;
    bram.roundsWon = 1;
    kira.health = 23;
    bram.health = 0;
    kira.state = 'win';
    kira.stateFrame = 30;
    kira.x = 560;
    bram.state = 'ko';
    bram.stateFrame = 60;
    bram.x = 780;
    match.roundWinner = kira;
    match.matchWinner = kira;
    return { match, screen: SCREEN_OVER };
  }
  return { match, screen: SCREEN_TITLE };
}

/** The shot names the README and shots.json use, in cover order. */
export const SHOT_NAMES = ['start', 'fight', 'clash', 'ko'];
