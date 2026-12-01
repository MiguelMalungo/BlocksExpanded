# BLOCKS REDUX: design

Working document for BLOCKS REDUX, the third edition of the site (the name is the author's: the
book is BLOCKS, this edition is the book reduced to one sentence a poem). Written before the build and kept true to
it. The earlier editions (ink grains, then abstract cuts) are in git history at `f5a0fa7`.

## Brief

- **Subject:** *BLOCKS*, a book of 67 poems by Miguel Ferraz Guedes. Each poem has a one-word
  title and, in this edition, one sentence that carries its idea. The author approved all 67
  sentences. Of the 20 drawn pictures first approved, the author kept six (four portraits and
  two scenes, ink on vermilion) and asked for coded swarms in place of the rest.
- **Audience:** readers of the book, people the author sends a single poem to, and designers
  who arrive for the site itself.
- **Job:** let someone read one sentence at a time, with its picture, and want the next one.
  Every poem has to be shareable by its own address.
- **Asked for:** something totally different from the two earlier editions, real 3D made with
  Blender and Three.js, and type that does not look like the faces every generated site gets.
- **Kept from before:** the vermilion ground, black ink and white accents (the author's own
  references), the 67 sentences, six of the drawn pictures.
- **Assumptions:** English only. No shop, no contact form, no newsletter. The author's name and
  the GitHub repository are the only links out. The original poems stay in the data file and
  are not shown, as before.

## Concept

Three candidates from three territories, scored 1 to 5 (portability: lower is better).

| | A. The press (name) | B. The quarry (process) | C. The stack (formal) |
|---|---|---|---|
| Idea | A block is the thing you print from. Every page is a spread, and an engraved block stands in the gutter and falls either way to print it | Each poem was cut down to a sentence, so the page starts as a full block of words and the reader chisels it away | 67 poems are 67 identical blocks in one tower as tall as the page |
| Anchor | The book's name, and pictures already drawn as stipple engravings | The method of this edition | The count |
| Layout | Two leaves and a gutter on every page | One column, a block that erodes | One tower |
| Motion verb | Fall and bite | Chip and drop | Slide and stack |
| Signature | The block falls, prints the leaf and stands back up | Words fall away on scroll | Pull a block from the tower |
| Screenshot | The plate lying beside its own print, mirror twins across the spine | A half-carved paragraph | The tower |
| O / F / Fe / P | 5 / 5 / 3 / 1 | 4 / 3 / 4 / 3 | 3 / 3 / 4 / 4 |

**Picked: A.** It is the only one that comes from the name itself and from what the pictures
already are, and it gives rules for layout, motion, type and transitions. B would need the
full poems on screen, which the author ruled out. Taken from C for the contents page: the 67
titles are set as a wall of blocks.

### Concept card

```
Idea:        BLOCKS is a book whose pages are printing blocks. Every page is a spread, and a
             two-faced engraved block stands in the gutter and falls either way to print it.
Metaphor:    The engraver's plate and the proof pulled from it; the open book.
Signature:   The block falls onto a leaf, bites, and lifts off the print. Moving to another
             poem is two impressions: the words, then the picture. Turn the block and it lies
             beside its own print, the plate and the proof as mirror twins.
Emotion:     Weight and stillness: a heavy thing standing on a red page, then a thud.
Motion verb: Fall and bite. Things drop with gravity, land hard and lift slowly.
Screenshot:  The copper plate on the left leaf, engraved with the portrait in reverse, next to
             the same portrait printed in ink on the right.
```

How the idea reaches every corner:

- **Layout:** every page is two leaves and a gutter. Wide screens put them side by side, tall
  screens stack them. Nothing sits outside a leaf except the frame labels.
- **The block:** one object for the whole site. A wooden core with a copper plate on each
  face: one plate carries the words in reverse, the other the picture in reverse. Its edge is
  the spine of the book and carries the title of the page.
