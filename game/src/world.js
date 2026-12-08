// Golden Hour Cup — the match itself: state, physics, both teams' AI, and
// the rules (kickoff, goals, the clock, full time). Everything runs on a
// fixed step, and all randomness comes from one seeded generator, so the
// same seed always plays the same match.

import {
  BALL, FIELD, FORMATION, GOAL, GOAL_PAUSE, MATCH_SECONDS, PITCH, PLAYER,
  STEP, TEAMS,
} from './config.js';
import { createRandom } from './random.js';

const CX = (PITCH.x0 + PITCH.x1) / 2;
const CY = (PITCH.y0 + PITCH.y1) / 2;
const CONFETTI = ['#ffd166', '#ef476f', '#06d6a0', '#f8f9fa', '#ff7a1a', '#14b8a6'];

function mirrorX(x) {
  return FIELD.width - x;
}

function makePlayers(team) {
  return FORMATION.map((slot, i) => {
    const home = team === 0
      ? { x: slot.x, y: slot.y }
      : { x: mirrorX(slot.x), y: slot.y };
    return {
      team, role: slot.role, num: slot.num,
      x: home.x, y: home.y, vx: 0, vy: 0,
      home, speed: slot.role === 'gk' ? PLAYER.keeperSpeed : PLAYER.outfieldSpeed,
      cooldown: 0, kickFlash: 0,
    };
  });
}

export function createWorld(seed = 1) {
  const state = {
    random: createRandom(seed),
    phase: 'title', // title | play | goal | over
    paused: false,
    clock: MATCH_SECONDS,
    score: [0, 0],
    goalTimer: 0,
    goalScorer: -1,
    ball: { x: CX, y: CY, vx: 0, vy: 0, r: BALL.r, lastTouch: -1 },
    players: [...makePlayers(0), ...makePlayers(1)],
    controlled: 4, // the Foxes forward starts with the ball
    particles: [],
    events: [],
    autoPilot: false, // when true, both teams are AI-driven (screenshot mode)
    simTime: 0,
    // The keepers' line bias for this match: a fixed offset so neither
    // keeper stands exactly on the ball's line all match.
    gkBias: (createRandom(seed + 77)() - 0.5) * 70,
  };
  return state;
}

function resetPositions(state, kickoffTeam = 0) {
  state.players.forEach((p) => {
    p.x = p.home.x;
    p.y = p.home.y;
    p.vx = 0;
    p.vy = 0;
    p.cooldown = 0;
  });
  // The kicking-off team's forward starts on the ball; the other team's
  // forward stays 60 px away in formation, so the kickoff is a clean
  // pass to the midfielder instead of a scrum both teams win by luck.
  const fw = state.players[kickoffTeam === 0 ? 4 : 9];
  fw.x = CX;
  fw.y = CY;
  state.ball.x = CX;
  state.ball.y = CY;
  state.ball.vx = kickoffTeam === 0 ? -300 : 300;
  state.ball.vy = 0;
  state.ball.lastTouch = kickoffTeam;
  state.controlled = 4;
}

export function resetMatch(state) {
  state.score = [0, 0];
  state.clock = MATCH_SECONDS;
  state.goalTimer = 0;
  state.goalScorer = -1;
  state.particles = [];
  resetPositions(state);
  state.phase = 'title';
}

function kickoff(state, team = 0) {
  resetPositions(state, team);
  state.phase = 'play';
}

function spawnDust(state, x, y, n = 6) {
  for (let i = 0; i < n; i += 1) {
    const a = state.random() * Math.PI * 2;
    const s = 30 + state.random() * 60;
    state.particles.push({
      kind: 'dust', x, y,
      vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20,
      life: 0.45, maxLife: 0.45, size: 3 + state.random() * 3,
      color: 'rgba(255,255,255,0.75)',
    });
  }
}

