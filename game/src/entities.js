// Game entities: Ball, Player, Team
import { CONFIG } from './config.js';
import { audio } from './audio.js';
import { input } from './input.js';

export class Vec2 {
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }

  set(x, y) { this.x = x; this.y = y; return this; }
  copy(v) { this.x = v.x; this.y = v.y; return this; }
  clone() { return new Vec2(this.x, this.y); }
  add(v) { this.x += v.x; this.y += v.y; return this; }
  sub(v) { this.x -= v.x; this.y -= v.y; return this; }
  mul(s) { this.x *= s; this.y *= s; return this; }
  div(s) { this.x /= s; this.y /= s; return this; }
  len() { return Math.hypot(this.x, this.y); }
  len2() { return this.x * this.x + this.y * this.y; }
  normalize() { const l = this.len(); if (l > 0) this.div(l); return this; }
  limit(max) { const l = this.len(); if (l > max) this.mul(max / l); return this; }
  dist(v) { return Math.hypot(this.x - v.x, this.y - v.y); }
  angle() { return Math.atan2(this.y, this.x); }
  static fromAngle(a) { return new Vec2(Math.cos(a), Math.sin(a)); }
  lerp(v, t) { this.x += (v.x - this.x) * t; this.y += (v.y - this.y) * t; return this; }
}

export class Ball {
  constructor(x, y) {
    this.pos = new Vec2(x, y);
    this.vel = new Vec2(0, 0);
    this.radius = CONFIG.ball.radius;
    this.color = CONFIG.ball.color;
    this.lastTouch = null;
    this.lastTouchTime = 0;
  }

  update(dt, pitch) {
    this.vel.mul(Math.pow(CONFIG.ball.friction, dt * 60));
    this.pos.add(this.vel.clone().mul(dt));

    const margin = this.radius;
    const left = pitch.margin + margin;
    const right = pitch.margin + pitch.width - margin;
    const top = pitch.margin + margin;
    const bottom = pitch.margin + pitch.height - margin;

    const goalY1 = pitch.margin + pitch.height / 2 - CONFIG.goal.width / 2;
    const goalY2 = pitch.margin + pitch.height / 2 + CONFIG.goal.width / 2;
    const goalDepth = CONFIG.goal.depth;

    if (this.pos.x < pitch.margin + goalDepth &&
        this.pos.y > goalY1 && this.pos.y < goalY2) {
      if (this.pos.x < pitch.margin) {
        return 'away_goal';
      }
    } else {
      if (this.pos.x < left) {
        this.pos.x = left;
        this.vel.x = Math.abs(this.vel.x) * CONFIG.ball.restitution;
        audio.play('bounce');
      }
    }

    if (this.pos.x > pitch.margin + pitch.width - goalDepth &&
        this.pos.y > goalY1 && this.pos.y < goalY2) {
      if (this.pos.x > pitch.margin + pitch.width) {
        return 'home_goal';
      }
    } else {
      if (this.pos.x > right) {
        this.pos.x = right;
        this.vel.x = -Math.abs(this.vel.x) * CONFIG.ball.restitution;
        audio.play('bounce');
      }
    }

    if (this.pos.y < top) {
      this.pos.y = top;
      this.vel.y = Math.abs(this.vel.y) * CONFIG.ball.restitution;
      audio.play('bounce');
    }
    if (this.pos.y > bottom) {
      this.pos.y = bottom;
      this.vel.y = -Math.abs(this.vel.y) * CONFIG.ball.restitution;
      audio.play('bounce');
    }

    this.vel.limit(CONFIG.ball.maxSpeed);
    return null;
  }

  kick(direction, power, team) {
    this.vel.set(direction.x * power, direction.y * power);
    this.lastTouch = team;
    this.lastTouchTime = Date.now();
    audio.play('kick');
  }

  reset(x, y) {
    this.pos.set(x, y);
    this.vel.set(0, 0);
    this.lastTouch = null;
  }
}

export class Player {
  constructor(id, team, role, x, y) {
    this.id = id;
    this.team = team;
    this.role = role;
    this.pos = new Vec2(x, y);
    this.vel = new Vec2(0, 0);
    this.targetPos = new Vec2(x, y);
    this.radius = CONFIG.player.radius;
    this.color = CONFIG.player.color[team];
    this.indicatorColor = CONFIG.player.indicatorColor;
    this.isControlled = false;
    this.kickCooldown = 0;
    this.tackleCooldown = 0;
    this.stamina = 100;
    this.homePos = new Vec2(x, y);
  }

