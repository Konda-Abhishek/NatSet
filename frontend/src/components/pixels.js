// Pixel art: each letter is one square, each "." is empty.
export const PIXEL_COLORS = {
  y: "#d6bcff",
  o: "#ad7dff",
  e: "#6d2fe0",
  r: "#5320b3",
  w: "#351173",
  c: "currentColor",
};

// A colour on the purple gradient, from 0 (lightest) to 1 (darkest). It passes
// through violet, since mixing the two ends directly looks grey.
export const gradientColor = (position) => {
  const [from, to] = position < 0.5 ? ["lilac", "violet"] : ["violet", "plum"];
  const share = Math.round((position < 0.5 ? position : position - 0.5) * 200);
  return `color-mix(in oklab, var(--color-${to}) ${share}%, var(--color-${from}))`;
};

export const LOGO = ["ee...ee", "eee..ee", "rrrr.rr", "rr.rrrr", "ww..www", "ww...ww"];

// The word NATSET, five squares tall.
export const WORDMARK = [
  "c...c..ccc..ccccc.ccccc.ccccc.ccccc",
  "cc..c.c...c...c...c.....c.......c..",
  "c.c.c.ccccc...c...ccccc.cccc....c..",
  "c..cc.c...c...c.......c.c.......c..",
  "c...c.c...c...c...ccccc.ccccc...c..",
];
