// Game configuration
export const CONFIG = {
  // Canvas
  canvasId: 'game',

  // Pitch dimensions (logical units)
  pitch: {
    width: 800,
    height: 500,
    margin: 40,
    grassColor: '#1a3a1a',
    lineColor: '#ffffff',
    lineWidth: 3,
  },

  // Goals
  goal: {
    width: 120,
    height: 20,
    depth: 30,
    postRadius: 6,
    color: '#ffffff',
    netColor: '#dddddd',
  },

  // Ball
  ball: {
    radius: 10,
    color: '#ffffff',
    friction: 0.985,
    maxSpeed: 400,
    restitution: 0.7,
    mass: 1,
  },

  // Players
  player: {
    radius: 16,
    maxSpeed: 200,
    acceleration: 800,
    kickPower: 350,
    kickCooldown: 0.15,
    tackleRange: 28,
    tackleCooldown: 0.5,
    color: { home: '#0066ff', away: '#ff3300' },
    indicatorColor: '#ffff00',
  },

  // Team setup
  team: {
    playersPerSide: 5, // 4 field + 1 keeper
    formation: {
      home: [
        { x: 0.12, y: 0.5, role: 'keeper' },
        { x: 0.30, y: 0.25, role: 'defender' },
        { x: 0.30, y: 0.75, role: 'defender' },
        { x: 0.55, y: 0.5, role: 'midfielder' },
        { x: 0.75, y: 0.5, role: 'striker' },
      ],
      away: [
        { x: 0.88, y: 0.5, role: 'keeper' },
        { x: 0.70, y: 0.25, role: 'defender' },
        { x: 0.70, y: 0.75, role: 'defender' },
        { x: 0.45, y: 0.5, role: 'midfielder' },
        { x: 0.25, y: 0.5, role: 'striker' },
      ],
    },
  },

  // Match
  match: {
    duration: 180, // seconds (3 minutes for demo)
    halfTime: 90,
  },

  // AI
  ai: {
    reactionDelay: 0.1,
    positionNoise: 15,
    kickAccuracy: 0.85,
    interceptRange: 100,
    supportDistance: 80,
  },

  // Controls
  controls: {
    left: ['ArrowLeft', 'KeyA'],
    right: ['ArrowRight', 'KeyD'],
    up: ['ArrowUp', 'KeyW'],
    down: ['ArrowDown', 'KeyS'],
    kick: ['Space', 'KeyK'],
    tackle: ['ShiftLeft', 'KeyL'],
    switch: ['KeyQ', 'KeyE'],
    pause: ['Escape', 'KeyP'],
  },

  // Colors
  colors: {
    ui: '#ffffff',
    uiDim: '#88aa88',
    home: '#0066ff',
    away: '#ff3300',
    ball: '#ffffff',
    grass: '#1a3a1a',
    grassDark: '#153015',
    grassLight: '#204520',
    line: '#ffffff',
    goal: '#ffffff',
    net: '#dddddd',
    shadow: 'rgba(0,0,0,0.3)',
  },

  // Audio
  audio: {
    enabled: true,
    masterVolume: 0.5,
  },

  // Debug
  debug: false,
};