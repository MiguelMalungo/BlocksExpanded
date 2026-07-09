# BLOCKS · Extended

An interactive edition of the poetry book **BLOCKS** by Miguel Ferraz Guedes.
Each of the 67 poems is sampled into thousands of grains of ink that settle into
a single word. Hover any letter and the ink zooms into that glyph; click an
underlined word and the swarm reforms around it while a written expansion of the
idea — marginalia in the book's own voice — opens beneath the poem.

## Reading it

- Open the **index** (bottom right) to choose any of the 67 blocks by title,
  or step through them with the ← → arrows (keyboard arrows work too).
- **Hover a letter** — the ink reforms into that letter, huge, like a type specimen.
- **Click an underlined word** — the glyph becomes that word and its expansion opens.
- Move your cursor across the glyph to carve a hollow; lift your hand and it heals.

## Editing the poems

All 67 poems and their word-expansions live in [`poems.js`](poems.js). Each entry is:

```js
{ title: "sail",                       // the word the ink forms by default
  lines: ["AND SAIL AN OCEAN OF YOUTH", ...],   // the poem, as printed
  words: { sail: "expansion text…", ocean: "…" } }  // click-to-expand words
```

Any word listed in `words` becomes clickable in the poem. Edit the file and reload.

## Tech

A single self-contained `index.html` (canvas ink-particle engine) plus `poems.js`.
No build step, no dependencies beyond Google Fonts.

## Credits

Poems © Miguel Ferraz Guedes, from the book *BLOCKS*.
Interactive edition and word-expansions built with Claude.