  update(dt, ball, pitch, allPlayers, isControlled) {
    this.isControlled = isControlled;
    this.kickCooldown = Math.max(0, this.kickCooldown - dt);
    this.tackleCooldown = Math.max(0, this.tackleCooldown - dt);

    if (isControlled) {
      this.updateControlled(dt, ball, pitch);
    } else {
      this.updateAI(dt, ball, pitch, allPlayers);
    }

    this.pos.add(this.vel.clone().mul(dt));

    const margin = this.radius;
    const left = pitch.margin + margin;
    const right = pitch.margin + pitch.width - margin;
    const top = pitch.margin + margin;
    const bottom = pitch.margin + pitch.height - margin;

    if (this.role === 'keeper') {
      const goalX = this.team === 'home' ? pitch.margin + CONFIG.goal.depth : pitch.margin + pitch.width - CONFIG.goal.depth;
      const keeperRange = 80;
      if (this.pos.x < goalX - keeperRange) this.pos.x = goalX - keeperRange;
      if (this.pos.x > goalX + keeperRange) this.pos.x = goalX + keeperRange;
    }

    this.pos.x = Math.max(left, Math.min(right, this.pos.x));
    this.pos.y = Math.max(top, Math.min(bottom, this.pos.y));
    this.vel.limit(CONFIG.player.maxSpeed);
  }

  updateControlled(dt, ball, pitch) {
    const inputX = (input.isDown('right') ? 1 : 0) - (input.isDown('left') ? 1 : 0);
    const inputY = (input.isDown('down') ? 1 : 0) - (input.isDown('up') ? 1 : 0);

    if (inputX !== 0 || inputY !== 0) {
      const dir = new Vec2(inputX, inputY).normalize();
      const accel = CONFIG.player.acceleration;
      this.vel.add(dir.clone().mul(accel * dt));
    } else {
      this.vel.mul(0.9);
    }

    if ((input.isPressed('kick') || input.getGamepadButtons().kick) && this.kickCooldown <= 0) {
      this.tryKick(ball);
    }

    if ((input.isPressed('tackle') || input.getGamepadButtons().tackle) && this.tackleCooldown <= 0) {
      this.tryTackle(ball);
    }
  }

  updateAI(dt, ball, pitch, allPlayers) {
    let target = this.homePos.clone();
    const ballDist = this.pos.dist(ball.pos);
    const isBallInOurHalf = (this.team === 'home')
      ? ball.pos.x < pitch.margin + pitch.width / 2
      : ball.pos.x > pitch.margin + pitch.width / 2;

    switch (this.role) {
      case 'keeper':
        target.x = this.team === 'home'
          ? pitch.margin + CONFIG.goal.depth + 20
          : pitch.margin + pitch.width - CONFIG.goal.depth - 20;
        target.y = pitch.margin + pitch.height / 2;
        if (isBallInOurHalf && ballDist < 150) {
          target.y = ball.pos.y;
        }
        break;

      case 'defender':
        const goalX = this.team === 'home' ? pitch.margin : pitch.margin + pitch.width;
        const goalY = pitch.margin + pitch.height / 2;
        if (isBallInOurHalf) {
          target.x = (ball.pos.x + goalX) / 2;
          target.y = (ball.pos.y + goalY) / 2;
        } else {
          target = this.homePos.clone();
        }
        break;

      case 'midfielder':
        if (isBallInOurHalf) {
          target.x = (ball.pos.x + this.homePos.x) / 2;
          target.y = ball.pos.y;
        } else {
          target.x = (ball.pos.x + this.homePos.x) / 2;
          target.y = ball.pos.y;
        }
        break;

      case 'striker':
        if (!isBallInOurHalf) {
          target.x = ball.pos.x + (this.team === 'home' ? 30 : -30);
          target.y = ball.pos.y;
        } else {
          target = this.homePos.clone();
        }
        break;
    }

    target.x += (Math.random() - 0.5) * CONFIG.ai.positionNoise;
    target.y += (Math.random() - 0.5) * CONFIG.ai.positionNoise;

    const toTarget = new Vec2(target.x - this.pos.x, target.y - this.pos.y);
    const dist = toTarget.len();

    if (dist > 5) {
      toTarget.normalize().mul(CONFIG.player.acceleration * 0.7);
      this.vel.add(toTarget.clone().mul(dt));
    } else {
      this.vel.mul(0.95);
    }

    if (ballDist < CONFIG.player.tackleRange && this.kickCooldown <= 0) {
      const goalX = this.team === 'home' ? pitch.margin + pitch.width : pitch.margin;
      const goalDist = Math.abs(this.pos.x - goalX);

      if (goalDist < 150 && Math.random() < CONFIG.ai.kickAccuracy) {
        const shootDir = new Vec2(goalX - this.pos.x, (pitch.margin + pitch.height / 2) - this.pos.y).normalize();
        this.kickBall(ball, shootDir, CONFIG.player.kickPower * 0.9);
      } else if (Math.random() < 0.7) {
        this.passToTeammate(ball, allPlayers);
      }
    }

    if (ballDist < CONFIG.player.tackleRange * 0.8 && this.tackleCooldown <= 0 && Math.random() < 0.3) {
      this.tryTackle(ball);
    }
  }

