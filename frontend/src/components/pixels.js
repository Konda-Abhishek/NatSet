// Pixel art: each letter is one square, each "." is empty.
export const PIXEL_COLORS = {
  y: "#d6bcff",
  o: "#ad7dff",
  e: "#8447f0",
  r: "#6526cf",
  w: "#48189c",
  p: "#fafaf4",
  d: "#4a4a54",
  k: "#101013",
  g: "#6fcf8b",
  c: "currentColor",
};

// Scattered but always the same, so a picture never changes between visits.
export const scatter = (x, y) => {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return n - Math.floor(n);
};

// A colour on the purple gradient, from 0 (lightest) to 1 (darkest). It passes
// through violet, since mixing the two ends directly looks grey.
export const gradientColor = (position) => {
  const [from, to] = position < 0.5 ? ["lilac", "violet"] : ["violet", "plum"];
  const share = Math.round((position < 0.5 ? position : position - 0.5) * 200);
  return `color-mix(in oklab, var(--color-${to}) ${share}%, var(--color-${from}))`;
};

export const LOGO = ["yy...yy", "ooo..oo", "eeee.ee", "ee.eeee", "rr..rrr", "ww...ww"];

export const ARROW = ["c..", ".c.", "..c", ".c.", "c.."];

export const LAPTOP = [
  "..dddddddddd..",
  "..dkkkkkkkkd..",
  "..dkyyykkkkd..",
  "..dkkkooookd..",
  "..dkeekkkkkd..",
  "..dkkkkkkkkd..",
  "..dddddddddd..",
  ".pppppppppppp.",
  "pppppddddppppp",
];

export const FOLDER = [
  "eeeee.......",
  "eeeeeeeeeeee",
  "eppppppppppe",
  "oooooooooooo",
  "oooooooooooo",
  "yooooooooooy",
  "yyyyyyyyyyyy",
  "yyyyyyyyyyyy",
];

// The word NATSET, five squares tall.
export const WORDMARK = [
  "c...c..ccc..ccccc.ccccc.ccccc.ccccc",
  "cc..c.c...c...c...c.....c.......c..",
  "c.c.c.ccccc...c...ccccc.cccc....c..",
  "c..cc.c...c...c.......c.c.......c..",
  "c...c.c...c...c...ccccc.ccccc...c..",
];
