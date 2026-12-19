// Core tuning constants, visual themes, and guard archetype definitions.

export const W = 1280;
export const H = 720;
export const HUD = 60;
export const TAU = Math.PI * 2;

export const PLAY_LEFT = 54;
export const PLAY_RIGHT = 1226;
export const PLAY_TOP = 94;
export const PLAY_BOTTOM = 668;

export const P_RADIUS = 14;
export const G_RADIUS = 16;

export const SPEED = {
  WALK: 190,
  SNEAK: 98,
  DRAG: 82,
  ROLL: 560,
  GRAPPLE: 960,
};

export const TIMING = {
  ROLL_DUR: 0.32,
  ROLL_CD: 0.78,
  ROLL_IFRAMES: 0.42,
  GRAPPLE_DUR: 0.26,
  GRAPPLE_CD: 1.15,
  GRAPPLE_IFRAMES: 0.38,
  COMBO_WINDOW: 4.2,
  SMOKE_DUR: 5.0,
  VISION_DUR: 3.4,
  VISION_CD: 7.0,
  LASER_PERIOD: 3.4,
  LASER_ON: 2.15,
  LASER_WARN: 0.35, // telegraph flicker before turning ON
};

export const STEALTH = {
  STEP_NOISE_MARBLE: 122,
  STEP_NOISE_CARPET: 32,
  COIN_NOISE: 245,
  DECOY_NOISE: 370,
  LOUD_TAKEDOWN_NOISE: 270,
  RADIO_ALERT_RANGE: 380,
  TAKEDOWN_RANGE: 58,
  INTERACT_RANGE: 64,
  BODY_SPOT_RANGE: 155,
};

export const ARCHETYPES = {
  guard: {
    label: 'Guard',
    visionRange: 252,
    visionFov: 1.18,
    chaseSpeed: 164,
    detectMult: 1.0,
    canRadio: false,
    coat: '#1e3559',
    trim: '#d4af37',
    cap: '#13233d',
  },
  captain: {
    label: 'Captain',
    visionRange: 290,
    visionFov: 1.32,
    chaseSpeed: 176,
    detectMult: 1.25,
    canRadio: true,
    coat: '#4a1b2c',
    trim: '#ffd76a',
    cap: '#2e0f1a',
  },
};

export const THEMES = {
  gallery: {
    floorA: '#10182a',
    floorB: '#141f36',
    grout: 'rgba(135,170,225,0.08)',
    vein: 'rgba(180,205,245,0.045)',
    rugFill: '#4d1424',
    rugBorder: '#d4af37',
    rugInner: 'rgba(255,220,130,0.32)',
    wallTop: '#3b4d75',
    wallMid: '#263454',
    wallBot: '#161f36',
    wallTrim: '#d8b44c',
    ambientDark: 'rgba(4,8,18,0.44)',
    moonTint: 'rgba(140,185,255,0.085)',
    accent: '#ffd76a',
  },
  conservatory: {
    floorA: '#0d1c1b',
    floorB: '#122624',
    grout: 'rgba(120,210,185,0.08)',
    vein: 'rgba(160,235,210,0.045)',
    rugFill: '#1a4239',
    rugBorder: '#c9a653',
    rugInner: 'rgba(130,240,200,0.28)',
    wallTop: '#2d4e48',
    wallMid: '#1d3632',
    wallBot: '#11211e',
    wallTrim: '#d2b262',
    ambientDark: 'rgba(3,12,11,0.46)',
    moonTint: 'rgba(120,235,210,0.09)',
    accent: '#6ff5cc',
  },
  vault: {
    floorA: '#14121c',
    floorB: '#1b1826',
    grout: 'rgba(215,120,140,0.08)',
    vein: 'rgba(220,160,180,0.04)',
    rugFill: '#3b101d',
    rugBorder: '#e26a78',
    rugInner: 'rgba(255,140,155,0.26)',
    wallTop: '#47364c',
    wallMid: '#312336',
    wallBot: '#1c1421',
    wallTrim: '#e08963',
    ambientDark: 'rgba(8,4,12,0.48)',
    moonTint: 'rgba(220,130,175,0.075)',
    accent: '#ff7d8d',
  },
  atrium: {
    floorA: '#131624',
    floorB: '#191d30',
    grout: 'rgba(212,175,55,0.09)',
    vein: 'rgba(255,228,155,0.045)',
    rugFill: '#5a1122',
    rugBorder: '#f0c850',
    rugInner: 'rgba(255,225,130,0.36)',
    wallTop: '#454063',
    wallMid: '#2d2a45',
    wallBot: '#1a182b',
    wallTrim: '#f2cb57',
    ambientDark: 'rgba(6,6,16,0.44)',
    moonTint: 'rgba(170,195,255,0.085)',
    accent: '#ffe078',
  },
};
