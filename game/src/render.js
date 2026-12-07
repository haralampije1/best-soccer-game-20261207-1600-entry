// Rendering system for Striker League
import { CONFIG } from './config.js';

export const SCREEN_MENU = 'menu';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_GAMEOVER = 'gameover';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = window.innerWidth * dpr;
    this.canvas.height = window.innerHeight * dpr;
    this.canvas.style.width = window.innerWidth + 'px';
    this.canvas.style.height = window.innerHeight + 'px';
    this.ctx.scale(dpr, dpr);
    this.logicalWidth = window.innerWidth;
    this.logicalHeight = window.innerHeight;
  }

  // Convert pitch coordinates to screen coordinates
  pitchToScreen(pitch, point) {
    const scaleX = this.logicalWidth / (pitch.margin * 2 + pitch.width);
    const scaleY = this.logicalHeight / (pitch.margin * 2 + pitch.height);
    const scale = Math.min(scaleX, scaleY) * 0.95;

    const offsetX = (this.logicalWidth - (pitch.margin * 2 + pitch.width) * scale) / 2;
    const offsetY = (this.logicalHeight - (pitch.margin * 2 + pitch.height) * scale) / 2;

    return {
      x: offsetX + point.x * scale,
      y: offsetY + point.y * scale,
      scale: scale
    };
  }

  clear() {
    this.ctx.fillStyle = '#0a1a0a';
    this.ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);
  }

  renderPitch(pitch) {
    const { ctx } = this;
    const tl = this.pitchToScreen(pitch, { x: pitch.margin, y: pitch.margin });
    const br = this.pitchToScreen(pitch, { x: pitch.margin + pitch.width, y: pitch.margin + pitch.height });
    const w = br.x - tl.x;
    const h = br.y - tl.y;
    const scale = tl.scale;

    // Grass background with subtle pattern
    const grassGradient = ctx.createLinearGradient(tl.x, tl.y, tl.x, br.y);
    grassGradient.addColorStop(0, CONFIG.colors.grassLight);
    grassGradient.addColorStop(0.5, CONFIG.colors.grass);
    grassGradient.addColorStop(1, CONFIG.colors.grassDark);
    ctx.fillStyle = grassGradient;
    ctx.fillRect(tl.x, tl.y, w, h);

    // Grass stripes (mowing pattern)
    ctx.fillStyle = CONFIG.colors.grassDark;
    for (let i = 0; i < pitch.width; i += 40) {
      const x = tl.x + i * scale;
      const stripeW = 20 * scale;
      ctx.fillRect(x, tl.y, stripeW, h);
    }

    // Center line
    ctx.strokeStyle = CONFIG.colors.line;
    ctx.lineWidth = CONFIG.pitch.lineWidth * scale;
    ctx.beginPath();
    ctx.moveTo(tl.x + w / 2, tl.y);
    ctx.lineTo(tl.x + w / 2, br.y);
    ctx.stroke();

    // Center circle
    ctx.beginPath();
    ctx.arc(tl.x + w / 2, tl.y + h / 2, 60 * scale, 0, Math.PI * 2);
    ctx.stroke();

    // Center spot
    ctx.fillStyle = CONFIG.colors.line;
    ctx.beginPath();
    ctx.arc(tl.x + w / 2, tl.y + h / 2, 3 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Penalty areas
    const boxW = 120 * scale;
    const boxH = 220 * scale;

    // Left penalty area
    ctx.strokeRect(tl.x, tl.y + h / 2 - boxH / 2, boxW, boxH);

    // Right penalty area
    ctx.strokeRect(br.x - boxW, tl.y + h / 2 - boxH / 2, boxW, boxH);

    // Goal areas (6-yard boxes)
    const smallBoxW = 40 * scale;
    const smallBoxH = 120 * scale;
    ctx.strokeRect(tl.x, tl.y + h / 2 - smallBoxH / 2, smallBoxW, smallBoxH);
    ctx.strokeRect(br.x - smallBoxW, tl.y + h / 2 - smallBoxH / 2, smallBoxW, smallBoxH);

    // Penalty spots
    ctx.fillStyle = CONFIG.colors.line;
    ctx.beginPath();
    ctx.arc(tl.x + 80 * scale, tl.y + h / 2, 3 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(br.x - 80 * scale, tl.y + h / 2, 3 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Corner arcs
    const cornerR = 8 * scale;
    ctx.beginPath();
    ctx.arc(tl.x, tl.y, cornerR, 0, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(br.x, tl.y, cornerR, Math.PI / 2, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(tl.x, br.y, cornerR, -Math.PI / 2, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(br.x, br.y, cornerR, Math.PI, 3 * Math.PI / 2);
    ctx.stroke();

    // Goals
    this.renderGoal(pitch, 'home', tl, scale);
    this.renderGoal(pitch, 'away', br, scale);
  }

  renderGoal(pitch, side, ref, scale) {
    const { ctx } = this;
    const goalY = pitch.margin + pitch.height / 2;
    const goalY1 = goalY - CONFIG.goal.width / 2;
    const goalY2 = goalY + CONFIG.goal.width / 2;

    if (side === 'home') {
      // Left goal
      const postX = pitch.margin;
      const postXScreen = this.pitchToScreen(pitch, { x: postX, y: 0 }).x;
      const y1Screen = this.pitchToScreen(pitch, { x: 0, y: goalY1 }).y;
      const y2Screen = this.pitchToScreen(pitch, { x: 0, y: goalY2 }).y;

      // Goal posts
      ctx.strokeStyle = CONFIG.colors.goal;
      ctx.lineWidth = CONFIG.goal.postRadius * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(postXScreen, y1Screen);
      ctx.lineTo(postXScreen, y2Screen);
      ctx.stroke();

      // Net
      ctx.strokeStyle = CONFIG.colors.net;
      ctx.lineWidth = 1 * scale;
      for (let i = 0; i < 8; i++) {
        const py = y1Screen + (y2Screen - y1Screen) * i / 7;
        ctx.beginPath();
        ctx.moveTo(postXScreen, py);
        ctx.lineTo(postXScreen - 15 * scale, py);
        ctx.stroke();
      }
      for (let i = 0; i < 4; i++) {
        const px = postXScreen - 15 * scale * i / 3;
        ctx.beginPath();
        ctx.moveTo(px, y1Screen);
        ctx.lineTo(px, y2Screen);
        ctx.stroke();
      }
    } else {
      // Right goal
      const postX = pitch.margin + pitch.width;
      const postXScreen = this.pitchToScreen(pitch, { x: postX, y: 0 }).x;
      const y1Screen = this.pitchToScreen(pitch, { x: 0, y: goalY1 }).y;
      const y2Screen = this.pitchToScreen(pitch, { x: 0, y: goalY2 }).y;

      ctx.strokeStyle = CONFIG.colors.goal;
      ctx.lineWidth = CONFIG.goal.postRadius * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(postXScreen, y1Screen);
      ctx.lineTo(postXScreen, y2Screen);
      ctx.stroke();

      ctx.strokeStyle = CONFIG.colors.net;
      ctx.lineWidth = 1 * scale;
      for (let i = 0; i < 8; i++) {
        const py = y1Screen + (y2Screen - y1Screen) * i / 7;
        ctx.beginPath();
        ctx.moveTo(postXScreen, py);
        ctx.lineTo(postXScreen + 15 * scale, py);
        ctx.stroke();
      }
      for (let i = 0; i < 4; i++) {
        const px = postXScreen + 15 * scale * i / 3;
        ctx.beginPath();
        ctx.moveTo(px, y1Screen);
        ctx.lineTo(px, y2Screen);
        ctx.stroke();
      }
    }
  }

  renderBall(ball, pitch) {
    const { ctx } = this;
    const screen = this.pitchToScreen(pitch, ball.pos);
    const r = ball.radius * screen.scale;

    // Shadow
    ctx.fillStyle = CONFIG.colors.shadow;
    ctx.beginPath();
    ctx.ellipse(screen.x, screen.y + r * 0.3, r * 0.7, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ball
    ctx.fillStyle = ball.color;
    ctx.beginPath();
    ctx.arc(screen.x, screen.y, r, 0, Math.PI * 2);
    ctx.fill();

    // Ball pattern (pentagon)
    ctx.strokeStyle = '#cccccc';
    ctx.lineWidth = Math.max(1, r * 0.1);
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const px = screen.x + Math.cos(a) * r * 0.6;
      const py = screen.y + Math.sin(a) * r * 0.6;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  renderPlayer(player, pitch, isControlled) {
    const { ctx } = this;
    const screen = this.pitchToScreen(pitch, player.pos);
    const r = player.radius * screen.scale;

    // Shadow
    ctx.fillStyle = CONFIG.colors.shadow;
    ctx.beginPath();
    ctx.ellipse(screen.x, screen.y + r * 0.4, r * 0.8, r * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body
    const gradient = ctx.createRadialGradient(
      screen.x - r * 0.3, screen.y - r * 0.3, 0,
      screen.x, screen.y, r
    );
    gradient.addColorStop(0, this.lightenColor(player.color, 0.3));
    gradient.addColorStop(1, this.darkenColor(player.color, 0.2));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(screen.x, screen.y, r, 0, Math.PI * 2);
    ctx.fill();

    // Outline
    ctx.strokeStyle = this.darkenColor(player.color, 0.4);
    ctx.lineWidth = Math.max(1, r * 0.1);
    ctx.stroke();

    // Role indicator
    ctx.fillStyle = CONFIG.colors.ui;
    ctx.font = `${Math.max(8, r * 0.6)}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const roleChar = player.role[0].toUpperCase();
    ctx.fillText(roleChar, screen.x, screen.y);

    // Controlled indicator
    if (isControlled) {
      ctx.strokeStyle = player.indicatorColor;
      ctx.lineWidth = Math.max(2, r * 0.15);
      ctx.beginPath();
      ctx.arc(screen.x, screen.y - r * 1.5, r * 0.5, 0, Math.PI * 2);
      ctx.stroke();

      // Arrow
      ctx.fillStyle = player.indicatorColor;
      ctx.beginPath();
      ctx.moveTo(screen.x, screen.y - r * 2.2);
      ctx.lineTo(screen.x - r * 0.4, screen.y - r * 1.5);
      ctx.lineTo(screen.x + r * 0.4, screen.y - r * 1.5);
      ctx.closePath();
      ctx.fill();
    }

    // Player number
    ctx.fillStyle = CONFIG.colors.ui;
    ctx.font = `${Math.max(6, r * 0.4)}px Arial`;
    ctx.fillText(String(player.id + 1), screen.x, screen.y + r * 0.8);
  }

  lightenColor(color, amount) {
    const hex = color.replace('#', '');
    const r = Math.min(255, parseInt(hex.substr(0, 2), 16) + 255 * amount);
    const g = Math.min(255, parseInt(hex.substr(2, 2), 16) + 255 * amount);
    const b = Math.min(255, parseInt(hex.substr(4, 2), 16) + 255 * amount);
    return `rgb(${r|0},${g|0},${b|0})`;
  }

  darkenColor(color, amount) {
    const hex = color.replace('#', '');
    const r = Math.max(0, parseInt(hex.substr(0, 2), 16) - 255 * amount);
    const g = Math.max(0, parseInt(hex.substr(2, 2), 16) - 255 * amount);
    const b = Math.max(0, parseInt(hex.substr(4, 2), 16) - 255 * amount);
    return `rgb(${r|0},${g|0},${b|0})`;
  }

  renderUI(gameState, pitch) {
    const { ctx } = this;
    const scale = this.pitchToScreen(pitch, { x: 0, y: 0 }).scale;

    // Scoreboard
    ctx.fillStyle = CONFIG.colors.ui;
    ctx.font = `bold ${Math.max(20, 28 * scale)}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    const scoreY = 10 * scale;
    const scoreText = `${gameState.homeTeam.score} - ${gameState.awayTeam.score}`;
    ctx.fillText(scoreText, this.logicalWidth / 2, scoreY);

    // Team names
    ctx.font = `${Math.max(12, 14 * scale)}px Arial`;
    ctx.fillStyle = CONFIG.colors.home;
    ctx.textAlign = 'right';
    ctx.fillText('FC STRIKERS', this.logicalWidth / 2 - 20 * scale, scoreY + 5 * scale);

    ctx.fillStyle = CONFIG.colors.away;
    ctx.textAlign = 'left';
    ctx.fillText('UNITED FC', this.logicalWidth / 2 + 20 * scale, scoreY + 5 * scale);

    // Timer
    const mins = Math.floor(gameState.timeLeft / 60);
    const secs = Math.floor(gameState.timeLeft % 60);
    const timeText = `${mins}:${secs.toString().padStart(2, '0')}`;
    ctx.fillStyle = CONFIG.colors.ui;
    ctx.textAlign = 'center';
    ctx.font = `bold ${Math.max(18, 24 * scale)}px Arial`;
    ctx.fillText(timeText, this.logicalWidth / 2, scoreY + 35 * scale);

    // Half indicator
    ctx.font = `${Math.max(10, 12 * scale)}px Arial`;
    ctx.fillStyle = CONFIG.colors.uiDim;
    ctx.fillText(gameState.half === 1 ? '1ST HALF' : '2ND HALF', this.logicalWidth / 2, scoreY + 60 * scale);

    // Controlled player indicator
    if (gameState.controlledPlayer) {
      const p = gameState.controlledPlayer;
      ctx.fillStyle = p.team === 'home' ? CONFIG.colors.home : CONFIG.colors.away;
      ctx.textAlign = 'left';
      ctx.font = `${Math.max(10, 12 * scale)}px Arial`;
      ctx.fillText(`[${p.role.toUpperCase()}]`, 15 * scale, this.logicalHeight - 15 * scale);
    }

    // Controls hint
    ctx.fillStyle = CONFIG.colors.uiDim;
    ctx.font = `${Math.max(8, 10 * scale)}px Arial`;
    ctx.textAlign = 'right';
    ctx.fillText('WASD/Arrows: Move  Space: Kick  Shift: Tackle  Q/E: Switch  P: Pause',
      this.logicalWidth - 10 * scale, this.logicalHeight - 10 * scale);
  }

  renderMenu(title, options, selectedIndex) {
    const { ctx } = this;
    this.clear();

    // Dark overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);

    ctx.fillStyle = CONFIG.colors.ui;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Title
    ctx.font = `bold ${Math.max(32, 48 * this.logicalWidth / 800)}px Arial`;
    ctx.fillText(title, this.logicalWidth / 2, this.logicalHeight / 2 - 80);

    // Options
    ctx.font = `${Math.max(20, 28 * this.logicalWidth / 800)}px Arial`;
    options.forEach((opt, i) => {
      const y = this.logicalHeight / 2 + i * 50;
      if (i === selectedIndex) {
        ctx.fillStyle = CONFIG.colors.home;
        ctx.fillText('▶ ' + opt, this.logicalWidth / 2, y);
      } else {
        ctx.fillStyle = CONFIG.colors.uiDim;
        ctx.fillText(opt, this.logicalWidth / 2, y);
      }
    });

    // Hint
    ctx.fillStyle = CONFIG.colors.uiDim;
    ctx.font = `${Math.max(12, 16 * this.logicalWidth / 800)}px Arial`;
    ctx.fillText('↑/↓ to navigate  Enter/Space to select', this.logicalWidth / 2, this.logicalHeight - 50);
  }

  renderPauseOverlay() {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);

    ctx.fillStyle = CONFIG.colors.ui;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${Math.max(40, 64 * this.logicalWidth / 800)}px Arial`;
    ctx.fillText('PAUSED', this.logicalWidth / 2, this.logicalHeight / 2 - 30);

    ctx.font = `${Math.max(18, 24 * this.logicalWidth / 800)}px Arial`;
    ctx.fillStyle = CONFIG.colors.uiDim;
    ctx.fillText('Press P or Escape to resume', this.logicalWidth / 2, this.logicalHeight / 2 + 30);
  }

  renderGameOver(winner, homeScore, awayScore) {
    const { ctx } = this;
    this.clear();

    ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
    ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (winner === 'home') {
      ctx.fillStyle = CONFIG.colors.home;
      ctx.font = `bold ${Math.max(48, 72 * this.logicalWidth / 800)}px Arial`;
      ctx.fillText('VICTORY!', this.logicalWidth / 2, this.logicalHeight / 2 - 60);
    } else if (winner === 'away') {
      ctx.fillStyle = CONFIG.colors.away;
      ctx.font = `bold ${Math.max(48, 72 * this.logicalWidth / 800)}px Arial`;
      ctx.fillText('DEFEAT', this.logicalWidth / 2, this.logicalHeight / 2 - 60);
    } else {
      ctx.fillStyle = CONFIG.colors.ui;
      ctx.font = `bold ${Math.max(48, 72 * this.logicalWidth / 800)}px Arial`;
      ctx.fillText('DRAW', this.logicalWidth / 2, this.logicalHeight / 2 - 60);
    }

    ctx.fillStyle = CONFIG.colors.ui;
    ctx.font = `${Math.max(32, 48 * this.logicalWidth / 800)}px Arial`;
    ctx.fillText(`${homeScore} - ${awayScore}`, this.logicalWidth / 2, this.logicalHeight / 2 + 10);

    ctx.font = `${Math.max(18, 24 * this.logicalWidth / 800)}px Arial`;
    ctx.fillStyle = CONFIG.colors.uiDim;
    ctx.fillText('Press Enter to return to menu', this.logicalWidth / 2, this.logicalHeight / 2 + 80);
  }
}