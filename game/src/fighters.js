// One fighter: physics, the state machine (idle / walk / jump / block / attack /
// hitstun / blockstun / ko / win) and the move table. Combat (hits, rounds,
// projectiles) lives in combat.js; this file only moves one body around.

import { FIELD, FIGHTER, MOVES, SPECIALS } from './config.js';

const STAGE_MIN_X = 70;
const STAGE_MAX_X = FIELD.width - 70;

/** Frames of hitstop a landed hit of this weight freezes the fight for. */
export function hitstopFrames(move) {
  if (!move) return 0;
  if (move.damage >= 12) return 7;
  if (move.damage >= 8) return 5;
  return 3;
}

export function createFighter(def, x, facing) {
  return {
    def,
    x,
    y: FIELD.groundY,
    vx: 0,
    vy: 0,
    facing,
    onGround: true,
    health: FIGHTER.maxHealth,
    meter: 0,
    roundsWon: 0,
    state: 'idle',
    stateFrame: 0,
    move: null,
    moveKey: null,
    moveHitDone: false,
    charging: false,
    blocking: false,
    attackId: 0,
    /** Sound + spawn requests for combat.js to consume this step. */
    events: [],
    walkPhase: 0,
  };
}

export function resetFighter(f, x, facing) {
  f.x = x;
  f.y = FIELD.groundY;
  f.vx = 0;
  f.vy = 0;
  f.facing = facing;
  f.onGround = true;
  f.health = FIGHTER.maxHealth;
  f.meter = Math.min(f.meter, FIGHTER.maxMeter);
  f.state = 'idle';
  f.stateFrame = 0;
  f.move = null;
  f.moveKey = null;
  f.moveHitDone = false;
  f.charging = false;
  f.blocking = false;
  f.events.length = 0;
}

/** The move a pad button starts: jab / kick / heavy, or the fighter's special. */
export function moveForButton(f, button) {
  if (button === 'special') return { special: true, def: SPECIALS[f.def.id === 'kira' ? 'foxfire' : 'charge'] };
  const key = f.def[button];
  return { special: false, key, def: MOVES[key] };
}

function startMove(f, button) {
  const picked = moveForButton(f, button);
  if (picked.special) {
    if (f.meter < FIGHTER.specialCost) {
      f.events.push('deny');
      return false;
    }
    f.meter -= FIGHTER.specialCost;
    f.state = 'attack';
    f.stateFrame = 0;
    f.move = null;
    f.moveKey = 'special';
    f.moveHitDone = false;
    f.attackId += 1;
    f.charging = f.def.id === 'bram';
    f.events.push('special');
    return true;
  }
  f.state = 'attack';
  f.stateFrame = 0;
  f.move = picked.def;
  f.moveKey = picked.key;
  f.moveHitDone = false;
  f.attackId += 1;
  f.events.push('whiff');
  return true;
}

/** Apply a hit: blocked hits chip and push; clean hits hurt, stun and launch. */
export function takeHit(f, damage, knockback, stunFrames, blocked, chip) {
  if (f.state === 'ko') return;
  if (blocked) {
    f.health = Math.max(1, f.health - chip);
    f.state = 'blockstun';
    f.stateFrame = 0;
    f.move = null;
    f.moveKey = null;
    f.blockstun = stunFrames;
    f.vx = knockback * 0.35 * -f.facing;
    f.events.push('block');
    return;
  }
  f.health = Math.max(0, f.health - damage);
  f.state = f.health <= 0 ? 'ko' : 'hitstun';
  f.stateFrame = 0;
  f.move = null;
  f.moveKey = null;
  f.hitstun = stunFrames;
  f.vx = knockback * -f.facing;
  f.vy = 0;
  f.events.push(f.health <= 0 ? 'ko' : 'punch');
}

/** Gain meter, capped. */
export function gainMeter(f, amount) {
  f.meter = Math.min(FIGHTER.maxMeter, f.meter + amount);
}