- **Transitions:** the block falls on the words leaf (the new words are under it when it
  lifts), then on the picture leaf. No curtain. While the block is on the words, the old
  proof fades and the new picture shows as a blind impression (pressed, not yet inked); the
  second fall inks it.
- **Contents:** 67 titles as a wall of bricks. The cover has no picture of its own: the block
  lies on the picture leaf with its words plate up, and that plate carries the whole of the
  facing leaf in reverse: BLOCKS REDUX, the sentence under it, the wall of titles. Plate and
  proof, side by side. Point at a title and the block stands up to show that poem's print;
  leave the wall and it lies down.
- **Hover and press:** a label lifts off the page like a block picked up, and drops back when
  pressed.
- **404:** an uncut block. It lies on the picture leaf with a blank copper plate up.
- **Without WebGL or with reduced motion:** the spread stays, and the gutter is a printed black
  spine with the title set up it.

## System

### Palette

| Role | Name | Hex | Use |
|---|---|---|---|
| ground | Vermilion stock | `#E2431C` | the page: every leaf |
| ink | Carbon black | `#0A0908` | all text, the pictures, label blocks |
| paper | Proof white | `#F6F1E7` | the white of the suns and tears, focus rings, selection |
| deep | Pressed vermilion | `#B3300F` | the shadow under a lifted label, pressed states |
| line | Ink at 22% | `rgb(10 9 8 / .22)` | hairlines |
| curtain | Carbon black | `#0A0908` | the spine, the fallback gutter |

Copper `#C4633F` and dark pear wood exist only on the 3D block. Black on the ground measures
4.8:1, so there is no lighter "muted" text: hierarchy comes from size, width and weight only.
White on the ground is 4.1:1 and is used for large type only, never for small text.

### Type

| Role | Family | Source | Setting |
|---|---|---|---|
| Display, labels | **Science Gothic** (variable: weight 100 to 900, width 50 to 200) | Google Fonts, OFL, self-hosted | caps, set as blocks |
| Text | **Zodiak** (roman, italic, bold) | Fontshare, FFL, self-hosted | 17 to 19 px, leading 1.5 |

Science Gothic is a square gothic in the tradition of the capitals cut for plates and
stationery, with a width axis that runs from very narrow to very wide. That range is the
typographic idea of the site.

**Block setting.** Every sentence is set like a broadside: broken into lines by hand, each
line set to exactly the same measure. Lines that carry the weight of the sentence are set
narrow and tall; the lines between them are set wide and small. The widths and sizes are
solved from the font's own metrics at build time (`tools/build-type.mjs`) and written as two
numbers per line, so the block is real text, scales with its container and never shifts. The
same outlines are cut into the block's copper plate, in reverse.

- **Ink to ink.** The measure is taken from ink, not from the letters' boxes: a line starts
  where its first letter's ink starts and ends where its last letter's ink ends, so both edges
  of a block are flush to the pixel whatever the letters are. A full stop, comma, colon or
  semicolon at the end of a line hangs outside the measure, in the leaf's margin. Where the
  margin is too small for it (a phone, or a very tall last line), the block is set that much
  narrower instead.
- Display leading: lines are trimmed to cap height and separated by a fixed gap of 0.11 of the
  smallest cap height in the block.
- Labels: Science Gothic 600, width 135, 12 px, caps, tracking 0.12em (tighter on a phone, where the mark and one label share the top of the screen).
- Numbers: tabular.
- Radius: 0 everywhere. A block has corners.

### Grid

- The spread: `leaf | gutter | leaf`. Gutter = the block's thickness (about 3.6% of the long
  side of the viewport). Wide: words left, picture right. Tall: picture above, words below.
- Inside a leaf: a margin `--m` on all sides and 6 columns. Type blocks fill the measure.
- The frame: four small labels in the four corners, above everything, including the block.
  The two on the picture's side stay with the viewport. The two on the words' side belong to
  the page and scroll with it, so on a page longer than the screen they never sit on text.

