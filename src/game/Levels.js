/**
 * Levels.js - Definitions for two fully playable levels in G1332 Obsidian Alembic.
 * Logical canvas size: 960 x 600.
 */
(function (global) {
  "use strict";

  const LEVELS = [
    {
      id: 1,
      name: "Level 1: Calm Quarry",
      subtitle: "Collect 3 Essence Crystals, bridge the fissure with Polarity Blocks, and ignite the Alembic.",
      spawn: { x: 100, y: 300 },
      portal: { x: 860, y: 300 },
      walls: [
        // Outer boundary
        { x: 0, y: 0, w: 960, h: 24 },
        { x: 0, y: 576, w: 960, h: 24 },
        { x: 0, y: 0, w: 24, h: 600 },
        { x: 936, y: 0, w: 24, h: 600 },
        // Beginner-friendly obsidian pillars
        { x: 260, y: 120, w: 36, h: 120 },
        { x: 260, y: 360, w: 36, h: 120 },
        { x: 660, y: 120, w: 36, h: 120 },
        { x: 660, y: 360, w: 36, h: 120 },
      ],
      crystals: [
        { x: 170, y: 120, color: "#38e8ff" },
        { x: 480, y: 110, color: "#38e8ff" },
        { x: 480, y: 490, color: "#38e8ff" },
      ],
      alembics: [{ x: 480, y: 300, required: 3 }],
      enemies: [
        {
          waypoints: [
            { x: 750, y: 140 },
            { x: 750, y: 460 },
          ],
          speed: 85,
          color: "#ff9d3b",
        },
      ],
      fissures: [
        { x: 355, y: 300, radius: 26, period: 3.6, phase: 0 },
      ],
      polarityBlocks: [
        { x: 190, y: 240, polarity: "+", angle: 0 },
        { x: 190, y: 360, polarity: "-", angle: 0 },
      ],
    },
    {
      id: 2,
      name: "Level 2: Shattered Crucible",
      subtitle: "Navigate split volcanic lanes, bridge dangerous fissures, and stabilize both Alembic chambers.",
      spawn: { x: 90, y: 300 },
      portal: { x: 870, y: 300 },
      walls: [
        // Outer boundary
        { x: 0, y: 0, w: 960, h: 24 },
        { x: 0, y: 576, w: 960, h: 24 },
        { x: 0, y: 0, w: 24, h: 600 },
        { x: 936, y: 0, w: 24, h: 600 },
        // Split-lane obsidian dividers & elevated platforms
        { x: 200, y: 270, w: 180, h: 60 },
        { x: 440, y: 120, w: 32, h: 140 },
        { x: 440, y: 340, w: 32, h: 140 },
        { x: 580, y: 270, w: 180, h: 60 },
      ],
      crystals: [
        { x: 130, y: 100, color: "#38e8ff" },
        { x: 130, y: 500, color: "#c8b6ff" },
        { x: 520, y: 95, color: "#38e8ff" },
        { x: 830, y: 500, color: "#c8b6ff" },
      ],
      alembics: [
        { x: 340, y: 165, required: 2, label: "Target A" },
        { x: 620, y: 435, required: 2, label: "Target B" },
      ],
      enemies: [
        {
          waypoints: [
            { x: 240, y: 95 },
            { x: 400, y: 95 },
          ],
          speed: 130,
          color: "#ff5c7a",
        },
        {
          waypoints: [
            { x: 520, y: 170 },
            { x: 520, y: 430 },
          ],
          speed: 135,
          color: "#ff9d3b",
        },
        {
          waypoints: [
            { x: 790, y: 120 },
            { x: 790, y: 480 },
          ],
          speed: 145,
          color: "#ff5c7a",
        },
      ],
      fissures: [
        { x: 280, y: 435, radius: 28, period: 2.6, phase: 0.2 },
        { x: 620, y: 165, radius: 28, period: 2.6, phase: 1.4 },
        { x: 790, y: 300, radius: 30, period: 2.4, phase: 0.8 },
      ],
      polarityBlocks: [
        { x: 140, y: 210, polarity: "+", angle: 0 },
        { x: 140, y: 390, polarity: "-", angle: 0 },
        { x: 520, y: 210, polarity: "+", angle: 0 },
        { x: 700, y: 210, polarity: "-", angle: 0 },
      ],
    },
  ];

  global.ObsidianGame = global.ObsidianGame || {};
  global.ObsidianGame.LEVELS = LEVELS;
})(window);
