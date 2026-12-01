// Everything the site says that is not a poem. Poems are in poems.ts.
// Assumptions: English only; the only link out is the author's repository; no contact address
// is published because none was given. What only the author knows (when and by whom the book
// was published, where it can be had, a line about the author) is in `edition` and `about`
// below, empty: the colophon prints each one as soon as it is filled in, and nothing until then.
import cuts from './cuts.json';
import { forms, swarmCut } from '../gl/forms';

export const site = {
  name: 'BLOCKS REDUX', // this edition; the book itself is BLOCKS
  book: 'BLOCKS',
  author: 'Miguel Ferraz Guedes',
  url: 'https://miguelmalungo.github.io/BlocksExpanded/',
  description:
    'BLOCKS REDUX: the 67 poems of BLOCKS by Miguel Ferraz Guedes, each cut down to one sentence and printed in the browser from its own engraved block.',
  statement:
    'Sixty-seven poems by Miguel Ferraz Guedes, each cut down to a single sentence and printed from its own block.',
  repo: 'https://github.com/MiguelMalungo/BlocksExpanded',
  count: 67,
  // The printed book. Fill in what is true; an empty field prints nothing.
  edition: {
    year: '', // e.g. '2021'
    publisher: '', // e.g. the press, or 'the author'
    url: '', // where the book can be read or bought
  },
  about: '', // one or two sentences about the author, for the colophon
  authorUrl: '', // the author's own site or profile
};

/** What each picture shows, for readers who cannot see it. */
export const cutAlt: Record<string, string> = {
  ...Object.fromEntries(Object.entries(forms).map(([slug, f]) => [swarmCut(slug), f.alt])),
  'boy-dark': 'A dark-haired boy with his face lifted and eyes closed, white tears on his cheeks, bare branches behind him and a white sun above.',
  'cats-leap': 'A black cat on the edge of a cliff stretches a paw toward a white cat leaping through the air.',
  'elder-frost': 'An old man with a white beard, face lifted and eyes closed, bare branches and a white sun behind him.',
  'elder-halo': 'An old woman with a halo of white hair, smiling with her eyes closed, branches spreading behind her.',
  'elder-sun': 'An old man with a long thin beard, eyes closed, a white sun behind his bare head.',
  'woman-reach': 'A small figure on a mound of earth reaches up with one arm toward a huge white sun.',
};

/** One short line for the page: what the picture is, and whether it is drawn or a coded swarm. */
const drawn: Record<string, string> = {
  'boy-dark': 'A dark-haired boy with his face lifted to a white sun, bare branches behind him.',
  'cats-leap': 'A black cat on a cliff edge reaches for a white cat leaping through the air.',
  'elder-frost': 'An old man with a white beard, face lifted, branches and a white sun behind him.',
  'elder-halo': 'An old woman smiling with her eyes closed, her white hair a halo.',
  'elder-sun': 'An old man with a long thin beard, eyes closed, a white sun behind his head.',
  'woman-reach': 'A small figure on a mound of earth reaches up toward a huge white sun.',
};
export function cutNote(name: string): { kind: 'Drawn' | 'Swarm'; text: string } {
  if (!name.startsWith('swarm-')) return { kind: 'Drawn', text: drawn[name] };
  const text = forms[name.slice(6)].alt.replace(/^A swarm of ink particles: /, '');
  return { kind: 'Swarm', text: text[0].toUpperCase() + text.slice(1) };
}

export type Cut = { swarm?: boolean; paper: number[]; box: number[]; focus: number[]; ink: number; white: number; touches: { top: boolean; bottom: boolean; left: boolean; right: boolean } };
export const cutMeta = cuts as Record<string, Cut>;

/** Where a picture is held when a leaf crops it: against the edges its ink runs off. */
export function cutPosition(name: string): string {
  if (cutMeta[name].swarm) return '50% 50%';
  const t = cutMeta[name].touches;
  const x = t.left && !t.right ? '0%' : t.right && !t.left ? '100%' : '50%';
  const y = t.top && !t.bottom ? '0%' : t.bottom && !t.top ? '100%' : t.top && t.bottom ? '50%' : '42%';
  return `${x} ${y}`;
}
/** The labels in the leaf's top corners must not lie on a picture's sun or halo. A drawn picture
 *  whose ink does not leave by the top edge may be let down until its ink clears them: this says
 *  where its ink starts and ends down the picture (y0, y1), where the picture is anchored (py),
 *  and whether its foot runs off the leaf anyway (deep), so that letting it down crops nothing new. */
export function cutSafe(name: string): { y0: number; y1: number; py: number; deep: boolean } | null {
  const m = cutMeta[name];
  if (m.swarm || m.touches.top) return null;
  const py = parseFloat(cutPosition(name).split(' ')[1]) / 100;
  return { y0: m.box[1], y1: m.box[3], py, deep: m.touches.bottom || m.box[3] >= 0.955 };
}
/** A picture whose ink leaves by opposite edges must fill its leaf; the others may float. */
export const cutFree = (name: string) => {
  const t = cutMeta[name].touches;
  return !(t.left && t.right) && !(t.top && t.bottom);
};