### Motion

- One verb: **fall and bite.** Fall: `power2.in`, 0.34 to 0.40 s for a quarter turn. Bite: the
  leaf darkens for 90 ms and the shadow closes. Lift: `power3.out`, 0.5 s.
- A full change of page is fall, bite, lift over to the other leaf, bite, stand. It runs a
  third faster than a turn by hand: the new sentence is there in about 0.5 s, the new print in
  about 1.2 s, and the block is at rest again at 1.5 s. A second navigation during it skips
  straight to the last target.
- At rest the block stands still. The viewer moves: the eye point follows the pointer, so the
  block's faces and the reflections on the copper shift as on a real object. With no pointer
  the eye drifts slowly and a little, so the standing block is seen almost edge on, with a
  thin strip of brushed copper beside the wood. This is the idle state.
- The standing block also answers the pointer: it leans away from a pointer that comes near
  it, by up to 7 degrees, and comes back upright when the pointer leaves.
- The block can be taken by its foot. Press on the gutter and pull across the page (down or up
  the page on a phone) and the block tips with the hand; let go and it falls onto the leaf it
  leans over, or stands up again if it was not far gone. Tipped past 25 degrees, the plate
  facing the reader shows what is cut into it. A plain click on the gutter or the picture, or
  the Turn button, turns it a quarter at a time.
- The block's shadow is darkest at its foot and thins out, eased, to nothing: no flat band.
  It shortens as the block comes down and closes under it.
- UI: `power3.out`, 0.18 to 0.25 s. Hover lifts a label 3 px off the page with a hard shadow;
  press drops it back.
- Reduced motion: no WebGL, no movement, all content present, the printed spine in the gutter.

### Composition

Home (wide):

```
+----------------------------------+--+----------------------------------+
| BLOCKS REDUX (wordmark)          |s | XUDER SKCOLB   Contents Colophon |
|                                  |p |                                  |
| Sixty-seven poems by Miguel      |i |   the block, lying: its copper   |
| Ferraz Guedes ...                |n |   plate fills the leaf and       |
|                                  |e |   carries this whole page in     |
| [sail][actions][truths][play]... |  |   reverse (wordmark, sentence,   |
| [wall of 67 bricks, about 13 rows]  |   wall)                          |
|                                  |  |                                  |
| Begin with Sail                  |  |                  Turn the block  |
+----------------------------------+--+----------------------------------+
```

A poem (wide):

```
+----------------------------------+--+----------------------------------+
| Blocks Redux                     |  |                 Contents Colophon|
|                                  |B |                                  |
| 07 Prism                         |L |                                  |
| Drawn  A girl's face, lifted ... |O |        the picture               |
| THE WORLD IS LIGHT               |C |                                  |
| THROUGH MY                       |K |                                  |
| PRISM,                           |  |                                  |
| AS WIDE AS MY VISION.            |  |                                  |
|                                  |  |                                  |
| Previous  07 / 67  Next          |  |                  Turn the block  |
+----------------------------------+--+----------------------------------+
```

Tall screens (a phone):

```
+----------------------+
| BLOCKS      Contents |
|                      |
|     the picture      |
|                      |
+======= BLOCK ========+   the block stands on the horizontal gutter
| 07 Prism             |
| THE WORLD IS LIGHT   |
| THROUGH MY PRISM,    |
| AS WIDE AS MY VISION.|
| Previous 07/67 Next  |
+----------------------+
```

Colophon: words leaf holds the heading and the text in one column of Zodiak at a reading
measure, and scrolls; picture leaf holds a Blender render of the block taken apart, and stays. 404: one line on the words leaf, and the uncut block lying on
the picture leaf.

Under a poem's title, one line says what its picture is: **Drawn** and what the drawing
shows, or **Swarm** and the form the particles make.

Layout families used: poster (home wordmark), index wall (home), statement (poem), sticky pair
(colophon), full-bleed media (every picture leaf).