function spawnConfetti(state, x, y) {
  for (let i = 0; i < 90; i += 1) {
    const a = state.random() * Math.PI * 2;
    const s = 60 + state.random() * 260;
    state.particles.push({
      kind: 'confetti', x, y,
      vx: Math.cos(a) * s, vy: Math.sin(a) * s - 140,
      life: 1.4 + state.random() * 0.8, maxLife: 2.2,
      size: 3 + state.random() * 4,
      color: CONFETTI[Math.floor(state.random() * CONFETTI.length)],
      spin: state.random() * 10 - 5,
    });
  }
}

function goalTarget(team) {
  // The goal this team attacks: Foxes (0) attack right, Gulls (1) attack left.
  return team === 0 ? { x: PITCH.x1, y: CY } : { x: PITCH.x0, y: CY };
}

function nearestToBall(state, team) {
  let best = -1;
  let bestD = Infinity;
  state.players.forEach((p, i) => {
    if (p.team !== team) return;
    const dx = p.x - state.ball.x;
    const dy = p.y - state.ball.y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  });
  return best;
}

/**
 * What one AI player wants to do this step: a target point to run toward and,
 * when it has the ball, where to kick it (null = no kick).
 */
function aiBrain(state, pi) {
  const p = state.players[pi];
  const ball = state.ball;
  const goal = goalTarget(p.team);
  const ownGoal = goalTarget(1 - p.team);
  const dx = ball.x - p.x;
  const dy = ball.y - p.y;
  const distBall = Math.hypot(dx, dy);
  // The second-nearest outfielder presses too, so a dribbler meets two
  // defenders instead of running straight through a single one.
  let closer = 0;
  for (const q of state.players) {
    if (q.team !== p.team || q.role === 'gk' || q === p) continue;
    const qd = (q.x - ball.x) ** 2 + (q.y - ball.y) ** 2;
    if (qd < distBall * distBall) closer += 1;
  }
  const press = closer < 2;

  if (p.role === 'gk') {
    // Guard the line, track the ball, rush out when it comes close. The
    // keeper stands a little off the ball's line (a fixed bias for the
    // match), so a well-placed shot to the far corner can beat them — and
    // once a hard shot is on its way, the keeper holds their ground: no
    // one tracks a 750 px/s ball by watching it fly. When the ball is
    // close, the keeper comes off the line but stays goal-side, narrowing
    // the angle instead of abandoning the goal.
    const towardOwn = p.team === 0 ? state.ball.vx < -300 : state.ball.vx > 300;
    const ballSpeed = Math.hypot(state.ball.vx, state.ball.vy);
    if (towardOwn && ballSpeed > 300) {
      return { tx: p.x, ty: p.y, kick: null };
    }
    const danger = Math.abs(ball.x - ownGoal.x) < 200 && Math.abs(ball.y - CY) < 220;
    if (danger) {
      const gx = ownGoal.x;
      const dx = ball.x - gx;
      const dy = ball.y - CY;
      const d = Math.hypot(dx, dy) || 1;
      const stepOut = Math.min(70, d * 0.5);
      return {
        tx: gx + (dx / d) * stepOut,
        ty: Math.max(CY - GOAL.mouthHalf + 8, Math.min(CY + GOAL.mouthHalf - 8, CY + (dy / d) * stepOut)),
        kick: null,
      };
    }
    const gx = ownGoal.x + (p.team === 0 ? 22 : -22);
    return {
      tx: gx,
      ty: Math.max(CY - GOAL.mouthHalf + 10, Math.min(CY + GOAL.mouthHalf - 10, ball.y + state.gkBias)),
      kick: null,
    };
  }

  if (press) {
    if (distBall < PLAYER.touchReach) {
      // Dribbling: drive at the goal, shoot when in range and the lane is
      // open — two defenders in the way means carry it closer instead.
      const dg = Math.hypot(goal.x - ball.x, goal.y - ball.y);
      if (dg < 430) {
        const corner = CY + (ball.y > CY ? -1 : 1) * (GOAL.mouthHalf - 22);
        let blocked = 0;
        for (const q of state.players) {
          if (q.team === p.team) continue;
          const t = (q.x - ball.x) / (goal.x - ball.x || 1);
          if (t > 0.05 && t < 0.95) {
            const lineY = ball.y + (corner - ball.y) * t;
            if (Math.abs(q.y - lineY) < 42) blocked += 1;
          }
        }
        if (blocked < 2) {
          const err = (state.random() - 0.5) * 0.14;
          const base = Math.atan2(corner - ball.y, goal.x - ball.x);
          return {
            tx: goal.x, ty: goal.y,
            kick: { x: Math.cos(base + err), y: Math.sin(base + err), power: PLAYER.aiShootPower },
          };
        }
      }
      return { tx: goal.x, ty: goal.y, kick: null };
    }
    return { tx: ball.x, ty: ball.y, kick: null };
  }

  // Hold shape: home position pulled a little toward the ball.
  return {
    tx: Math.max(PITCH.x0 + 20, Math.min(PITCH.x1 - 20, p.home.x + (ball.x - CX) * 0.3)),
    ty: Math.max(PITCH.y0 + 20, Math.min(PITCH.y1 - 20, p.home.y + (ball.y - CY) * 0.25)),
    kick: null,
  };
}

