# BLOCKS

Sixty-seven poems from the book **BLOCKS** by Miguel Ferraz Guedes, each one
distilled to a single sentence and set in grains of ink.

Every sentence comes with a portrait. The portrait is not a picture on the page:
it is read into up to 400,000 grains — black for the ink, cream for the
highlights — and when you move to the next sentence each grain travels to its
place in the next face.

## Reading it

- It turns on its own, one sentence every eleven seconds. The pause button stops it.
- Arrows on the keyboard, the mouse wheel, a swipe, or the two arrow buttons move
  between sentences. Home and End jump to the first and the last.
- **Index** lists all 67 titles and sentences.
- Move the pointer over a face: the grains part around it and the portrait turns
  slightly, as a low relief.
- Each sentence has its own address (`#/7` is the seventh), so it can be shared.

## Editing

Everything a reader sees comes from [`poems.js`](poems.js). Each entry is:

```js
{ title: "sail",                      // the poem's one-word title
  face: "sailor",                     // which portrait the ink forms
  sentence: "Sail beyond truth and you will find love.",
  lines: [...], words: {...} }        // the original poem and notes, kept but not shown
```

- To change a sentence, edit `sentence`.
- To pair a poem with another portrait, set `face` to the name of a file in
  [`faces/`](faces) (without `.webp`).
- To add a picture, drop a square `.webp` into `faces/`: black ink on the
  vermilion background, with white for anything that should come out cream.
  The paper colour is read from the rim of the picture.
- After changing `poems.js` or `ink.js`, raise the number after `?v=` on the
  two script lines near the end of `index.html`, so browsers fetch the new file.

## How it is made

- `index.html` — the page: layout, type, navigation, index.
- `ink.js` — the grain engine (WebGL2, no libraries). It reads a portrait into
  grains, gives them a shallow relief, and moves them between portraits.
- `faces/` — the pictures: portraits and two scenes. Ink that touches the edge
  of a picture is drawn on to the edge of the page, so strings and branches never
  look cut off. On wide screens a picture whose ink leans on its left edge (the
  cliff in `cats-leap`) is turned round, so its mass meets the edge of the page.
- No build step. Fonts come from Google Fonts.

Browsers without WebGL2 show the portraits as plain pictures instead.

## Credits

Poems © Miguel Ferraz Guedes, from the book *BLOCKS*.
The portraits were drawn with an AI image generator from the author's visual
references; the site and the one-sentence versions were made with Claude.