### Genericness test

Asked for "a site for a poetry book", a generic model lands on cream paper, a high-contrast
serif, a terracotta accent and lines that fade up. Asked again for "something bold", it lands
on near-black with one bright accent and a condensed sans. Both were checked against this plan:

- Ground: a full vermilion field, the author's own, not an accent on black. Kept.
- Display type: no serif display and no condensed sans (the previous edition used one). A
  square engraver's gothic with a width axis, used as a system.
- Motion: no fade-up on anything. One object, one verb.
- Mono labels, eyebrow labels, numbered sections: none. The only numbers are the poem's place
  in the book.
- First draft had a custom cursor follower with the word "Press". Removed: the native cursor
  and a real button say it better.
- Last pass, one accessory off: a lifted label cast two shadows, a hard one and a soft one
  under it. The soft one is gone. One hard shadow is what a block lifted off a page throws.

## Stack

Astro (static HTML, 70 pages, one script bundle) with the awwwards engine's lifecycle and
Astro's ClientRouter, GSAP on one ticker, Three.js for the block (real 3D: geometry, PBR
metal, shadows). The block is modelled by a headless Blender script (`blender/build_block.py`)
and exported as GLB. No smooth-scroll library: the pages are one screen on desktop and scroll
natively on phones.

## The pictures

The author's rule: no picture is used twice. Six drawings are kept, one each for *Truths*,
*Play*, *Heaven*, *Cat*, *Alive* and *Sailor*. The author came to prefer the swarms to the other
fourteen portraits (they are in git history at `f5a0fa7`), so the other 61 poems each have a
**swarm**: a form made of about 46,000 ink particles in three dimensions, coded in
`src/gl/forms.ts` (a ring around nothing for *Void*, an hourglass for *Second*, a boat under a
white sail for *Sail*). A swarm is the same
ink as the drawings: black grains, white accents, on the vermilion page.

- On the page a swarm stands above the paper, turns slowly and casts its shadow. When the
  block comes down on the picture leaf it is pressed flat, and flat it is exactly its print.
  When the block lifts, the print rises off the page again.
- `tools/build-swarms.mjs` prints every swarm to a picture from the same points, so readers
  without WebGL, search engines and share cards get the print, and the block's copper plate is
  engraved with it.
- White ink prints over black. A dark mark inside a white area is therefore left as bare page:
  the seams of the sail, the dashes on the ribbon, the veins of the butterfly's wing.
- The boy of *Play* was drawn fair-haired and the author asked for dark hair. Nothing was
  redrawn: `tools/retouch-boy.py` turns the light ink of his hair into black ink inside a traced
  outline and keeps only the brightest glints, so the strands still read. The face, the sun and
  the tears are as drawn. The fair original is kept in `assets-src/retouch/`.

## Decisions written down

- The page is still at rest except for the eye drift on the block. No decorative wobble.
- The first paint is plain HTML: the sentence and the picture are readable before any script
  runs. The block arrives when it has loaded and prints the picture once.
- Pictures are stored as ink only (one grey channel laid over the ground with hard light), so
  they sit on the page with no visible frame.
- The contents wall is 67 bricks of different lengths, each sized from its title's own width in
  the font, so every title is the same readable size and each row fills the measure.
- The colophon's picture is a Cycles render of the block taken apart, with a transparent
  ground, so it lies on the site's own vermilion.
- The cover is the object, not a picture: the block lying with its words plate up. Until the
  block has loaded, and where there is no WebGL, a still holds its place: a photograph of the
  live block, stretched to the leaf as the block is, with the facing leaf set on it a second
  time in real type, mirrored, box for box where the engraving will be (the words of that
  second setting are printed by the stylesheet from attributes, so the page does not say
  anything twice). The live plate's mask is drawn from the page's own layout, so it follows
  the wall at any window size. The block takes over from the still without a jump, lifts off
  the leaf once and comes down again. The 404 does the same with a blank plate.
