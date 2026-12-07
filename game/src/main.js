// Striker League - Main game loop
import { CONFIG } from './config.js';
import { input } from './input.js';
import { audio } from './audio.js';
import { Ball, Team } from './entities.js';
import { Renderer, SCREEN_MENU, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_GAMEOVER } from './render.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60; // Fixed timestep
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = new Renderer(canvas);

// Pitch object
const pitch = {
  margin: CONFIG.pitch.margin,
  width: CONFIG.pitch.width,
  height: CONFIG.pitch.height,
};

// Game state
let screen = SCREEN_MENU;
let menuSelection = 0;
const menuOptions = ['Start Match', 'Audio: On', 'Quit'];

let homeTeam, awayTeam, ball;
let timeLeft = CONFIG.match.duration;
let half = 1;
let matchTimer = 0;
let goalFlashTimer = 0;
let goalScorer = null;

let accumulator = 0;
let lastTime = performance.now();

function initGame() {
  // Create teams
  homeTeam = new Team('home', pitch);
  awayTeam = new Team('away', pitch);

  // Create ball at center
  const centerX = pitch.margin + pitch.width / 2;
  const centerY = pitch.margin + pitch.height / 2;
  ball = new Ball(centerX, centerY);

  // Reset match state
  timeLeft = CONFIG.match.duration;
  half = 1;
  matchTimer = 0;
  homeTeam.score = 0;
  awayTeam.score = 0;

  audio.play('whistle');
}

function getGameState() {
  return {
    homeTeam,
    awayTeam,
    timeLeft,
    half,
    controlledPlayer: homeTeam.getControlled(),
  };
}

function resetBall() {
  const centerX = pitch.margin + pitch.width / 2;
  const centerY = pitch.margin + pitch.height / 2;
  ball.reset(centerX, centerY);
  homeTeam.reset(pitch);
  awayTeam.reset(pitch);
}

function switchHalf() {
  half = 2;
  timeLeft = CONFIG.match.duration;
  matchTimer = 0;

  // Swap sides
  homeTeam.reset(pitch);
  awayTeam.reset(pitch);
  resetBall();

  audio.play('whistle');
  audio.play('whistle');
}

function endMatch() {
  let winner = null;
  if (homeTeam.score > awayTeam.score) winner = 'home';
  else if (awayTeam.score > homeTeam.score) winner = 'away';

  if (winner === 'home') audio.play('cheer');
  else if (winner === 'away') audio.play('cheer');

  screen = SCREEN_GAMEOVER;

  // Show game over with winner
  setTimeout(() => {
    renderer.renderGameOver(winner, homeTeam.score, awayTeam.score);
  }, 0);
}

function handleMenuInput() {
  if (input.isPressed('up')) {
    menuSelection = (menuSelection - 1 + menuOptions.length) % menuOptions.length;
    audio.play('select');
  }
  if (input.isPressed('down')) {
    menuSelection = (menuSelection + 1) % menuOptions.length;
    audio.play('select');
  }
  if (input.isPressed('kick') || input.getGamepadButtons().kick) {
    if (menuSelection === 0) {
      // Start Match
      initGame();
      screen = SCREEN_PLAY;
      lastTime = performance.now();
      accumulator = 0;
    } else if (menuSelection === 1) {
      // Toggle Audio
      audio.setEnabled(!audio.enabled);
      menuOptions[1] = 'Audio: ' + (audio.enabled ? 'On' : 'Off');
    } else if (menuSelection === 2) {
      // Quit - just stay on menu
    }
    audio.play('select');
  }
}

function handleGameInput() {
  if (input.isPressed('pause') || input.getGamepadButtons().pause) {
    screen = SCREEN_PAUSED;
    audio.play('select');
  }

  // Switch controlled player
  if (input.isPressed('switch') || input.getGamepadButtons().switch) {
    homeTeam.switchControl();
    audio.play('select');
  }
}

function handlePausedInput() {
  if (input.isPressed('pause') || input.isPressed('kick') || input.getGamepadButtons().pause || input.getGamepadButtons().kick) {
    screen = SCREEN_PLAY;
    audio.play('select');
  }
}

function handleGameOverInput() {
  if (input.isPressed('kick') || input.getGamepadButtons().kick) {
    screen = SCREEN_MENU;
    menuSelection = 0;
    audio.play('whistle');
  }
}

function updateGame(dt) {
  // Update match timer
  matchTimer += dt;
  timeLeft = Math.max(0, CONFIG.match.duration - matchTimer);

  // Update entities
  const allPlayers = [...homeTeam.players, ...awayTeam.players];

  homeTeam.update(dt, ball, pitch, allPlayers);
  awayTeam.update(dt, ball, pitch, allPlayers);

  const goalResult = ball.update(dt, pitch);

  if (goalResult === 'home_goal') {
    homeTeam.score++;
    goalScorer = 'home';
    goalFlashTimer = 1.5;
    audio.play('goal');
    audio.play('cheer');
    resetBall();
  } else if (goalResult === 'away_goal') {
    awayTeam.score++;
    goalScorer = 'away';
    goalFlashTimer = 1.5;
    audio.play('goal');
    audio.play('cheer');
    resetBall();
  }

  goalFlashTimer = Math.max(0, goalFlashTimer - dt);

  // Check half time
  if (timeLeft <= 0) {
    if (half === 1) {
      switchHalf();
    } else {
      endMatch();
    }
  }
}

function render() {
  if (screen === SCREEN_MENU) {
    renderer.renderMenu('STRIKER LEAGUE', menuOptions, menuSelection);
    return;
  }

  if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
    renderer.clear();
    renderer.renderPitch(pitch);

    // Render ball
    renderer.renderBall(ball, pitch);

    // Render players
    for (const player of homeTeam.players) {
      renderer.renderPlayer(player, pitch, player.isControlled);
    }
    for (const player of awayTeam.players) {
      renderer.renderPlayer(player, pitch, false);
    }

    // Goal flash effect
    if (goalFlashTimer > 0) {
      const { ctx } = renderer;
      ctx.fillStyle = goalScorer === 'home'
        ? `rgba(0, 102, 255, ${goalFlashTimer * 0.3})`
        : `rgba(255, 51, 0, ${goalFlashTimer * 0.3})`;
      ctx.fillRect(0, 0, renderer.logicalWidth, renderer.logicalHeight);
    }

    // UI
    renderer.renderUI(getGameState(), pitch);

    if (screen === SCREEN_PAUSED) {
      renderer.renderPauseOverlay();
    }
    return;
  }

  if (screen === SCREEN_GAMEOVER) {
    // renderGameOver is called directly in endMatch
    return;
  }
}

function frame(now) {
  requestAnimationFrame(frame);

  const dt = Math.min((now - lastTime) / 1000, MAX_FRAME);
  lastTime = now;

  input.update();

  switch (screen) {
    case SCREEN_MENU:
      handleMenuInput();
      break;
    case SCREEN_PLAY:
      handleGameInput();
      accumulator += dt;
      while (accumulator >= STEP) {
        updateGame(STEP);
        accumulator -= STEP;
      }
      break;
    case SCREEN_PAUSED:
      handlePausedInput();
      break;
    case SCREEN_GAMEOVER:
      handleGameOverInput();
      break;
  }

  render();
}

// Handle visibility change
document.addEventListener('visibilitychange', () => {
  if (document.hidden && screen === SCREEN_PLAY) {
    screen = SCREEN_PAUSED;
  }
});

// Start
requestAnimationFrame(frame);