# Spine redesign: from mockup to galenhall.net

## Intent

Replace the current plain homepage with the "spine" design worked out in the
mockups. The approved reference is
`.superpowers/brainstorm/19931-1796341954/content/spine-v6.html` (one level up
from this repo), built from `scratchpad/v4/template6.html`. The live site has to
be the same piece, and it has to hold up from phones to wide monitors.

The why, in Galen's words: bold, confident lines; complex colour that isn't
oversaturated; dynamism with a lyrical composition; a fluid interplay of levels
of detail.

## Goals

- At desktop widths, the homepage looks and moves the way spine-v6 does: the
  ink spine, the bead with its CHORUS-blue trail, the nav sliding into the
  hamburger, the coloured-pencil shapes, the section glyphs whose counts match
  the content (12 circles for 12 papers, 9 squares for 9 talks).
- Phones get their own composition in the same visual language. It is not a
  shrunken desktop page.
- The site stays plain static HTML on GitHub Pages with no build step for the
  homepage.
- Content is the current, synced content of the live site.

## Non-goals

- Restyling the notes pages or `build_notes.py`. They keep working as they do.
- Changing the CHORUS site (galenhall.net/chorus).
- A CMS or a data-driven content pipeline.

## Anti-goals (a failure even if it works)

- The generic AI-site look: rounded cards, bright outlines, bold sans-serif.
- Pastiche: quoting an artist's style instead of digesting it.
- A phone page that is the desktop one shrunk until it's unreadable, or a
  phone page that's a bare text dump with none of the identity.
- Janky scrolling. The v6 performance work (three SVG layers, the unfiltered
  trail, skipping idle frames) has to carry over.

## Constraints

- GitHub Pages, `master` branch, custom domain in `CNAME`.
- Published work links to DOIs. Nothing links to PDFs of unpublished work.
  Talks have no links. (Galen's rules from the mockup rounds.)
- `papers/` is gitignored. Don't publish anything from it.
- Font: Newsreader. Paper `#f8f6f1`, ink `#26231f`, muted `#6b655c`. The
  CHORUS palette is in template6.

## Approaches considered

- **A. Scale the desktop composition, plus a separate phone composition
  (chosen).** Galen picked this. It keeps the approved design exact where most
  people see it, at the cost of building a second composition.
- B. Fully fluid: recompute every waypoint and position for any width. Rejected:
  it breaks at odd in-between widths, and the composition stops being
  hand-controlled.
- C. Desktop only, plain page on phones. Rejected: phone visitors would lose the
  identity.

## Design

### Two modes, one document

The content is written once, in `index.html`. A breakpoint at **960px** of
viewport width picks the mode (builder-check call: at 800px the scale would be
0.68, shrinking body text to ~13px; at 960 the floor is ~0.82, ~15.6px body). It's re-evaluated on resize, which also covers
phone rotation.

**Desktop mode (≥960px).** The 1120px canvas from v6, unchanged inside.
- It scales to fit: `scale = min(viewportWidth / 1170, 1.25)`, centred.
- It's implemented with a CSS transform on the canvas. A wrapper's height is
  set from the scaled canvas height, so the page scrolls correctly.
- The scroll-to-bead mapping works in unscaled canvas coordinates, dividing the
  scroll position by the scale.
- 1.25 caps the scale-up so the texture tiles don't get soft on big monitors.
  Above that width the canvas just centres on paper.

**Phone mode (<960px)**, which also covers tablets held upright.
- **Text:** the section blocks drop absolute positioning and flow as one
  column, with roughly 22px side margins and a body size of about 17–18px.
- **Header:** the photo sits top left in its ink frame. "Galen Hall" rides a
  short rising curve beside or under it. The nav lives in the hamburger from
  the start, with no sliding words.
- **Spine:** it runs down a left gutter of about 34px. Waypoints are generated
  from the measured top and bottom of each flowed block, so the line hugs the
  content however tall the text wraps. Small sideways swings at each section
  head keep the line lyrical, not a ruler-straight rule.
- **Section shapes:**
  - Each one shrinks and sits at its section head.
  - Glyph counts are kept: circles still equal papers, squares still equal
    talks. They may be laid out in a tighter grid.
  - The CHORUS hex map becomes one row-wrapped block scaled to the column
    width.
  - The CV timeline turns vertical: years run down the page and the bars become
    vertical strokes.
- **Motion:** the bead and trail still run. The trail is shorter, so it isn't
  much work on phones.

### Shared

- The same SVG pen filter, pencil-fill system and layer structure in both
  modes.
- The JS that builds the layout is split into a desktop layout function and a
  phone layout function. Both return the spine path and mark positions, and
  both feed the same bead/trail engine.
- `prefers-reduced-motion`: the bead sits at the end ring, there's no trail
  animation, and the nav doesn't slide. The hamburger works as normal.
- Accessibility:
  - The name is a real `<h1>`, visually hidden, alongside the SVG textPath.
  - Nav links are real `<a>` elements.
  - Decorative SVG is `aria-hidden`.
  - The hamburger is a `<button>` with `aria-expanded`.

### Files

- `index.html`: content plus markup.
- `css/site.css`
- `js/spine.js`
- `images/tex-a.png`, `images/tex-b.png`: the pencil texture tiles as real
  files, not base64.
- `images/portrait.jpg`: an optimized JPEG made from `portrait.png`, about
  420px wide.
- The CV link points at `cv/Galen_Hall_CV.pdf`.

### Content

- **Repo sync (my call):** nothing is committed or pushed to `master`.
  1. Stash Galen's local edits on `master`.
  2. Branch `spine-redesign` from `origin/master` (now 3 commits ahead,
     including the Data dropdown that links to `chorus/`).
  3. On the branch, commit `cv/` and `docs/`. The draft notes and
     `images/headings/` stay untracked.
- **Text (my call):** port the mockup's text, which Galen reviewed over
  several rounds. Then bring in anything newer from `origin/master` and
  Galen's local `index.html` edits.
  Data links to `chorus/`.
  MetaOthello (ICML 2026, published) keeps its arXiv link; the
  no-link rule is for unpublished work. Glyph counts are recomputed
  from it: if the count of papers or talks has changed since v6, the shapes
  follow.
- **Headings:** Newsreader type, as in the mockup. The hand-drawn heading
  SVGs in `images/headings/` are not used; Galen said they don't want them as
  they are.
- **Notes:** keep Galen's line, "Planning to park some silly scribblings here.
  Under construction!", and make NOTES link to `notes/`.

### Rollout

- Build on a branch (`spine-redesign`). Galen reviews it locally in the browser
  pane, then it merges to `master`. Nothing goes live before Galen says so.
- The old homepage stays in git history. No separate copy.

### Verification

- Check by eye in the browser pane at 375, 414, 768, 959, 960, 1024, 1280, 1440 and
  1920px widths, plus a 667×375 phone held sideways.
- At each width, check:
  - no horizontal scroll;
  - text is never crossed by the spine or covered by marks;
  - the bead docks at the end ring;
  - the menu opens and closes.
- Scroll stays smooth on a throttled CPU.
- Links: DOIs resolve, the CV PDF loads, and nothing links to unpublished
  PDFs or talks.

## Left to the builder

- How the phone glyph grids are arranged. Keep the counts and the colour logic.
- How the vertical CV timeline is drawn exactly, within the visual language.
- Easing and timing in phone mode.
