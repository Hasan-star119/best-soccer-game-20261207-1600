// Golden Hour Cup — everything the eye sees, painted on one canvas: the
// stadium at dusk, the striped pitch, the goals, the players, the ball,
// the scoreboard and the overlays. All art is drawn in code; no image,
// sound or font file is ever loaded.

import { FIELD, GOAL, HUD_H, PALETTE, PITCH, PLAYER, TEAMS, FONT, CROWD_SEED } from './config.js';
import { createRandom } from './random.js';

const CX = (PITCH.x0 + PITCH.x1) / 2;
const CY = (PITCH.y0 + PITCH.y1) / 2;
const GK_SHIRT = ['#facc15', '#c084fc'];

const crowdDots = (() => {
  const rnd = createRandom(CROWD_SEED);
  const colors = [PALETTE.crowdA, PALETTE.crowdB, PALETTE.crowdC, PALETTE.crowdD];
  const dots = [];
  // The stands are the margins around the pitch: left and right strips plus
  // thin top and bottom ribbons. One seeded dot cloud, drawn every frame.
  const zones = [
    { x0: 4, y0: HUD_H + 4, x1: PITCH.x0 - 6, y1: PITCH.y1 - 4 },
    { x0: PITCH.x1 + 6, y0: HUD_H + 4, x1: FIELD.width - 4, y1: PITCH.y1 - 4 },
    { x0: PITCH.x0, y0: HUD_H + 3, x1: PITCH.x1, y1: PITCH.y0 - 5 },
    { x0: PITCH.x0, y0: PITCH.y1 + 5, x1: PITCH.x1, y1: FIELD.height - 4 },
  ];
  for (const z of zones) {
    const count = Math.floor(((z.x1 - z.x0) * (z.y1 - z.y0)) / 26);
    for (let i = 0; i < count; i += 1) {
      dots.push({
        x: z.x0 + rnd() * (z.x1 - z.x0),
        y: z.y0 + rnd() * (z.y1 - z.y0),
        r: 1.6 + rnd() * 1.6,
        c: colors[Math.floor(rnd() * colors.length)],
      });
    }
  }
  return dots;
})();

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function drawStands(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, '#5b2a6e');
  g.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Floodlight glow in the corners.
  for (const fx of [70, FIELD.width - 70]) {
    const glow = ctx.createRadialGradient(fx, 26, 4, fx, 26, 130);
    glow.addColorStop(0, 'rgba(255,244,200,0.55)');
    glow.addColorStop(1, 'rgba(255,244,200,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(fx - 130, 0, 260, 150);
  }
  // The crowd, painted once per frame from the seeded cloud.
  for (const d of crowdDots) {
    ctx.fillStyle = d.c;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Advertising boards between the crowd and the pitch.
  ctx.fillStyle = PALETTE.board;
  ctx.fillRect(PITCH.x0 - 2, PITCH.y0 - 16, PITCH.x1 - PITCH.x0 + 4, 12);
  ctx.fillRect(PITCH.x0 - 2, PITCH.y1 + 4, PITCH.x1 - PITCH.x0 + 4, 12);
  ctx.fillStyle = PALETTE.boardText;
  ctx.font = `700 9px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GOLDEN HOUR CUP  •  MAKE.FUN  •  EMBER FOXES vs HARBOR GULLS', CX, PITCH.y0 - 10);
  ctx.fillText('SUNSET STADIUM  •  FIVE-A-SIDE  •  TWO MINUTES, WINNER TAKES THE CUP', CX, PITCH.y1 + 10);
}

function drawPitch(ctx) {
  // Mowing stripes.
  const stripes = 10;
  const w = (PITCH.x1 - PITCH.x0) / stripes;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
    ctx.fillRect(PITCH.x0 + i * w, PITCH.y0, w + 1, PITCH.y1 - PITCH.y0);
  }
  // Chalk.
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x0, PITCH.y0, PITCH.x1 - PITCH.x0, PITCH.y1 - PITCH.y0);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(CX, PITCH.y0);
  ctx.lineTo(CX, PITCH.y1);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CX, CY, 82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.line;
  ctx.beginPath();
  ctx.arc(CX, CY, 4, 0, Math.PI * 2);
  ctx.fill();
  // Boxes and arcs, both ends.
  for (const side of [1, -1]) {
    const bx = side === 1 ? PITCH.x0 : PITCH.x1;
    const dir = side === 1 ? 1 : -1;
    ctx.strokeRect(Math.min(bx, bx + dir * 168), CY - 158, 168, 316);
    ctx.strokeRect(Math.min(bx, bx + dir * 72), CY - 96, 72, 192);
    ctx.beginPath();
    ctx.arc(bx + dir * 116, CY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx + dir * 116, CY, 62, side === 1 ? -Math.PI / 3 : Math.PI * 2 / 3, side === 1 ? Math.PI / 3 : Math.PI * 4 / 3);
    ctx.stroke();
    // Corner arcs.
    for (const cy of [PITCH.y0, PITCH.y1]) {
      ctx.beginPath();
      ctx.arc(bx, cy, 18, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawGoal(ctx, side) {
  // side 1 = left goal (Gulls defend), -1 = right goal (Foxes defend).
  const gx = side === 1 ? PITCH.x0 : PITCH.x1;
  const dir = side === 1 ? -1 : 1;
  const top = CY - GOAL.mouthHalf;
  const bottom = CY + GOAL.mouthHalf;
  // Net: a mesh box behind the line.
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(Math.min(gx, gx + dir * GOAL.depth), top, GOAL.depth, bottom - top);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i += 1) {
    const x = gx + dir * (GOAL.depth * i / 4);
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bottom); ctx.stroke();
  }
  for (let i = 0; i <= 6; i += 1) {
    const y = top + ((bottom - top) * i / 6);
    ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx + dir * GOAL.depth, y); ctx.stroke();
  }
  // Posts and crossbar.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(gx - 3, top - 4, 6, GOAL.post + 4);
  ctx.fillRect(gx - 3, bottom - GOAL.post, 6, GOAL.post + 4);
  ctx.fillRect(gx - 3, top - 4, 6, bottom - top + 8);
}

function drawPlayers(ctx, state) {
  for (const p of state.players) {
    const team = TEAMS[p.team];
    const shirt = p.role === 'gk' ? GK_SHIRT[p.team] : team.shirt;
    // Shadow.
    ctx.fillStyle = PALETTE.shadow;
    ctx.beginPath();
    ctx.ellipse(p.x + 2, p.y + PLAYER.r - 2, PLAYER.r + 2, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Controlled player: gold ring and marker.
    if (state.phase === 'play' && p.team === 0 && state.players.indexOf(p) === state.controlled) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER.r + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - PLAYER.r - 16);
      ctx.lineTo(p.x - 6, p.y - PLAYER.r - 26);
      ctx.lineTo(p.x + 6, p.y - PLAYER.r - 26);
      ctx.closePath();
      ctx.fill();
    }
    // Body.
    ctx.fillStyle = shirt;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Kick flash.
    if (p.kickFlash > 0) {
      ctx.strokeStyle = `rgba(255,255,255,${Math.min(1, p.kickFlash * 5)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER.r + 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Number.
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), p.x, p.y + 0.5);
  }
}

