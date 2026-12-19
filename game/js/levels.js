// Four architecturally distinct museum wings with walls, velvet rugs, shadows,
// chandeliers, skylights, hackable security terminals with floor wiring conduits,
// patrolling guards (standard + captain), cameras, lasers, grapple anchors, and loot.

const OUTER_WALLS = [
  [40, 80, 1200, 14],
  [40, 668, 1200, 14],
  [40, 80, 14, 602],
  [1226, 80, 14, 602],
];

export const LEVELS = [
  // =========================================================================
  // WING I — THE MARBLE GALLERY
  // =========================================================================
  {
    id: 'gallery',
    theme: 'gallery',
    name: 'I · THE MARBLE GALLERY',
    relicName: 'THE SAPPHIRE SCARAB',
    sub: 'Velvet rugs muffle footsteps. Cut the chandelier breaker or slip between cones.',
    start: [118, 606],
    exit: [1174, 142],
    coins: 4,
    smokes: 2,
    walls: [
      ...OUTER_WALLS,
      [290, 198, 190, 24],
      [800, 198, 190, 24],
      [290, 538, 190, 24],
      [800, 538, 190, 24],
      [536, 294, 24, 176],
      [720, 294, 24, 176],
      [168, 360, 122, 22],
      [990, 360, 122, 22],
    ],
    rugs: [
      [464, 248, 352, 268],
      [104, 482, 160, 168],
      [1016, 200, 174, 250],
    ],
    shadows: [
      [56, 474, 192, 192],
      [1032, 474, 192, 192],
      [56, 96, 214, 120],
    ],
    lights: [
      { x: 640, y: 382, r: 192, on: true },
      { x: 640, y: 146, r: 128, on: true },
      { x: 640, y: 616, r: 128, on: true },
    ],
    skylights: [
      [215, 250, 96, 56],
      [965, 450, 96, 56],
    ],
    paintings: [
      [385, 196, 0],
      [895, 196, 1],
      [385, 536, 2],
      [895, 536, 3],
    ],
    cases: [
      [340, 380],
      [940, 380],
    ],
    plants: [
      [112, 162],
      [1168, 616],
      [112, 304],
      [1168, 304],
    ],
    terminals: [
      {
        x: 248, y: 120,
        label: 'CUT HALL LIGHTS',
        targetType: 'lights',
        targets: [0],
        conduit: [[248, 120], [248, 160], [640, 160], [640, 382]],
      },
    ],
    guards: [
      { role: 'guard', path: [[416, 272], [864, 272], [864, 492], [416, 492]], speed: 62 },
      { role: 'guard', path: [[1142, 224], [1142, 558]], speed: 58 },
    ],
    cams: [
      { x: 640, y: 100, base: Math.PI / 2, sweep: 0.72 },
    ],
    lasers: [],
    anchors: [
      [640, 148],
      [184, 148],
      [1090, 148],
      [184, 614],
      [1090, 614],
      [640, 614],
    ],
    loot: [
      [640, 382, 'relic'],
      [148, 146, 'gem'],
      [1128, 612, 'gem'],
      [640, 616, 'gem'],
    ],
  },

  // =========================================================================
  // WING II — THE AMBER CONSERVATORY
  // =========================================================================
  {
    id: 'conservatory',
    theme: 'conservatory',
    name: 'II · THE AMBER CONSERVATORY',
    relicName: 'THE GILDED ASTROLABE',
    sub: 'Hide downed guards in shadow alcoves. A Security Captain patrols the east wing.',
    start: [116, 152],
    exit: [1174, 608],
    coins: 4,
    smokes: 2,
    walls: [
      ...OUTER_WALLS,
      [250, 94, 24, 234],
      [250, 424, 24, 244],
      [500, 210, 24, 260],
      [756, 210, 24, 260],
      [500, 210, 110, 24],
      [670, 210, 110, 24],
      [500, 446, 280, 24],
      [964, 94, 24, 234],
      [964, 424, 24, 244],
    ],
    rugs: [
      [532, 242, 216, 196],
      [92, 250, 134, 280],
      [1020, 220, 174, 260],
    ],
    shadows: [
      [56, 514, 190, 152],
      [304, 96, 168, 118],
      [808, 540, 152, 126],
      [1036, 96, 188, 126],
    ],
    lights: [
      { x: 640, y: 340, r: 175, on: true },
      { x: 386, y: 380, r: 145, on: true },
      { x: 874, y: 340, r: 145, on: true },
    ],
    skylights: [
      [340, 290, 90, 62],
      [840, 250, 90, 62],
      [600, 560, 88, 54],
    ],
    paintings: [
      [640, 444, 4],
      [152, 86, 1],
      [1100, 86, 0],
    ],
    cases: [
      [386, 540],
      [874, 170],
    ],
    plants: [
      [108, 594],
      [1160, 146],
      [444, 140],
      [836, 598],
      [640, 536],
    ],
    terminals: [
      {
        x: 332, y: 120,
        label: 'DISABLE WEST CAM',
        targetType: 'cams',
        targets: [0],
        conduit: [[332, 120], [410, 120], [410, 658]],
      },
      {
        x: 840, y: 636,
        label: 'CUT ATRIUM LIGHTS',
        targetType: 'lights',
        targets: [0, 2],
        conduit: [[840, 636], [840, 510], [640, 510], [640, 340]],
      },
    ],
    guards: [
      { role: 'guard', path: [[386, 180], [386, 586], [326, 586], [326, 180]], speed: 64 },
      { role: 'captain', path: [[874, 168], [874, 530], [824, 530], [824, 168]], speed: 68 },
      { role: 'guard', path: [[1096, 184], [1096, 510]], speed: 60 },
    ],
    cams: [
      { x: 410, y: 660, base: -Math.PI / 2, sweep: 0.72 },
      { x: 1218, y: 374, base: Math.PI, sweep: 0.68 },
    ],
    lasers: [],
    anchors: [
      [164, 376],
      [386, 376],
      [640, 146],
      [640, 578],
      [874, 376],
      [1096, 376],
    ],
    loot: [
      [640, 336, 'relic'],
      [148, 594, 'gem'],
      [1132, 148, 'gem'],
      [640, 594, 'gem'],
    ],
  },

  // =========================================================================
  // WING III — THE LASER VAULT
  // =========================================================================
  {
    id: 'vault',
    theme: 'vault',
    name: 'III · THE LASER VAULT',
    relicName: 'THE OBSIDIAN CHALICE',
    sub: 'Tripwires telegraph before igniting. Follow floor conduits to disable laser grids.',
    start: [118, 610],
    exit: [1174, 610],
    coins: 4,
    smokes: 2,
    walls: [
      ...OUTER_WALLS,
      [252, 94, 24, 290],
      [252, 474, 24, 194],
      [564, 240, 24, 428],
      [876, 94, 24, 290],
      [876, 474, 24, 194],
      [382, 346, 182, 24],
      [726, 346, 150, 24],
      [1002, 242, 152, 24],
      [126, 242, 126, 24],
    ],
    rugs: [
      [602, 114, 256, 212],
      [932, 474, 270, 178],
    ],
    shadows: [
      [56, 478, 190, 188],
      [292, 560, 252, 106],
      [904, 96, 108, 126],
    ],
    lights: [
      { x: 730, y: 218, r: 174, on: true },
      { x: 1066, y: 560, r: 152, on: true },
      { x: 146, y: 162, r: 124, on: true },
    ],
    skylights: [
      [404, 176, 86, 56],
      [690, 466, 86, 56],
    ],
    paintings: [
      [730, 88, 2],
      [1066, 472, 3],
      [152, 240, 4],
    ],
    cases: [
      [454, 488],
      [744, 586],
    ],
    plants: [
      [112, 612],
      [730, 624],
      [1168, 162],
    ],
    terminals: [
      {
        x: 312, y: 632,
        label: 'DISABLE WEST LASER',
        targetType: 'lasers',
        targets: [0],
        conduit: [[312, 632], [312, 424], [564, 424]],
      },
      {
        x: 616, y: 132,
        label: 'DISABLE VAULT LASERS',
        targetType: 'lasers',
        targets: [1, 2],
        conduit: [[616, 132], [616, 300], [876, 300], [900, 424]],
      },
    ],
    guards: [
      { role: 'guard', path: [[336, 180], [336, 540], [306, 540], [306, 180]], speed: 66 },
      { role: 'captain', path: [[630, 560], [704, 560], [704, 180], [630, 180]], speed: 70 },
      { role: 'guard', path: [[954, 176], [954, 434]], speed: 64 },
    ],
    cams: [
      { x: 416, y: 100, base: Math.PI / 2, sweep: 0.78 },
      { x: 1066, y: 660, base: -Math.PI / 2, sweep: 0.78 },
    ],
    lasers: [
      { x1: 276, y1: 424, x2: 564, y2: 424, ph: 0.0 },
      { x1: 588, y1: 300, x2: 876, y2: 300, ph: 1.55 },
      { x1: 900, y1: 424, x2: 1226, y2: 424, ph: 2.95 },
    ],
    anchors: [
      [150, 152],
      [416, 168],
      [730, 152],
      [1066, 152],
      [416, 612],
      [730, 594],
      [1066, 540],
    ],
    loot: [
      [1066, 152, 'relic'],
      [416, 616, 'gem'],
      [730, 152, 'gem'],
      [150, 152, 'gem'],
      [1162, 304, 'gem'],
    ],
  },

  // =========================================================================
  // WING IV — THE CROWN ATRIUM
  // =========================================================================
  {
    id: 'atrium',
    theme: 'atrium',
    name: 'IV · THE CROWN ATRIUM',
    relicName: 'THE IMPERIAL CROWN',
    sub: 'The Crown rests under five guards, three cameras, and twin laser gates.',
    start: [640, 626],
    exit: [1174, 140],
    coins: 5,
    smokes: 2,
    walls: [
      ...OUTER_WALLS,
      [470, 190, 340, 24],
      [470, 190, 24, 154],
      [786, 190, 24, 154],
      [180, 300, 200, 24],
      [900, 300, 200, 24],
      [180, 500, 200, 24],
      [900, 500, 200, 24],
      [300, 120, 24, 120],
      [956, 120, 24, 120],
      [614, 434, 52, 114],
    ],
    rugs: [
      [442, 112, 396, 260],
      [90, 542, 298, 120],
      [892, 542, 298, 120],
    ],
    shadows: [
      [56, 540, 322, 126],
      [902, 540, 322, 126],
      [56, 96, 232, 114],
      [992, 96, 232, 114],
    ],
    lights: [
      { x: 640, y: 298, r: 214, on: true },
      { x: 640, y: 616, r: 138, on: true },
      { x: 204, y: 400, r: 122, on: true },
      { x: 1076, y: 400, r: 122, on: true },
    ],
    skylights: [
      [396, 224, 62, 74],
      [822, 224, 62, 74],
    ],
    paintings: [
      [640, 88, 0],
      [240, 298, 1],
      [1040, 298, 2],
    ],
    cases: [
      [278, 412],
      [1002, 412],
    ],
    plants: [
      [114, 212],
      [1086, 212],
      [452, 620],
      [828, 620],
    ],
    terminals: [
      {
        x: 242, y: 120,
        label: 'DISABLE CROWN LASER',
        targetType: 'lasers',
        targets: [0],
        conduit: [[242, 120], [242, 164], [440, 164], [440, 344], [494, 344]],
      },
      {
        x: 1022, y: 636,
        label: 'CUT EAST CAM & LIGHTS',
        targetType: 'cams',
        targets: [2],
        conduit: [[1022, 636], [1196, 636], [1196, 400]],
      },
    ],
    guards: [
      { role: 'captain', path: [[386, 414], [894, 414]], speed: 68 },
      { role: 'guard', path: [[118, 180], [118, 594]], speed: 64 },
      { role: 'guard', path: [[1162, 594], [1162, 180]], speed: 64 },
      { role: 'captain', path: [[386, 146], [894, 146]], speed: 74 },
      { role: 'guard', path: [[424, 240], [424, 560]], speed: 62 },
    ],
    cams: [
      { x: 640, y: 100, base: Math.PI / 2, sweep: 0.62 },
      { x: 60, y: 400, base: 0, sweep: 0.66 },
      { x: 1220, y: 400, base: Math.PI, sweep: 0.66 },
    ],
    lasers: [
      { x1: 494, y1: 344, x2: 786, y2: 344, ph: 0.0 },
      { x1: 380, y1: 472, x2: 614, y2: 472, ph: 1.4 },
      { x1: 666, y1: 472, x2: 900, y2: 472, ph: 2.7 },
    ],
    anchors: [
      [640, 146],
      [184, 146],
      [1096, 146],
      [414, 386],
      [866, 386],
      [184, 608],
      [1096, 608],
    ],
    loot: [
      [640, 276, 'crown'],
      [148, 146, 'gem'],
      [1132, 610, 'gem'],
      [148, 610, 'gem'],
      [1132, 146, 'gem'],
    ],
  },
];
