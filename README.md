# BLOCKS

Sixty-seven poems from the book **BLOCKS** by Miguel Ferraz Guedes, each one
distilled to a single sentence and set in grains of ink.

Every sentence comes with a picture, and the picture is never simply shown. It is
read into up to 400,000 grains — black for the ink, cream for the highlights —
and the grains are first set as a **cut**: ruled into lines, spread into rings,
divided into blocks, hung on strings, carried off by wind, gathered into a ring
around nothing. A few seconds later the cut gives way to the whole picture, and
when you move on each grain travels to its place in the next one.

## Reading it

- It opens with the grains spelling the name of the book, then turns on its own,
  one sentence every twelve seconds. The pause button stops it.
- Arrows on the keyboard, the mouse wheel, a swipe, or the two arrow buttons move
  between sentences. Home and End jump to the first and the last.
- **Hold the picture** to see it whole before it resolves by itself. The eye
  button shows every picture whole from the start.
- The title of the poem sits enormous behind the ink; all 67 titles run down the
  right edge of a wide screen, and **Index** opens them as a wall of words.
- Move the pointer over a picture: the grains part around it and the picture
  turns slightly, as a low relief.
- Each sentence has its own address (`#/7` is the seventh), so it can be shared.

## Editing

Everything a reader sees comes from [`poems.js`](poems.js). Each entry is:

```js
{ title: "sail",                      // the poem's one-word title
  face: "woman-sun",                  // which picture the ink forms
  cut: "strata",                      // how the ink is set before it resolves
  sentence: "Sail beyond truth and you will find love.",
  lines: [...], words: {...} }        // the original poem and notes, kept but not shown
```

- To change a sentence, edit `sentence`.
- To pair a poem with another picture, set `face` to the name of a file in
  [`faces/`](faces) (without `.webp`).
- To change how a picture is cut, set `cut` to one of:
  `plain` (no cut), `strata` (horizontal lines that rise over the figure),
  `rain` (vertical lines with falling threads), `rings` (rings spreading from the
  sun), `blocks` (shifted blocks, each ruled differently), `strings` (ribbons
  slipped up and down on strings that leave the page), `wind` (one side carried
  off), `fall` (the lower part let go), `void` (the face gathered into a ring
  around nothing), `echo` (the figure three times over), `stars` (most of the
  ink let out into the sky).
- To add a picture, drop a square `.webp` into `faces/`: black ink on the
  vermilion background, with white for anything that should come out cream.
  The paper colour is read from the rim of the picture.
- After changing `poems.js` or `ink.js`, raise the number after `?v=` on the
  two script lines near the end of `index.html`, so browsers fetch the new file.

## How it is made

- `index.html` — the page: layout, type, navigation, index.
- `ink.js` — the grain engine (WebGL2, no libraries). It reads a picture into
  grains, gives them a shallow relief, sets them in a cut, and moves them between
  pictures. It can also set a word in grains, which is how the opening is made.
- `faces/` — the pictures: portraits and two scenes. Ink that touches the edge
  of a picture is drawn on to the edge of the page, so strings and branches never
  look cut off. On wide screens a picture whose ink leans on its left edge (the
  cliff in `cats-leap`) is turned round, so its mass meets the edge of the page.
- No build step. Fonts come from Google Fonts.

Browsers without WebGL2 show the pictures plainly instead, and readers who ask
for reduced motion get the whole pictures with no cuts and no flight.

## Credits

Poems © Miguel Ferraz Guedes, from the book *BLOCKS*.
The pictures were drawn with an AI image generator from the author's visual
references; the site and the one-sentence versions were made with Claude.
