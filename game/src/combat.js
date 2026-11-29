// The match: rounds, the timer, projectiles, hit resolution, meter, hitstop,
// sparks and floating damage numbers. Fighters move in fighters.js; this file
// decides when a fist lands and when a round ends.

import { FIELD, FIGHTER, FIGHTERS, MOVES, ROUND_TIME, ROUNDS_TO_WIN, SPECIALS, STEP } from './config.js';
import { createFighter, gainMeter, hitstopFrames, resetFighter, separateFighters, takeHit, updateFighter } from './fighters.js';
import { createRandom, randomRange } from './random.js';

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

const INTRO_FRAMES = 75;
const ROUND_END_FRAMES = 170;

export function createMatch(seed) {
  const random = createRandom(seed);
  return {
    random,
    fighters: [
      createFighter(FIGHTERS.kira, 380, 1),
      createFighter(FIGHTERS.bram, 900, -1),
    ],
    round: 1,
    phase: PHASE_INTRO,
    phaseFrame: 0,
    timerFrames: ROUND_TIME * 60,
    roundWinner: null,
    matchWinner: null,
    projectiles: [],
    particles: [],
    floats: [],
    hitstop: 0,
    shake: 0,
    /** Sound names for main.js to play this step. */
    events: [],
  };
}

/** Start (or restart) the whole match: wins and meter reset. */
export function startMatch(match) {
  match.round = 1;
  match.phase = PHASE_INTRO;
  match.phaseFrame = 0;
  match.roundWinner = null;
  match.matchWinner = null;
  match.projectiles.length = 0;
  match.particles.length = 0;
  match.floats.length = 0;
  match.hitstop = 0;
  match.shake = 0;
  for (const f of match.fighters) {
    f.roundsWon = 0;
    f.meter = 0;
    resetFighter(f, f.def.id === 'kira' ? 380 : 900, f.def.id === 'kira' ? 1 : -1);
  }
}

function beginRound(match) {
  match.phase = PHASE_INTRO;
  match.phaseFrame = 0;
  match.timerFrames = ROUND_TIME * 60;
  match.roundWinner = null;
  match.projectiles.length = 0;
  match.floats.length = 0;
  match.hitstop = 0;
  resetFighter(match.fighters[0], 380, 1);
  resetFighter(match.fighters[1], 900, -1);
}

function addSparks(match, x, y, color, count, power) {
  for (let i = 0; i < count; i += 1) {
    const angle = match.random() * Math.PI * 2;
    const speed = randomRange(match.random, 60, 60 + power);
    match.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      life: randomRange(match.random, 12, 26),
      maxLife: 26,
      size: randomRange(match.random, 3, 7),
      color,
    });
  }
}

function addFloat(match, x, y, text, color) {
  match.floats.push({ x, y, text, color, life: 45 });
}

function contactPoint(attacker, defender) {
  return {
    x: defender.x - defender.facing * 30,
    y: FIELD.groundY - 110,
  };
}

function resolveMeleeHit(match, attacker, defender) {
  const move = attacker.moveKey === 'special' && attacker.charging
    ? { damage: SPECIALS.charge.damage, range: 150, hitstun: 20, blockstun: 13, knockback: 380, chip: 2 }
    : attacker.move;
  if (!move || attacker.moveHitDone) return;
  const inWindow = attacker.charging
    ? attacker.stateFrame >= SPECIALS.charge.startup && attacker.stateFrame < SPECIALS.charge.startup + 10
    : attacker.stateFrame >= move.startup && attacker.stateFrame < move.startup + move.active;
  if (!inWindow) return;
  const dx = Math.abs(defender.x - attacker.x);
  const dy = Math.abs(defender.y - attacker.y);
  if (dx > move.range || dy > 130) return;
  attacker.moveHitDone = true;
  landHit(match, attacker, defender, move);
}

function landHit(match, attacker, defender, move) {
  const blocked = defender.blocking && defender.onGround && defender.state !== 'hitstun';
  const point = contactPoint(attacker, defender);
  if (blocked) {
    takeHit(defender, 0, move.knockback, move.blockstun, true, move.chip);
    addSparks(match, point.x, point.y, '#9fd8ff', 8, 140);
    addFloat(match, point.x, point.y - 30, move.chip > 0 ? `BLOCK -${move.chip}` : 'BLOCK', '#9fd8ff');
    match.hitstop = 2;
    gainMeter(attacker, 4);
    gainMeter(defender, 4);
  } else {
    takeHit(defender, move.damage, move.knockback, move.hitstun, false, 0);
    addSparks(match, point.x, point.y, '#ffe066', move.damage >= 12 ? 22 : 14, move.damage >= 12 ? 320 : 220);
    addFloat(match, point.x, point.y - 30, `-${move.damage}`, '#ffe066');
    match.hitstop = hitstopFrames(move);
    match.shake = move.damage >= 12 ? 10 : 5;
    gainMeter(attacker, move.meter ?? 8);
    gainMeter(defender, 6);
    if (defender.health <= 0) endRound(match, attacker);
  }
}