  tryKick(ball) {
    const dist = this.pos.dist(ball.pos);
    if (dist < CONFIG.player.tackleRange + ball.radius) {
      let dir;
      const goalX = this.team === 'home'
        ? CONFIG.pitch.margin + CONFIG.pitch.width
        : CONFIG.pitch.margin;
      const goalY = CONFIG.pitch.margin + CONFIG.pitch.height / 2;
      dir = new Vec2(goalX - this.pos.x, goalY - this.pos.y).normalize();
      this.kickBall(ball, dir, CONFIG.player.kickPower);
    }
  }

  kickBall(ball, dir, power) {
    ball.kick(dir, power, this.team);
    this.kickCooldown = CONFIG.player.kickCooldown;
  }

  passToTeammate(ball, allPlayers) {
    let bestMate = null;
    let bestDist = Infinity;
    for (const p of allPlayers) {
      if (p.team === this.team && p !== this) {
        const d = this.pos.dist(p.pos);
        if (d < bestDist && d < 200) {
          bestDist = d;
          bestMate = p;
        }
      }
    }
    if (bestMate) {
      const dir = new Vec2(bestMate.pos.x - this.pos.x, bestMate.pos.y - this.pos.y).normalize();
      this.kickBall(ball, dir, CONFIG.player.kickPower * 0.7);
    }
  }

  tryTackle(ball) {
    const dist = this.pos.dist(ball.pos);
    if (dist < CONFIG.player.tackleRange + ball.radius) {
      const dir = new Vec2(ball.pos.x - this.pos.x, ball.pos.y - this.pos.y).normalize();
      ball.vel.add(dir.clone().mul(CONFIG.player.kickPower * 0.5));
      ball.lastTouch = this.team;
      this.tackleCooldown = CONFIG.player.tackleCooldown;
      audio.play('tackle');
    }
  }

  reset(x, y) {
    this.pos.set(x, y);
    this.vel.set(0, 0);
    this.targetPos.set(x, y);
    this.homePos.set(x, y);
    this.kickCooldown = 0;
    this.tackleCooldown = 0;
  }
}

export class Team {
  constructor(side, pitch) {
    this.side = side;
    this.players = [];
    this.score = 0;
    this.controlledIndex = 0;
    this.createPlayers(pitch);
  }

  createPlayers(pitch) {
    const formation = CONFIG.team.formation[this.side];
    for (let i = 0; i < formation.length; i++) {
      const f = formation[i];
      const x = pitch.margin + f.x * pitch.width;
      const y = pitch.margin + f.y * pitch.height;
      const player = new Player(i, this.side, f.role, x, y);
      this.players.push(player);
    }
    this.players[0].isControlled = true;
  }

  getControlled() {
    return this.players[this.controlledIndex];
  }

  switchControl() {
    this.players[this.controlledIndex].isControlled = false;
    this.controlledIndex = (this.controlledIndex + 1) % this.players.length;
    this.players[this.controlledIndex].isControlled = true;
  }

  reset(pitch) {
    const formation = CONFIG.team.formation[this.side];
    for (let i = 0; i < this.players.length; i++) {
      const f = formation[i];
      const x = pitch.margin + f.x * pitch.width;
      const y = pitch.margin + f.y * pitch.height;
      this.players[i].reset(x, y);
    }
    this.controlledIndex = 0;
    this.players[0].isControlled = true;
  }

  update(dt, ball, pitch, allPlayers) {
    for (const player of this.players) {
      const isControlled = (this.side === 'home' && player.isControlled);
      player.update(dt, ball, pitch, allPlayers, isControlled);
    }
  }
}