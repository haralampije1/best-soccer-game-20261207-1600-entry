// Minimal world.js for screenshot staging compatibility
export const KIND_BLOCK = 0;
export const KIND_COIN = 1;
export const EVENT_HIT = 1;
export const EVENT_COIN = 2;
export const EVENT_OVER = 4;

// Dummy createWorld for compatibility
export function createWorld(random) {
  return {
    state: {},
    reset() {},
    step() { return 0; }
  };
}