function drawBall(ctx, state) {
  const b = state.ball;
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(b.x + 2, b.y + 7, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.ball;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = PALETTE.ballMark;
  ctx.beginPath();
  ctx.arc(b.x, b.y, 2.6, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + 0.6;
    ctx.beginPath();
    ctx.arc(b.x + Math.cos(a) * 5.6, b.y + Math.sin(a) * 5.6, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    if (pt.kind === 'dust') {
      ctx.fillStyle = `rgba(255,255,255,${alpha * 0.7})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * alpha + 1, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.spin * (1 - alpha));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.fillRect(-pt.size / 2, -pt.size / 4, pt.size, pt.size / 2);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, state) {
  ctx.fillStyle = PALETTE.hud;
  ctx.fillRect(0, 0, FIELD.width, HUD_H);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(0, HUD_H - 2, FIELD.width, 2);
  // Team chips.
  for (const [i, team] of TEAMS.entries()) {
    const cx = i === 0 ? 300 : FIELD.width - 300;
    ctx.fillStyle = team.shirt;
    roundRect(ctx, cx - 92, 10, 184, 36, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 17px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(team.short, cx - 52, 29);
    ctx.font = `800 24px ${FONT}`;
    ctx.fillText(String(state.score[i]), cx + 56, 29);
  }
  // Clock in the middle.
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `800 26px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(fmtClock(state.clock), CX, 24);
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = `700 10px ${FONT}`;
  ctx.fillText('GOLDEN HOUR CUP', CX, 44);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10,6,28,0.45)';
  ctx.fillRect(0, HUD_H, FIELD.width, FIELD.height - HUD_H);
  panel(ctx, 300, 168, 680, 340);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `800 54px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('GOLDEN HOUR CUP', CX, 228);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `700 22px ${FONT}`;
  ctx.fillText('Ember Foxes  vs  Harbor Gulls', CX, 276);
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = `400 16px ${FONT}`;
  ctx.fillText('Five-a-side sunset soccer  •  two minutes on the clock  •  most goals wins', CX, 312);
  ctx.fillText('Move: WASD or arrow keys  •  Shoot: SPACE or click toward a spot', CX, 348);
  ctx.fillText('Pause: P  •  The gold ring marks the Fox you control', CX, 374);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 20px ${FONT}`;
  const blink = Math.floor(state.simTime * 2) % 2 === 0;
  if (blink) ctx.fillText('—  Press SPACE or click to kick off  —', CX, 428);
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = `400 13px ${FONT}`;
  ctx.fillText('An original game: painted in code, no borrowed art, no network requests.', CX, 472);
}

function drawGoalBanner(ctx, state) {
  const team = TEAMS[state.goalScorer];
  const pulse = 1 + 0.06 * Math.sin(state.simTime * 10);
  ctx.save();
  ctx.translate(CX, 300);
  ctx.scale(pulse, pulse);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10,6,28,0.55)';
  roundRect(ctx, -260, -78, 520, 156, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `800 64px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('GOAL!', 0, -22);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText(`${team.name}  •  ${state.score[0]} – ${state.score[1]}`, 0, 38);
  ctx.restore();
}

function drawFullTime(ctx, state) {
  ctx.fillStyle = 'rgba(10,6,28,0.5)';
  ctx.fillRect(0, HUD_H, FIELD.width, FIELD.height - HUD_H);
  panel(ctx, 330, 170, 620, 330);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `800 52px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('FULL TIME', CX, 226);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 44px ${FONT}`;
  ctx.fillText(`${TEAMS[0].short}  ${state.score[0]} – ${state.score[1]}  ${TEAMS[1].short}`, CX, 296);
  const result = state.score[0] > state.score[1]
    ? 'Ember Foxes take the cup!'
    : state.score[1] > state.score[0]
      ? 'Harbor Gulls take the cup!'
      : 'A draw under the sunset — honours shared.';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `700 21px ${FONT}`;
  ctx.fillText(result, CX, 348);
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = `400 15px ${FONT}`;
  ctx.fillText('Ember Foxes vs Harbor Gulls  •  Sunset Stadium', CX, 386);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 19px ${FONT}`;
  const blink = Math.floor(state.simTime * 2) % 2 === 0;
  if (blink) ctx.fillText('—  Press SPACE to play again  —', CX, 442);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10,6,28,0.55)';
  ctx.fillRect(0, HUD_H, FIELD.width, FIELD.height - HUD_H);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 44px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PAUSED', CX, 330);
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = `400 17px ${FONT}`;
  ctx.fillText('Press P to resume', CX, 372);
}

export function render(ctx, state) {
  drawStands(ctx);
  drawPitch(ctx);
  drawGoal(ctx, 1);
  drawGoal(ctx, -1);
  drawPlayers(ctx, state);
  drawBall(ctx, state);
  drawParticles(ctx, state);
  drawHud(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  else if (state.phase === 'goal') drawGoalBanner(ctx, state);
  else if (state.phase === 'over') drawFullTime(ctx, state);
  if (state.paused) drawPaused(ctx);
}
