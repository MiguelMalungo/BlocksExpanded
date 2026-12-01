export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isTouch = () => matchMedia('(hover: none), (pointer: coarse)').matches;
export const isTall = () => matchMedia('(max-aspect-ratio: 11/10)').matches;

// Shared easing vocabulary: fall and bite. Use these names everywhere.
export const ease = {
  fall: 'power2.in', // gravity: anything coming down
  lift: 'power3.out', // anything going up
  over: 'sine.inOut', // the block going over the top from one leaf to the other
  ui: 'power3.out', // small UI
} as const;