function applyKick(state, pi, dir, power) {
  const p = state.players[pi];
  const ball = state.ball;
  const d = Math.hypot(ball.x - p.x, ball.y - p.y);
  if (d > PLAYER.kickReach || p.cooldown > 0) return false;
  const len = Math.hypot(dir.x, dir.y) || 1;
  ball.vx = (dir.x / len) * power;
  ball.vy = (dir.y / len) * power;
  ball.lastTouch = p.team;
  p.cooldown = PLAYER.kickCooldown;
  p.kickFlash = 0.18;
  spawnDust(state, ball.x, ball.y, 5);
  state.events.push('kick');
  return true;
}

function movePlayer(state, p, tx, ty, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  const want = d > 4 ? { x: (dx / d) * p.speed, y: (dy / d) * p.speed } : { x: 0, y: 0 };
  const rate = PLAYER.accel * dt;
  p.vx += Math.max(-rate, Math.min(rate, want.x - p.vx));
  p.vy += Math.max(-rate, Math.min(rate, want.y - p.vy));
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  const pad = PLAYER.r + 2;
  p.x = Math.max(PITCH.x0 - 6 + pad, Math.min(PITCH.x1 + 6 - pad, p.x));
  p.y = Math.max(PITCH.y0 + pad, Math.min(PITCH.y1 - pad, p.y));
  if (p.cooldown > 0) p.cooldown -= dt;
  if (p.kickFlash > 0) p.kickFlash -= dt;
}

function stepBall(state, dt) {
  const ball = state.ball;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const damp = Math.exp(-BALL.friction * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > BALL.maxSpeed) {
    ball.vx = (ball.vx / speed) * BALL.maxSpeed;
    ball.vy = (ball.vy / speed) * BALL.maxSpeed;
  }
  if (Math.abs(ball.vx) < 4 && Math.abs(ball.vy) < 4) { ball.vx = 0; ball.vy = 0; }

  // Top and bottom boards bounce.
  if (ball.y - ball.r < PITCH.y0) {
    ball.y = PITCH.y0 + ball.r;
    ball.vy = Math.abs(ball.vy) * BALL.bounce;
    state.events.push('bounce');
  } else if (ball.y + ball.r > PITCH.y1) {
    ball.y = PITCH.y1 - ball.r;
    ball.vy = -Math.abs(ball.vy) * BALL.bounce;
    state.events.push('bounce');
  }
  // Goal lines: inside the mouth is a goal, outside it the wall bounces.
  if (ball.x - ball.r < PITCH.x0) {
    if (Math.abs(ball.y - CY) < GOAL.mouthHalf) return 'gulls-goal';
    ball.x = PITCH.x0 + ball.r;
    ball.vx = Math.abs(ball.vx) * BALL.bounce;
    state.events.push('bounce');
  } else if (ball.x + ball.r > PITCH.x1) {
    if (Math.abs(ball.y - CY) < GOAL.mouthHalf) return 'foxes-goal';
    ball.x = PITCH.x1 - ball.r;
    ball.vx = -Math.abs(ball.vx) * BALL.bounce;
    state.events.push('bounce');
  }
  return null;
}