/** Advance one fighter one fixed step. `pad` is this player's input; `foe` the other fighter. */
export function updateFighter(f, pad, foe, frozen) {
  f.events.length = 0;
  if (frozen) return;
  if (f.state === 'ko' || f.state === 'win') {
    f.stateFrame += 1;
    applyPhysics(f);
    return;
  }
  // Face the foe whenever free to act.
  if (f.state !== 'attack' && f.state !== 'hitstun' && f.state !== 'blockstun') {
    f.facing = foe.x >= f.x ? 1 : -1;
  }
  f.blocking = false;

  switch (f.state) {
    case 'hitstun': {
      f.stateFrame += 1;
      if (f.stateFrame >= (f.hitstun ?? 10)) {
        f.state = 'idle';
        f.stateFrame = 0;
        f.vx = 0;
      }
      break;
    }
    case 'blockstun': {
      f.stateFrame += 1;
      if (f.stateFrame >= (f.blockstun ?? 8)) {
        f.state = 'idle';
        f.stateFrame = 0;
        f.vx = 0;
      }
      break;
    }
    case 'attack': {
      f.stateFrame += 1;
      if (f.moveKey === 'special' && f.charging) {
        // Stone Charge: drive forward through the active window.
        const spec = SPECIALS.charge;
        if (f.stateFrame >= spec.startup && f.stateFrame < spec.startup + 10) {
          f.vx = spec.speed * f.facing;
        } else {
          f.vx = 0;
        }
        const total = spec.startup + 10 + spec.recovery;
        if (f.stateFrame >= total) {
          f.state = 'idle';
          f.stateFrame = 0;
          f.charging = false;
          f.moveKey = null;
          f.vx = 0;
        }
      } else if (f.move) {
        const total = f.move.startup + f.move.active + f.move.recovery;
        if (f.stateFrame >= total) {
          f.state = 'idle';
          f.stateFrame = 0;
          f.move = null;
          f.moveKey = null;
        }
      } else if (f.moveKey === 'special') {
        // Foxfire: the bolt leaves on the startup frame, then recover.
        const spec = SPECIALS.foxfire;
        if (f.stateFrame === spec.startup) f.events.push('spawn-foxfire');
        if (f.stateFrame >= spec.startup + spec.recovery) {
          f.state = 'idle';
          f.stateFrame = 0;
          f.moveKey = null;
        }
      }
      break;
    }
    default: {
      // Free to act: walk, jump, block, or start a move.
      const dir = (pad.right ? 1 : 0) - (pad.left ? 1 : 0);
      if (pad.block && f.onGround) {
        f.blocking = true;
        f.state = 'block';
        f.vx = 0;
      } else if (pad.jab) {
        startMove(f, 'jab');
      } else if (pad.kick) {
        startMove(f, 'kick');
      } else if (pad.special) {
        startMove(f, 'special');
      } else if (pad.jump && f.onGround) {
        f.vy = -f.def.jumpSpeed;
        f.onGround = false;
        f.state = 'jump';
        f.events.push('jump');
      } else if (dir !== 0) {
        f.state = 'walk';
        f.walkPhase += 1;
        f.vx = dir * f.def.walkSpeed;
      } else {
        f.state = 'idle';
        f.vx = 0;
      }
      f.stateFrame += 1;
      break;
    }
  }
  applyPhysics(f);
}

function applyPhysics(f) {
  if (!f.onGround) {
    f.vy += FIGHTER.gravity * (1 / 60);
    f.y += f.vy * (1 / 60);
    if (f.y >= FIELD.groundY) {
      f.y = FIELD.groundY;
      f.vy = 0;
      f.onGround = true;
      if (f.state === 'jump') {
        f.state = 'idle';
        f.stateFrame = 0;
      }
    }
  }
  f.x += f.vx * (1 / 60);
  if (f.state === 'hitstun' || f.state === 'blockstun') {
    f.vx *= 0.86;
    if (Math.abs(f.vx) < 8) f.vx = 0;
  }
  if (f.x < STAGE_MIN_X) f.x = STAGE_MIN_X;
  if (f.x > STAGE_MAX_X) f.x = STAGE_MAX_X;
}

/** Keep the fighters from walking through each other. */
export function separateFighters(a, b) {
  const minGap = 64;
  const gap = b.x - a.x;
  if (Math.abs(gap) >= minGap) return;
  if (a.state === 'ko' || b.state === 'ko') return;
  const push = (minGap - Math.abs(gap)) / 2;
  const dir = gap >= 0 ? 1 : -1;
  a.x = Math.max(STAGE_MIN_X, a.x - push * dir);
  b.x = Math.min(STAGE_MAX_X, b.x + push * dir);
}
