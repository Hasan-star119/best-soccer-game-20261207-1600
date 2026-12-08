// Golden Hour Cup — boot and the game loop. A normal visit plays live with
// keyboard and mouse; ?shot=start|play|goal|end&seed=N stages one deterministic
// frame for a screenshot and then freezes, so the same URL always renders
// the same picture.

import { FIELD, STEP } from './config.js';
import { createWorld, resetMatch, step } from './world.js';
import { render } from './render.js';
import { createInput, ACTION_KICK, ACTION_PAUSE } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;
const shotMode = shotName !== null;

const audio = createAudio();
const input = createInput(canvas);
const state = createWorld(seed);
state.autoPilot = shotMode;
// A handle for play-testing and debugging (read-only from the console).
window.__state = state;
if (shotMode) audio.setMuted(true);

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function drainEvents() {
  for (const ev of state.events) {
    if (ev === 'kick') audio.kick(1);
    else if (ev === 'bounce') audio.bounce();
    else if (ev === 'goal') {
      audio.goalCheer();
      announce(`Goal! The score is now ${state.score[0]} to ${state.score[1]}.`);
    } else if (ev === 'fulltime') {
      audio.whistle(true);
      announce(`Full time. Final score ${state.score[0]} to ${state.score[1]}.`);
    }
  }
}

if (shotMode) {
  // One staged frame, then freeze: no loop, no clock, no randomness left.
  stageShot(shotName, state);
  render(ctx, state);
  window.__shotDone = true;
} else {
  let last = performance.now();
  let acc = 0;
  let lastPhase = state.phase;

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    // Read input once per frame, before anything else, so a pause press is
    // never swallowed: while paused the loop below does not run, and an
    // action read only inside it could never unpause the game.
    const dir = input.direction();
    const actions = input.takeActions();
    const mouseKick = input.takeMouseKick();
    const mouse = input.mouse();
    if (actions & ACTION_PAUSE) {
      state.paused = !state.paused;
    }
    if (state.paused) {
      acc = 0;
      render(ctx, state);
      return;
    }
    acc += elapsed;
    let guard = 0;
    let kickUsed = false;
    while (acc >= STEP && guard < 8) {
      let human = null;
      if (state.phase === 'title' || state.phase === 'over') {
        if ((actions & ACTION_KICK) && !kickUsed) {
          audio.unlock();
          audio.click();
          resetMatch(state);
          state.phase = 'play';
          announce('Kickoff! The match has started.');
          kickUsed = true;
        }
      } else if (state.phase === 'play') {
        const aim = mouseKick || (mouse.seen ? { x: mouse.x, y: mouse.y } : null);
        human = {
          dir: { x: dir.x, y: dir.y },
          kick: Boolean((actions & ACTION_KICK) && !kickUsed),
          aim,
        };
        kickUsed = true;
      }
      step(state, STEP, human);
      drainEvents();
      if (state.phase !== lastPhase) {
        lastPhase = state.phase;
        if (state.phase === 'play') announce('Kickoff!');
      }
      acc -= STEP;
      guard += 1;
    }
    if (guard >= 8) acc = 0;
    render(ctx, state);
  }
  announce('Golden Hour Cup. Press Space or click to kick off.');
  requestAnimationFrame(frame);
}