function touchBall(state) {
  const ball = state.ball;
  state.players.forEach((p) => {
    const dx = ball.x - p.x;
    const dy = ball.y - p.y;
    const d = Math.hypot(dx, dy);
    const min = PLAYER.r + ball.r;
    if (d >= min || d === 0) return;
    const nx = dx / d;
    const ny = dy / d;
    ball.x = p.x + nx * min;
    ball.y = p.y + ny * min;
    // Dribbling: the ball travels with the player, just ahead of the run,
    // so a carrier can steer it up the pitch instead of chasing it.
    const push = 40 + Math.hypot(p.vx, p.vy) * 0.9;
    ball.vx += nx * push;
    ball.vy += ny * push;
    ball.lastTouch = p.team;
  });
}

function onGoal(state, team) {
  state.score[team] += 1;
  state.goalScorer = team;
  state.goalTimer = GOAL_PAUSE;
  state.phase = 'goal';
  const gx = team === 0 ? PITCH.x1 + 12 : PITCH.x0 - 12;
  state.ball.x = gx;
  state.ball.y = CY + (state.random() - 0.5) * 40;
  state.ball.vx = 0;
  state.ball.vy = 0;
  spawnConfetti(state, gx, CY);
  state.events.push('goal');
}

/**
 * Advance the match one fixed step. `human` drives the Foxes' controlled
 * player when present: { dir: {x,y}, kick: bool, aim: {x,y}|null }.
 * Pass null to let the AI drive both teams (screenshot autopilot).
 */
export function step(state, dt, human) {
  state.events = [];
  state.simTime += dt;
  if (state.phase === 'goal') {
    state.goalTimer -= dt;
    // The team that conceded kicks off.
    if (state.goalTimer <= 0) kickoff(state, 1 - state.goalScorer);
  }
  if (state.phase !== 'play') {
    updateParticles(state, dt);
    return;
  }
  state.clock -= dt;
  if (state.clock <= 0) {
    state.clock = 0;
    state.phase = 'over';
    state.events.push('fulltime');
    updateParticles(state, dt);
    return;
  }

  // The human controls whichever Fox is nearest the ball.
  state.controlled = nearestToBall(state, 0);

  // Decide every player's move from the same pre-step state first, so the
  // outcome never depends on which player the loop reaches first; then
  // apply the kicks, move everyone, and only then resolve ball contact.
  const wants = state.players.map((p, i) => {
    if (human && i === state.controlled) {
      return {
        tx: p.x + human.dir.x * 60, ty: p.y + human.dir.y * 60, kick: null, human: true,
      };
    }
    return { ...aiBrain(state, i), human: false };
  });
  wants.forEach((want, i) => {
    const p = state.players[i];
    if (want.human && human && human.kick) {
      const goal = goalTarget(0);
      let aim = human.aim;
      if (!aim) aim = { x: goal.x - p.x, y: goal.y - p.y };
      applyKick(state, i, aim, PLAYER.kickPower);
    } else if (want.kick) {
      applyKick(state, i, want.kick, want.kick.power);
    }
  });
  state.players.forEach((p, i) => {
    movePlayer(state, p, wants[i].tx, wants[i].ty, dt);
  });

  touchBall(state);
  const result = stepBall(state, dt);
  if (result === 'foxes-goal') onGoal(state, 0);
  else if (result === 'gulls-goal') onGoal(state, 1);
  updateParticles(state, dt);
}

function updateParticles(state, dt) {
  state.particles = state.particles.filter((pt) => {
    pt.life -= dt;
    if (pt.life <= 0) return false;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (pt.kind === 'confetti') {
      pt.vy += 260 * dt;
      pt.vx *= 0.99;
    }
    return pt.life > 0;
  });
}

export { STEP };