- A standing plate, seen from above, mirrors what lies at its foot. Mirroring the vermilion
  page turned the copper into a flat red, and the plates stopped reading as copper; they are
  given a pale warm ground to mirror instead. Seen nearly edge on, a plate is plain copper:
  letters squeezed into a sliver are only noise. The engraving comes up as the face turns to
  the eye and is all there from 25 degrees.
- During a page change the labels that are printed with the words (the mark, the pager) go
  under the block like the words themselves, and come back with the new page. The labels on
  the picture's side are the reader's controls and stay on top.
- The labels in a leaf's top corners never lie on a picture's sun or halo: a drawn picture
  whose ink does not leave by the top edge is let down until its ink starts under them, as
  far as its foot allows. Pictures whose ink runs off the top (cables, branches) stay put.
- Previous and Next name the poem they lead to wherever the whole row then stays inside the
  measure. The page checks before first paint, so a long title never pushes the row into the
  gutter. Where the name is not shown it is still in the link, out of sight, for a screen
  reader.
- Words that are on the page a second time for the eye only (the spine's title, the still
  plate's mirrored page) are printed by the stylesheet from attributes, not written into the
  page again.
- The wall holds exactly the 67 poems, and never ends on one lone brick: if the last row would
  be less than three quarters full, the titles are set a few per cent smaller or larger until
  it is. The colophon is in the frame's corner on every page.
- On a phone every sentence is set to one measure, the full width of the leaf, whatever its
  height; the picture leaf takes what is left of the screen (never less than 30% of it), so a
  poem page is one screen on any phone from 360 by 800 px up. The two leaves are then not the
  same length, and the block is as long as the words it prints: lying on the picture, its far
  end is off the top of the screen. (On a tablet the measure is so wide that a tall block
  would fill the screen; there the sentence stops at 27% of the screen's height and the
  picture keeps close to half of it.)
- A picture is fitted to the leaf it is on, not to the window: the leaf is a size container.
  On a leaf much wider than it is tall, a picture that floats free is shown whole.
- The cover's plate on a phone carries the wordmark and stops: the labels at the top of the
  screen lie on bare copper, and the page's own title starts a quarter of the way down. On a
  phone the corner label of a poem is Contents, the way back to the list.
- The wordmark always runs the full measure, the one it shares with the wall. On a short
  laptop screen the height comes out of the statement, the gaps and the bricks (down to 20 px
  high, their titles never under 12 px), and the contents page is one screen from 720 px of
  height up at 1280 px of width and more.
- The cover has no mark in its top corner: its own wordmark is the mark, and saying it twice,
  one above the other, was once too many. The wordmark starts just under the row of labels,
  so its mirror image on the plate is clear of the labels in that corner.
- The colophon's heading runs the full measure like every other block, on two lines. The text
  under it is one column at a reading measure (two narrow columns gave lines of thirty-odd
  characters), and the page scrolls while the picture stays.
- The eye follows the pointer less far on the picture's side than on the words' side: from the
  far right the block's top would swing over the ends of the lines it stands beside.
- A poem's page names its author at the far end of the line that carries its number and title.
- The copper label on the block's spine has a grip cut into each end: the block can be taken.
- On the 404 the block lies down, so the full stop after CUT may hang almost to the gutter and
  the sentence keeps the full measure.
- Where the contents page is taller than the screen (short or narrow windows), the words leaf
  scrolls and the picture leaf stays.
- The plate's engraving fades out when the plate is seen almost edge on. At that angle the
  ink pattern only read as stripes.
- On tall screens the light comes from the words' side, so the standing block throws its
  shadow on the picture leaf and never on the labels.
- Science Gothic loads with `font-display: block`: the block setting is fitted to that face's
  widths, and a fallback face would show every line at the wrong length for a moment. The
  text face (Zodiak) swaps, with a fallback adjusted to its metrics.
