// The screenshot scenes behind ?shot=start|play|goal|end. Each one plays the
// real rules forward from a fresh match for a fixed number of steps, with
// both teams driven by the game's own AI, so the frame is what a real match
// looks like and the same seed always gives the same frame.

import { PITCH, STEP } from './config.js';
import { resetMatch, step } from './world.js';

const PLAY_SECONDS = 24;
const GOAL_CELEBRATION_SECONDS = 1.0;

/** Run the autopilot (both teams AI) for `seconds`, or until `stop` says so. */
function simulate(state, seconds, stop) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    step(state, STEP, null);
    if (stop && stop(state)) return true;
  }
  return false;
}

/**
 * Set `state` to the named scene (start, play, goal or end; any other name
 * is start). The world is left exactly where the frame should be taken.
 */
export function stageShot(name, state) {
  resetMatch(state);
  if (name !== 'play' && name !== 'goal' && name !== 'end') {
    // Title screen over the kickoff formation.
    return;
  }
  state.phase = 'play';
  if (name === 'play') {
    simulate(state, PLAY_SECONDS);
    return;
  }
  if (name === 'goal') {
    // A goal inside the match's own two minutes if one falls; otherwise
    // stage one from a fresh kickoff — the ball on its way into the net,
    // with the real rules left to score it.
    const scored = simulate(state, 115, (s) => s.phase === 'goal');
    if (!scored) {
      resetMatch(state);
      state.phase = 'play';
      state.ball.x = PITCH.x1 - 24;
      state.ball.y = 388;
      state.ball.vx = 320;
      state.ball.vy = 0;
      simulate(state, 2, (s) => s.phase === 'goal');
    }
    // Let the celebration breathe: confetti mid-air, banner up.
    simulate(state, GOAL_CELEBRATION_SECONDS);
    return;
  }
  // end: play the whole two minutes out. The cap is generous because each
  // goal's celebration pauses the clock, so a high-scoring match needs
  // more wall-clock steps than two minutes to reach full time.
  simulate(state, 200, (s) => s.phase === 'over');
}
