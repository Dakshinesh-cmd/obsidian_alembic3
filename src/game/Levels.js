/**
 * Levels.js - Definitions for two fully playable levels in G1332 Obsidian Alembic.
 * Logical canvas size: 960 x 600.
 */
(function (global) {
  "use strict";

  const LEVELS = [
    {
      id: 1,
      name: "Level 1: Basalt Antechamber",
      subtitle: "Collect 3 Essence Crystals, ignite the Obsidian Alembic, and enter the Portal.",
      spawn: { x: 100, y: 300 },
      portal: { x: 860, y: 300 },
      walls: [
        // Outer boundary
        { x: 0, y: 0, w: 960, h: 24 },
        { x: 0, y: 576, w: 960, h: 24 },
        { x: 0, y: 0, w: 24, h: 600 },
        { x: 936, y: 0, w: 24, h: 600 },
        // Inner obsidian pillars
        { x: 250, y: 120, w: 40, h: 140 },
        { x: 250, y: 340, w: 40, h: 140 },
        { x: 650, y: 120, w: 40, h: 140 },
        { x: 650, y: 340, w: 40, h: 140 },
      ],
      crystals: [
        { x: 160, y: 100, color: "#38e8ff" },
        { x: 480, y: 95, color: "#38e8ff" },
        { x: 480, y: 505, color: "#38e8ff" },
      ],
      alembics: [{ x: 480, y: 300, required: 3 }],
      enemies: [
        {
          waypoints: [
            { x: 360, y: 160 },
            { x: 580, y: 160 },
            { x: 580, y: 440 },
            { x: 360, y: 440 },
          ],
          speed: 110,
          color: "#ff5c7a",
        },
        {
          waypoints: [
            { x: 760, y: 130 },
            { x: 760, y: 470 },
          ],
          speed: 120,
          color: "#ff9d3b",
        },
      ],
      fissures: [
        { x: 350, y: 300, radius: 26, period: 3.2, phase: 0 },
        { x: 600, y: 300, radius: 26, period: 3.2, phase: 1.6 },
      ],
      polarityBlocks: [
        { x: 180, y: 210, polarity: "+", angle: 0 },
        { x: 180, y: 390, polarity: "-", angle: 0 },
      ],
    },
    {
      id: 2,
      name: "Level 2: Crucible Sanctum",
      subtitle: "Gather 4 Essence Crystals to ignite both Obsidian Alembics and escape.",
      spawn: { x: 90, y: 510 },
      portal: { x: 870, y: 95 },
      walls: [
        // Outer boundary
        { x: 0, y: 0, w: 960, h: 24 },
        { x: 0, y: 576, w: 960, h: 24 },
        { x: 0, y: 0, w: 24, h: 600 },
        { x: 936, y: 0, w: 24, h: 600 },
        // Sanctum maze walls
        { x: 200, y: 24, w: 32, h: 360 },
        { x: 200, y: 460, w: 32, h: 116 },
        { x: 460, y: 150, w: 32, h: 300 },
        { x: 720, y: 24, w: 32, h: 150 },
        { x: 720, y: 260, w: 32, h: 316 },
      ],
      crystals: [
        { x: 110, y: 100, color: "#38e8ff" },
        { x: 340, y: 500, color: "#38e8ff" },
        { x: 590, y: 100, color: "#c8b6ff" },
        { x: 840, y: 500, color: "#c8b6ff" },
      ],
      alembics: [
        { x: 340, y: 200, required: 2 },
        { x: 600, y: 420, required: 2 },
      ],
      enemies: [
        {
          waypoints: [
            { x: 110, y: 180 },
            { x: 110, y: 410 },
          ],
          speed: 125,
          color: "#ff5c7a",
        },
        {
          waypoints: [
            { x: 300, y: 90 },
            { x: 400, y: 90 },
            { x: 400, y: 390 },
            { x: 300, y: 390 },
          ],
          speed: 130,
          color: "#ff5c7a",
        },
        {
          waypoints: [
            { x: 550, y: 170 },
            { x: 660, y: 170 },
            { x: 660, y: 510 },
            { x: 550, y: 510 },
          ],
          speed: 135,
          color: "#ff9d3b",
        },
      ],
      fissures: [
        { x: 340, y: 320, radius: 28, period: 2.8, phase: 0.4 },
        { x: 600, y: 260, radius: 28, period: 2.8, phase: 1.8 },
        { x: 830, y: 290, radius: 30, period: 2.6, phase: 0.9 },
      ],
      polarityBlocks: [
        { x: 130, y: 260, polarity: "+", angle: 0 },
        { x: 340, y: 120, polarity: "-", angle: 0 },
      ],
    },
  ];

  global.ObsidianGame = global.ObsidianGame || {};
  global.ObsidianGame.LEVELS = LEVELS;
})(window);
