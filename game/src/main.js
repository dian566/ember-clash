// Boot and the one loop: input is read every frame, the match advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between five screens: title, how to play,
// play, paused and match over.
// ?seed=N fixes the random pattern. ?shot=start|fight|clash|ko|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { RECORD_KEY, STEP } from './config.js';
import { createAudio } from './audio.js';
import { createRandom } from './random.js';
import { PHASE_FIGHT, PHASE_MATCH_END, createMatch, startMatch, updateMatch } from './combat.js';
import { ACTION_CONFIRM, ACTION_MUSIC, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_HOWTO, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();
const renderer = createRenderer(canvas);

function readRecord() {
  try {
    const raw = window.localStorage.getItem(RECORD_KEY);
    if (!raw) return { kiraWins: 0, bramWins: 0 };
    const parsed = JSON.parse(raw);
    return { kiraWins: parsed.kiraWins | 0, bramWins: parsed.bramWins | 0 };
  } catch {
    return { kiraWins: 0, bramWins: 0 };
  }
}

function saveRecord(record) {
  try {
    window.localStorage.setItem(RECORD_KEY, JSON.stringify(record));
  } catch {
    // Storage can be off (private windows): the record then lasts this visit only.
  }
}

function runShot(name) {
  const staged = stageShot(name, seed);
  const record = readRecord();
  let painted = 0;
  function paint() {
    renderer.draw({ match: staged.match, screen: staged.screen, record, time: 1.6 });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const match = createMatch(seed);
  let screen = SCREEN_TITLE;
  let record = readRecord();
  let buttons = [];
  let accumulator = 0;
  let last = performance.now();
  let time = 0;
  let shownMatchWinner = null;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each round.
  function announce(message) {
    status.textContent = message;
  }

  function playSounds() {
    for (const event of match.events) {
      if (event === 'punch') audio.sfx.punch(false);
      else if (event === 'block') audio.sfx.block();
      else if (event === 'jump') audio.sfx.jump();
      else if (event === 'whiff') audio.sfx.whiff();
      else if (event === 'special') audio.sfx.special();
      else if (event === 'bell') audio.sfx.bell();
      else if (event === 'ko') audio.sfx.ko();
      else if (event === 'win') audio.sfx.win();
    }
  }

  function startFight() {
    audio.unlock();
    startMatch(match);
    shownMatchWinner = null;
    screen = SCREEN_PLAY;
    announce('Round 1. Kira versus Bram. Fight!');
  }

  function backToTitle() {
    screen = SCREEN_TITLE;
    announce('Ember Clash. Press Enter or click Fight to start.');
  }

  function recordWin() {
    const winner = match.matchWinner;
    if (!winner || shownMatchWinner === winner) return;
    shownMatchWinner = winner;
    if (winner.def.id === 'kira') record.kiraWins += 1;
    else record.bramWins += 1;
    saveRecord(record);
    announce(`${winner.def.name} wins the match!`);
  }

  function clickButtonAt(click) {
    if (!click) return null;
    for (const b of buttons) {
      if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) return b.id;
    }
    return null;
  }

  function handleMenus() {
    const actions = input.takeActions();
    const click = input.takeClick();
    if (actions & ACTION_MUSIC) {
      const on = audio.toggleMusic();
      announce(on ? 'Music on.' : 'Music off.');
    }
    const clicked = clickButtonAt(click);
    if (screen === SCREEN_TITLE) {
      if (clicked === 'fight' || (actions & ACTION_CONFIRM)) startFight();
      else if (clicked === 'howto') {
        screen = SCREEN_HOWTO;
        announce('How to play. Kira, player one, Bram, player two.');
      }
    } else if (screen === SCREEN_HOWTO) {
      if (clicked === 'fight' || (actions & ACTION_CONFIRM)) startFight();
      else if (clicked === 'back') backToTitle();
    } else if (screen === SCREEN_PLAY) {
      if (actions & ACTION_PAUSE) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      }
    } else if (screen === SCREEN_PAUSED) {
      if (clicked === 'resume' || (actions & ACTION_PAUSE) || (actions & ACTION_CONFIRM)) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      } else if (clicked === 'quit') backToTitle();
    } else if (screen === SCREEN_OVER) {
      if (clicked === 'rematch' || (actions & ACTION_RESTART) || (actions & ACTION_CONFIRM)) startFight();
      else if (clicked === 'menu') backToTitle();
    }
    if (actions & ACTION_RESTART && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED)) startFight();
  }

  function step() {
    if (screen !== SCREEN_PLAY) return;
    const pads = input.pads();
    updateMatch(match, pads);
    playSounds();
    if (match.phase === PHASE_MATCH_END) {
      recordWin();
      screen = SCREEN_OVER;
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    time += Math.min((now - last) / 1000, MAX_FRAME);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleMenus();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
      // The title screen still breathes: lanterns sway, fighters idle.
      if (screen === SCREEN_TITLE || screen === SCREEN_HOWTO) {
        // Keep the match object warm so the title poses animate.
      }
    }
    buttons = renderer.draw({ match, screen, record, time });
  }

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Ember Clash. Press Enter or click Fight to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