function updateProjectiles(match) {
  const [a, b] = match.fighters;
  for (const p of match.projectiles) {
    if (!p.alive) continue;
    p.x += p.vx * STEP;
    p.age += 1;
    if (p.age % 2 === 0) {
      match.particles.push({ x: p.x, y: p.y, vx: randomRange(match.random, -30, 30), vy: randomRange(match.random, -40, 10), life: 14, maxLife: 14, size: 4, color: '#ff9a3c' });
    }
    const target = p.owner === a ? b : a;
    const dx = Math.abs(target.x - p.x);
    if (dx < 56 && Math.abs(target.y - p.y) < 150 && target.state !== 'ko') {
      p.alive = false;
      const move = { damage: p.damage, range: 0, hitstun: 16, blockstun: 10, knockback: 220, chip: 1, meter: 8 };
      landHit(match, p.owner, target, move);
      if (match.phase !== PHASE_FIGHT) return;
    }
    if (p.x < 20 || p.x > FIELD.width - 20) p.alive = false;
  }
  match.projectiles = match.projectiles.filter((p) => p.alive);
}

function endRound(match, winner) {
  match.phase = PHASE_ROUND_END;
  match.phaseFrame = 0;
  match.roundWinner = winner;
  winner.roundsWon += 1;
  winner.state = 'win';
  winner.stateFrame = 0;
  const loser = match.fighters.find((f) => f !== winner);
  if (loser.health > 0) {
    loser.state = 'ko';
    loser.stateFrame = 0;
  }
  match.events.push('ko');
  match.shake = 14;
  if (winner.roundsWon >= ROUNDS_TO_WIN) {
    match.matchWinner = winner;
  }
}

function updateParticles(match) {
  for (const p of match.particles) {
    p.x += p.vx * STEP;
    p.y += p.vy * STEP;
    p.vy += 500 * STEP;
    p.life -= 1;
  }
  match.particles = match.particles.filter((p) => p.life > 0);
  for (const f of match.floats) {
    f.y -= 0.7;
    f.life -= 1;
  }
  match.floats = match.floats.filter((f) => f.life > 0);
  if (match.shake > 0) match.shake = Math.max(0, match.shake - 0.6);
}

/** Advance the match one fixed step. `pads` is [pad1, pad2] from input.js. */
export function updateMatch(match, pads) {
  match.events.length = 0;
  updateParticles(match);
  if (match.hitstop > 0) {
    match.hitstop -= 1;
    return;
  }
  switch (match.phase) {
    case PHASE_INTRO: {
      match.phaseFrame += 1;
      if (match.phaseFrame === 1) match.events.push('bell');
      if (match.phaseFrame >= INTRO_FRAMES) {
        match.phase = PHASE_FIGHT;
        match.phaseFrame = 0;
        match.events.push('bell');
      }
      break;
    }
    case PHASE_FIGHT: {
      match.timerFrames -= 1;
      if (match.timerFrames <= 0) {
        match.timerFrames = 0;
        const [a, b] = match.fighters;
        if (a.health === b.health) {
          beginRound(match);
        } else {
          endRound(match, a.health > b.health ? a : b);
        }
        break;
      }
      const [f1, f2] = match.fighters;
      updateFighter(f1, pads[0], f2, false);
      updateFighter(f2, pads[1], f1, false);
      separateFighters(f1, f2);
      // Spawn foxfire bolts the fighters asked for.
      for (const f of match.fighters) {
        if (f.events.includes('spawn-foxfire')) {
          match.projectiles.push({
            x: f.x + f.facing * 64,
            y: FIELD.groundY - 116,
            vx: SPECIALS.foxfire.speed * f.facing,
            damage: SPECIALS.foxfire.damage,
            size: SPECIALS.foxfire.size,
            owner: f,
            age: 0,
            alive: true,
          });
          match.events.push('special');
        }
      }
      resolveMeleeHit(match, f1, f2);
      if (match.phase === PHASE_FIGHT) resolveMeleeHit(match, f2, f1);
      if (match.phase === PHASE_FIGHT) updateProjectiles(match);
      for (const f of match.fighters) {
        for (const e of f.events) {
          if (e === 'punch' || e === 'block' || e === 'jump' || e === 'whiff') match.events.push(e);
          if (e === 'special' && f.moveKey !== 'special') match.events.push(e);
        }
      }
      break;
    }
    case PHASE_ROUND_END: {
      match.phaseFrame += 1;
      const [f1, f2] = match.fighters;
      updateFighter(f1, { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false }, f2, false);
      updateFighter(f2, { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false }, f1, false);
      if (match.phaseFrame >= ROUND_END_FRAMES) {
        if (match.matchWinner) {
          match.phase = PHASE_MATCH_END;
          match.phaseFrame = 0;
          match.events.push('win');
        } else {
          match.round += 1;
          beginRound(match);
        }
      }
      break;
    }
    case PHASE_MATCH_END: {
      match.phaseFrame += 1;
      break;
    }
    default:
      break;
  }
}

/** Seconds left on the round clock, whole. */
export function timerSeconds(match) {
  return Math.ceil(match.timerFrames / 60);
}

/** The move table row the HUD names for a fighter's button (for the help screen). */
export function fighterMoves(f) {
  const def = f.def;
  const row = (key) => MOVES[key];
  return [
    { button: 'F / ,', name: row(def.jab).name, damage: row(def.jab).damage, range: row(def.jab).range },
    { button: 'G / .', name: row(def.kick).name, damage: row(def.kick).damage, range: row(def.kick).range },
    { button: 'H / /', name: def.id === 'kira' ? SPECIALS.foxfire.name : SPECIALS.charge.name, damage: def.id === 'kira' ? SPECIALS.foxfire.damage : SPECIALS.charge.damage, range: def.id === 'kira' ? 'full screen' : 150 },
  ];
}
