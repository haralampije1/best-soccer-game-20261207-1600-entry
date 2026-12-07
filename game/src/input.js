// Input handling
import { CONFIG } from './config.js';

export class InputManager {
  constructor() {
    this.keys = new Set();
    this.keyMap = new Map();
    this.pressedThisFrame = new Set();
    this.releasedThisFrame = new Set();
    this.gamepads = [];

    this.setupKeyboard();
    this.setupGamepad();
  }

  setupKeyboard() {
    // Build reverse map from key to action
    for (const [action, keys] of Object.entries(CONFIG.controls)) {
      for (const key of keys) {
        this.keyMap.set(key, action);
      }
    }

    window.addEventListener('keydown', (e) => {
      const action = this.keyMap.get(e.code);
      if (action && !this.keys.has(action)) {
        this.pressedThisFrame.add(action);
      }
      this.keys.add(action);
      // Prevent default for game keys
      if (action) e.preventDefault();
    });

    window.addEventListener('keyup', (e) => {
      const action = this.keyMap.get(e.code);
      if (action) {
        this.keys.delete(action);
        this.releasedThisFrame.add(action);
      }
    });

    // Handle focus loss
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pressedThisFrame.clear();
      this.releasedThisFrame.clear();
    });
  }

  setupGamepad() {
    window.addEventListener('gamepadconnected', (e) => {
      this.gamepads[e.gamepad.index] = e.gamepad;
    });
    window.addEventListener('gamepaddisconnected', (e) => {
      delete this.gamepads[e.gamepad.index];
    });
  }

  update() {
    this.pressedThisFrame.clear();
    this.releasedThisFrame.clear();

    // Poll gamepads
    const gamepads = navigator.getGamepads();
    for (let i = 0; i < gamepads.length; i++) {
      const gp = gamepads[i];
      if (gp) this.gamepads[i] = gp;
    }
  }

  isDown(action) {
    return this.keys.has(action);
  }

  isPressed(action) {
    return this.pressedThisFrame.has(action);
  }

  isReleased(action) {
    return this.releasedThisFrame.has(action);
  }

  getAxis(axis) {
    // Keyboard fallback
    if (axis === 'horizontal') {
      let val = 0;
      if (this.isDown('left')) val -= 1;
      if (this.isDown('right')) val += 1;
      return val;
    }
    if (axis === 'vertical') {
      let val = 0;
      if (this.isDown('up')) val -= 1;
      if (this.isDown('down')) val += 1;
      return val;
    }

    // Gamepad
    for (const gp of this.gamepads) {
      if (gp) {
        if (axis === 'horizontal') return gp.axes[0] || 0;
        if (axis === 'vertical') return gp.axes[1] || 0;
        if (axis === 'rightHorizontal') return gp.axes[2] || 0;
        if (axis === 'rightVertical') return gp.axes[3] || 0;
      }
    }
    return 0;
  }

  getGamepadButtons() {
    const buttons = { kick: false, tackle: false, switch: false, pause: false };
    for (const gp of this.gamepads) {
      if (gp) {
        if (gp.buttons[0]?.pressed) buttons.kick = true;      // A
        if (gp.buttons[1]?.pressed) buttons.tackle = true;    // B
        if (gp.buttons[4]?.pressed) buttons.switch = true;    // LB
        if (gp.buttons[9]?.pressed) buttons.pause = true;     // Start
      }
    }
    return buttons;
  }
}

export const input = new InputManager();