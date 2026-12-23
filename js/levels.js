(() => {
  "use strict";
  const NS = (window.FrescoSextant = window.FrescoSextant || {});

  /**
   * Level definitions for G1075: Fresco Sextant.
   * Grid uses 23x12 tiles of 48px inside the 1200x740 canvas.
   * Tile legend:
   *   '.' = Fresco sea abyss (impassable open painted sea)
   *   '#' = Solid travertine/wood scaffold
   *   'S' = Solid Sextant Node pedestal pad
   *   'U' = Unstable plaster floor tile (crumbles 2.0s after stepped on)
   */

  const TILE_SIZE = 48;
  const GRID_COLS = 23;
  const GRID_ROWS = 12;
  const GRID_ORIGIN_X = 48;
  const GRID_ORIGIN_Y = 94;

  function tileCenter(col, row) {
    return {
      x: GRID_ORIGIN_X + (col + 0.5) * TILE_SIZE,
      y: GRID_ORIGIN_Y + (row + 0.5) * TILE_SIZE,
    };
  }

  const LEVELS = [
  {
    id: 1,
    name: "Level 1: Calm Dome Scaffolds",
    subtitle: "Guided Starter Stage — Chart Safe Sea Lanes Between Moving Shoals",
    guided: true,
    plasterRate: 0.72, // % per second (~138s base window)
    plasterReliefOnLock: 8,
    activePlasterEnabled: false,
    // Level 1 calm Renaissance dome scaffold grid:
    gridRows: [
      ".......................",
      ".######................",
      ".######................",
      ".####S#................",
      ".#####.................",
      ".#####.................",
      ".#####.................",
      ".#####.................",
      ".####S#................",
      ".######................",
      ".######................",
      ".......................",
    ],
    playerStart: { col: 2.2, row: 5.5 },
    sextants: [
      {
        id: "I",
        label: "Sextant I",
        col: 5,
        row: 3,
        beacon: { col: 18.2, row: 2.2, label: "Beacon Alpha" },
        initialAngle: 0.62, // ~+35.5 deg
        toleranceRad: 0.068, // ~3.9 deg
        lockDuration: 0.62,
      },
      {
        id: "II",
        label: "Sextant II",
        col: 5,
        row: 8,
        beacon: { col: 18.2, row: 9.2, label: "Beacon Beta" },
        initialAngle: -0.66, // ~-37.8 deg
        toleranceRad: 0.068,
        lockDuration: 0.62,
      },
    ],
    shoals: [
      {
        id: "shoal-1a",
        name: "North Reef Bank",
        rx: 38,
        ry: 24,
        angle: 0.15,
        mode: "linear",
        ax: 525,
        ay: 148,
        bx: 525,
        by: 345,
        speed: 0.85,
        phase: 0.1,
      },
      {
        id: "shoal-1b",
        name: "Gilded Sandbar",
        rx: 42,
        ry: 26,
        angle: -0.2,
        mode: "linear",
        ax: 725,
        ay: 345,
        bx: 725,
        by: 145,
        speed: 1.05,
        phase: 1.6,
      },
      {
        id: "shoal-2a",
        name: "South Atoll",
        rx: 40,
        ry: 25,
        angle: -0.1,
        mode: "linear",
        ax: 545,
        ay: 415,
        bx: 545,
        by: 615,
        speed: 0.92,
        phase: 0.9,
      },
      {
        id: "shoal-2b",
        name: "Sunken Shoal",
        rx: 36,
        ry: 24,
        angle: 0.25,
        mode: "linear",
        ax: 755,
        ay: 610,
        bx: 755,
        by: 420,
        speed: 1.18,
        phase: 2.3,
      },
    ],
  },
  {
    id: 2,
    name: "Level 2: Multi-Node Dome Network",
    subtitle: "Advanced Stage — 2.0s Crumbling Tiles & Active Drying Lime Plaster",
    guided: false,
    plasterRate: 0.95, // % per second (~105s base window)
    plasterReliefOnLock: 7,
    activePlasterEnabled: true,
    activePlasterInterval: 4.3,
    activePlasterCount: 2,
    gridRows: [
      "..####UUUUU#UUUUU####..",
      ".##S##UUUUU#UUUUU##S##.",
      ".#UU#.............#UU#.",
      ".UUU...............UUU.",
      ".###...............###.",
      ".##U...............U##.",
      ".##U...............U##.",
      ".###...............###.",
      ".UUU...............UUU.",
      ".#UU#.............#UU#.",
      ".##S##UUUUU#UUUUU##S##.",
      "..####UUUUU#UUUUU####..",
    ],
    playerStart: { col: 1.5, row: 5.5 },
    sextants: [
      {
        id: "I",
        label: "Sextant I",
        col: 3,
        row: 1,
        beacon: { col: 15.2, row: 4.2, label: "Harbor Alpha" },
        initialAngle: 0.92,
        toleranceRad: 0.062,
        lockDuration: 0.65,
      },
      {
        id: "II",
        label: "Sextant II",
        col: 3,
        row: 10,
        beacon: { col: 15.2, row: 6.8, label: "Harbor Beta" },
        initialAngle: -0.92,
        toleranceRad: 0.062,
        lockDuration: 0.65,
      },
      {
        id: "III",
        label: "Sextant III",
        col: 19,
        row: 1,
        beacon: { col: 7.4, row: 7.2, label: "Harbor Gamma" },
        initialAngle: 1.98,
        toleranceRad: 0.062,
        lockDuration: 0.65,
      },
      {
        id: "IV",
        label: "Sextant IV",
        col: 19,
        row: 10,
        beacon: { col: 7.4, row: 3.8, label: "Harbor Delta" },
        initialAngle: -1.98,
        toleranceRad: 0.062,
        lockDuration: 0.65,
      },
    ],
    shoals: [
      {
        id: "l2-shoal-1",
        name: "Central Reef",
        rx: 38,
        ry: 24,
        angle: 0.2,
        mode: "orbit",
        cx: 600,
        cy: 382,
        ox: 115,
        oy: 78,
        speed: 1.05,
        phase: 0.0,
      },
      {
        id: "l2-shoal-2",
        name: "West Shoal",
        rx: 34,
        ry: 22,
        angle: -0.25,
        mode: "linear",
        ax: 485,
        ay: 248,
        bx: 485,
        by: 515,
        speed: 1.25,
        phase: 0.7,
      },
      {
        id: "l2-shoal-3",
        name: "East Shoal",
        rx: 34,
        ry: 22,
        angle: 0.25,
        mode: "linear",
        ax: 715,
        ay: 515,
        bx: 715,
        by: 248,
        speed: 1.32,
        phase: 2.1,
      },
      {
        id: "l2-shoal-4",
        name: "North Drift",
        rx: 32,
        ry: 20,
        angle: 0.0,
        mode: "linear",
        ax: 440,
        ay: 268,
        bx: 760,
        by: 268,
        speed: 0.95,
        phase: 1.3,
      },
      {
        id: "l2-shoal-5",
        name: "South Drift",
        rx: 32,
        ry: 20,
        angle: 0.0,
        mode: "linear",
        ax: 760,
        ay: 492,
        bx: 440,
        by: 492,
        speed: 1.1,
        phase: 2.8,
      },
    ],
  },
];

  NS.TILE_SIZE = TILE_SIZE;
  NS.GRID_COLS = GRID_COLS;
  NS.GRID_ROWS = GRID_ROWS;
  NS.GRID_ORIGIN_X = GRID_ORIGIN_X;
  NS.GRID_ORIGIN_Y = GRID_ORIGIN_Y;
  NS.tileCenter = tileCenter;
  NS.LEVELS = LEVELS;
})();
