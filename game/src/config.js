// config.js — every fixed number and name Rooftop Derby plays by.
// The canvas is 1280x800; the pitch sits inside it with a HUD bar above and
// crowd stands on all four sides.

export const VIEW = { width: 1280, height: 800 };

// The pitch rectangle in canvas pixels. Play happens inside these lines.
export const PITCH = { left: 110, top: 118, right: 1170, bottom: 742 };
export const PITCH_W = PITCH.right - PITCH.left;
export const PITCH_H = PITCH.bottom - PITCH.top;
export const CENTER = { x: (PITCH.left + PITCH.right) / 2, y: (PITCH.top + PITCH.bottom) / 2 };

// Goals sit on the left and right lines; the mouth is GOAL_H tall, centred.
export const GOAL_H = 168;
export const GOAL_DEPTH = 26;

// A match is two minutes of real time: long enough for a few attacks,
// short enough that the final whistle always comes.
export const MATCH_SECONDS = 120;
export const GOAL_CELEBRATION_SECONDS = 3.2;
export const KICKOFF_SECONDS = 1.1;

export const PLAYER_RADIUS = 13;
export const BALL_RADIUS = 8;

export const PLAYER_ACCEL = 1500;
export const PLAYER_WALK_SPEED = 196;
export const PLAYER_SPRINT_SPEED = 292;
export const PLAYER_DRIBBLE_SPEED = 238;
export const AI_SPEED = 204;
export const AI_SPRINT_SPEED = 272;

export const BALL_FRICTION = 0.42; // fraction of speed kept per second is exp-based in ball.js
export const PASS_SPEED = 560;
export const SHOT_SPEED = 950;
export const CLEAR_SPEED = 640;

export const STAMINA_MAX = 100;
export const STAMINA_SPRINT_DRAIN = 26; // per second while sprinting
export const STAMINA_REGEN = 11; // per second while not sprinting
export const STAMINA_TIRED_BELOW = 30; // under this, sprint speed fades

export const TACKLE_RANGE = 26;
export const TACKLE_COOLDOWN = 0.9;
export const POSSESSION_RANGE = 20;

export const TEAMS = [
  {
    name: 'HARBOR',
    fullName: 'Harbor Reds',
    kit: '#d93636',
    kitDark: '#a11f1f',
    shorts: '#ffffff',
    skin: '#f2c79b',
    attacksRight: true,
  },
  {
    name: 'METRO',
    fullName: 'Metro Blues',
    kit: '#2456d6',
    kitDark: '#173a94',
    shorts: '#101828',
    skin: '#c68863',
    attacksRight: false,
  },
];

// Formation spots as fractions of the pitch (x from the team's own goal,
// y across the width). Five a side: keeper, two defenders, a midfielder, a striker.
export const FORMATION = [
  { role: 'GK', x: 0.045, y: 0.50 },
  { role: 'DF', x: 0.26, y: 0.28 },
  { role: 'DF', x: 0.26, y: 0.72 },
  { role: 'MF', x: 0.50, y: 0.50 },
  { role: 'FW', x: 0.72, y: 0.50 },
];
