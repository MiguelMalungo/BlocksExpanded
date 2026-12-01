# BLOCKS REDUX

The 67 poems of the book **BLOCKS** by Miguel Ferraz Guedes, each cut down to one sentence and
printed in the browser from its own engraved block.

Every page is a spread: the words on one leaf, the picture on the other, and between them a
block standing in the gutter. The block is a dark wooden core with a copper plate on each face.
One plate carries the words in reverse and the other the picture in reverse, because a block
prints its mirror image. Going from one poem to the next, the block falls on the words leaf,
then on the picture leaf, and what it leaves behind is the new page.

No picture is used twice. Six are drawn (four portraits and two scenes). The other sixty-one
are swarms of ink particles, coded: forms in three dimensions that stand above the page, and
that the block presses flat into a print.

## Reading it

- **Contents** is the first page: 67 titles as a wall of bricks. The block lies beside it with
  its plate up, and the plate carries the whole page in reverse. Point at a title and the
  block stands up to show that poem's picture; click the title to open the poem.
- **Previous** and **Next**, or the left and right arrow keys, turn the pages.
- **Turn the block** (or a click on the picture) lays the block down on the words, so its
  picture plate lies beside its own print; again, and it lies on the picture with the words
  plate up; once more, and it stands.
- The block can also be taken by its foot: press on the gutter and pull it over onto either
  page, with a mouse or a finger. Let go early and it stands up again.
- Move the pointer and you look around the block: its faces and the light on the copper shift
  as on a real object.
- Each poem has its own address (`/block/prism/`). Addresses from the earlier editions
  (`#/7`) still land on their poem.
- Without WebGL, or for readers who ask for reduced motion, the spread is the same with a
  printed black spine in the gutter and every picture as a still print.

## Run it

```bash
npm install
npm run dev        # http://localhost:4321/BlocksExpanded/
npm run build      # static site in dist.nosync/
```

The output folder is called `dist.nosync` because the project sits in an iCloud-synced
folder: iCloud leaves names ending in `.nosync` alone, and would otherwise make conflict
copies of files that a build rewrites.

For the same reason the installed packages should not live in the synced folder either: when
the disk fills up, iCloud moves them out of local storage and a build then waits on a download
for every file it reads. `npm run deps` installs them into `.deps.nosync/` and leaves
`node_modules` as a link to that folder. Use it in place of `npm install` on a Mac that keeps
this folder in iCloud Drive.

The site is built for `https://miguelmalungo.github.io/BlocksExpanded/`. To build it for the
root of another host: `BASE_PATH=/ npm run build`.

## Change it

| To change | Edit | Then run |
|---|---|---|
| A sentence, or how it is broken into lines | `src/data/poems.ts` (`sentence`, `set`) | `npm run type` |
| Which picture a poem has | `src/data/poems.ts` (`cut`) | `npm run og` |
| A drawn picture | `assets-src/faces/<name>.webp` | `npm run cuts`, then `npm run swarms` and `npm run og` |
| The boy's hair | `tools/retouch-boy.py` (it reads `assets-src/retouch/boy-fair.webp`) | `python3 tools/retouch-boy.py`, then as for a drawn picture |
| A swarm | `src/gl/forms.ts` | `npm run swarms`, then `npm run og` |
| The block | `blender/build_block.py` | the Blender commands below, then `npm run plate` |
| Any other words on the site | `src/data/site.ts`, `src/pages/colophon.astro` | |

In `set`, lines are split by `|` and a leading `*` marks a line that carries the weight of the
sentence: it is set narrow and tall, and the lines between are set wide and small. Every line
is fitted to the same measure from the font's own metrics, ink to ink, and a full stop or
comma at the end of a line hangs outside the measure. The page sets real text, and the same
outlines are cut into the block's copper plate.

What only the author knows is waiting in `src/data/site.ts`: the year and publisher of the
book, where it can be had, a line about the author. Each one is printed on the colophon as
soon as it is filled in.

A drawn picture is black ink and white on the vermilion ground. `npm run cuts` separates the
ink from the ground and stores it as one grey channel, which the page lays over its own colour.

## How it is made

- **Astro** builds 70 static pages (contents, 67 poems, colophon, 404).
- **Three.js** draws the block and the swarms on one transparent canvas over the page. The
  page plane maps onto the screen pixel for pixel, so the block is placed from the page's own
  rectangles and its shadow falls on real text. It loads after the page has painted.
- **Blender** models the block from nothing in `blender/build_block.py` (wooden core with
  baked grain, two copper plates, twelve brass screws, a label on the spine) and exports
  `public/models/block.glb`. `blender/render_block.py` re-imports that export, checks it and
  renders two stills with Cycles: the block taken apart (the colophon's picture) and the block
  lying with its title plate up (the share card). `blender/finish_renders.py` trims them.

  ```bash
  B=/Applications/Blender.app/Contents/MacOS/Blender
  $B -b --factory-startup -P blender/build_block.py
  $B -b --factory-startup -P blender/render_block.py -- parts
  $B -b --factory-startup -P blender/render_block.py -- cover
  python3 blender/finish_renders.py
  ```

  The first script also saves the scene as `blender/block.blend`, for working on by hand. That
  file stays on your machine: git ignores it, because Blender records local paths in it.
- **The still cover.** On the contents page and the 404 the block lies on the picture leaf. For
  the moment before it has loaded, and for readers without WebGL, a still holds its place:
  a photograph of the live block (`npm run plate`, which opens the built site in Chrome) with
  the title set on it in real type, mirrored. After a change to the block's look: build, serve
  the build (`npm run preview`), `npm run plate -- http://localhost:4321/BlocksExpanded/`,
  build again.
- **GSAP** runs everything on one clock. `src/motion/press.ts` is the one driver: a single
  angle says where the block is, and the block, the swarms and the page change all follow it.
- **Type:** Science Gothic (words, labels) and Zodiak (text), both self-hosted.
- `DESIGN.md` has the concept, the system and the decisions.

## Credits

Poems © Miguel Ferraz Guedes, from the book *BLOCKS*.
The six drawn pictures were made with an AI image generator from the author's visual
references and chosen by the author; the boy's hair was darkened afterwards, in code. The site,
the swarms and the one-sentence versions were made with Claude.
Science Gothic is licensed under the SIL Open Font License; Zodiak under the Fontshare Free
Font License.
