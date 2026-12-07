// Screenshot scenes for Striker League: stages the named scene and returns { screen, best }
import { CONFIG } from './config.js';
import { Ball, Team } from './entities.js';
import { SCREEN_MENU, SCREEN_PLAY, SCREEN_GAMEOVER } from './render.js';

const MATCH_DURATION = CONFIG.match.duration;

export function stageShot(name, state) {
  // Create fresh teams and ball
  const pitch = {
    margin: CONFIG.pitch.margin,
    width: CONFIG.pitch.width,
    height: CONFIG.pitch.height,
  };

  state.homeTeam = new Team('home', pitch);
  state.awayTeam = new Team('away', pitch);

  const centerX = pitch.margin + pitch.width / 2;
  const centerY = pitch.margin + pitch.height / 2;
  state.ball = new Ball(centerX, centerY);

  state.timeLeft = MATCH_DURATION;
  state.half = 1;
  state.matchTimer = 0;
  state.homeTeam.score = 0;
  state.awayTeam.score = 0;

  if (name === 'title') {
    return { screen: SCREEN_MENU, best: 0 };
  }

  if (name === 'match') {
    // Simulate a few seconds of play
    const allPlayers = [...state.homeTeam.players, ...state.awayTeam.players];
    const dt = 1/60;
    for (let i = 0; i < 120; i++) { // 2 seconds
      state.homeTeam.update(dt, state.ball, pitch, allPlayers);
      state.awayTeam.update(dt, state.ball, pitch, allPlayers);
      state.ball.update(dt, pitch);
    }
    return { screen: SCREEN_PLAY, best: 0 };
  }

  if (name === 'goal') {
    // Simulate a goal scenario
    state.homeTeam.score = 1;
    state.awayTeam.score = 0;
    state.timeLeft = MATCH_DURATION - 30;
    return { screen: SCREEN_PLAY, best: 0 };
  }

  if (name === 'victory') {
    state.homeTeam.score = 3;
    state.awayTeam.score = 1;
    state.timeLeft = 0;
    return { screen: SCREEN_GAMEOVER, best: 0 };
  }

  return { screen: SCREEN_MENU, best: 0 };
}