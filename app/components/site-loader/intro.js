/** Milliseconds. The seal and the name need this long to arrive. */
export const INTRO_SHORTEST = 1300;
/** Later than this after the click, a slow picture no longer keeps the visitor. */
export const INTRO_LONGEST = 2000;
/** How long the screen takes to open. */
export const INTRO_LEAVE = 800;

/** True while the opening animation covers the page: entrance effects wait for it. */
export const introStanding = () => document.documentElement.dataset.intro === '';
