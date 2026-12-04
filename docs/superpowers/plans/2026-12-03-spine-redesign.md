# Spine Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the approved spine-v6 mockup into the live galenhall.net homepage. Desktop widths get a scaled composition and phones get their own.

**Architecture:**
- **Files:** a static `index.html` holds the content once. `css/site.css` styles both modes.
- **Code:** `js/geometry.js` holds the pure functions, which Node tests. `js/spine.js` holds the DOM layout and the bead/trail engine.
- **Modes:** desktop is the v6 1120px canvas scaled with a CSS transform. Below 960px, a phone layout flows the text and wraps a generated spine around the measured blocks.

**Tech Stack:**
- Plain HTML, CSS and ES modules (`<script type="module">`), no build step.
- Node 25's built-in `node --test` for the geometry.
- Python + PIL for the texture assets.
- The browser pane for visual checks, served by `python3 -m http.server`.

**Spec:** `docs/superpowers/specs/2026-12-03-spine-redesign-design.md`.
**Reference:**
- `/private/tmp/claude-501/s/792841519050/scratchpad/v4/template6.html` is the v6 source.
- `.../scratchpad/v4/gen.py` generates the textures.

## Global Constraints

- Breakpoint `MODE_BREAK = 960` (viewport CSS px). Desktop when `innerWidth >= 960`.
- Desktop scale: `min(innerWidth / 1170, 1.25)`. The canvas is 1120px wide, centred.
- Palette:
  - paper `#f8f6f1`, ink `#26231f`, muted `#6b655c`;
  - trail gradient `#273b92` (tail) → `#7cc6ea` (bead);
  - the CHORUS colours as in template6.
- Font: Newsreader (Google Fonts, the same weights as template6).
- Links:
  - Published papers link to their DOIs. MetaOthello links to arXiv.
  - Unpublished work has no links. Talks have no links.
  - Nothing links into `papers/`.
- The Notes text, verbatim: "Planning to park some silly scribblings here. Under construction!". NOTES links to `notes/`.
- CV link text: "Download CV (PDF)" → `cv/Galen_Hall_CV.pdf`.
- Data links to `chorus/`.
- Never commit to or push `master`. All work goes on the `spine-redesign` branch.
- Never commit: `papers/`, `notes/*.md` drafts, `images/headings/`.

## Review Focus

1. **Window resized across 960px, or a phone rotated.** The layout rebuilds into the other mode with no stale SVG, no horizontal scroll, and the bead at the correct position. *(Task 6 test)*
2. **Web font arrives after the first layout.** Text heights change once Newsreader loads, so the layout re-runs after `document.fonts.ready` and the spine still avoids the text. *(Task 3 test)*
3. **Very long phone screens or large accessibility text** (body zoomed to 130%). The phone spine still follows the measured blocks and nothing overlaps. *(Task 5 test)*
4. **Content count changes** (a 13th paper is added). The glyph counts follow the list lengths instead of being hard-coded. *(Task 3 test)*
5. **Short desktop windows** (1280×600). The bead still docks at the end ring at max scroll. *(Task 4 test)*

---

### Task 1: Branch and sync

**Files:**
- Commit: `cv/Galen_Hall_CV.pdf`, `docs/`

- [ ] **Step 1:** Run `git stash push -m "pre-spine local edits" -- index.html README.md .gitignore` on `master`. Expected: `git status` shows those three files clean.
- [ ] **Step 2:** Run `git fetch && git switch -c spine-redesign origin/master`. Expected: `git log -1 --oneline` shows `517e3bf Add Data dropdown linking to CHORUS site`.
- [ ] **Step 3:** Run `git stash show -p stash@{0}`.
  - Note every content change in Galen's local `index.html` that isn't about the hand-drawn headings, in `docs/superpowers/plans/sync-notes.md`.
  - Apply the stashed `.gitignore` line (`papers/`) and the README hunk to the branch.
- [ ] **Step 4:** Commit:

```bash
git add .gitignore README.md cv/ docs/
git commit -m "chore: bring over CV, gitignore, docs for spine redesign"
```

Expected: `git status` lists only the untracked `images/headings/` and the three `notes/*.md` drafts.

---

### Task 2: Static assets

**Files:**
- Create: `tools/gen_assets.py`, `images/tex-a.png`, `images/tex-b.png`, `images/portrait.jpg`

**Interfaces:**
- Produces: `images/tex-a.png` and `images/tex-b.png`, the same tiles as `texA.txt` and `texB.txt` (same seeds, angles and stroke counts as gen.py). Also `images/portrait.jpg`, 420px wide, quality 84.

- [ ] **Step 1:** Copy `gen.py` to `tools/gen_assets.py`. Change it to write PNG and JPEG files into `images/` instead of base64 text. The source is `images/portrait.png`.
- [ ] **Step 2:** Run `python3 tools/gen_assets.py && python3 -c "from PIL import Image; [print(f, Image.open('images/'+f).size) for f in ['tex-a.png','tex-b.png','portrait.jpg']]"`. Expected: three sizes print, and the portrait is 420 wide.
- [ ] **Step 3:** Commit: `git add tools/ images/tex-*.png images/portrait.jpg && git commit -m "feat: generated pencil texture and portrait assets"`.

---

### Task 3: Desktop composition at 1:1

Port v6 so that at a 1170px viewport, the branch matches `spine-v6.html` by eye.

**Files:**
- Create: `js/geometry.js`, `js/spine.js`, `css/site.css`, `tests/geometry.test.js`, `.claude/launch.json`
- Rewrite: `index.html`

**Interfaces:**
- `js/geometry.js` exports:
  - `catmull(pts: [number,number][], firstC1?: [number,number]) -> string`: path segments starting " C …", the v6 algorithm.
  - `HEAD: string`: the v6 head path ending `L 205 708 L 240 752`.
  - `EXIT_C1 = [283, 807]`.
  - `cumMaxSamples(path: SVGPathElement-like {getTotalLength, getPointAtLength}, step=3) -> {len:number[], y:number[]}` and `lenAtY(samples, y) -> number`: the v6 monotonic lookup.
  - `beadTargetY(scroll: number) -> number = 102 + s + min(s,320)*0.45`.
- `js/spine.js` exports:
  - `layoutDesktop(root: HTMLElement) -> {d: string, marks: MarkSpec[]}`.
  - `buildGlyphs(root)`: reads `.list.papers li` and `.list.talks li` counts.
  - `initBead(d: string, opts: {scale: number, endY: number})`.
  - `mount()`: the entry point, run on `DOMContentLoaded` and re-run after `document.fonts.ready`.
- `MarkSpec = {kind: 'pf'|'stroke'|'text', el: SVGElement}`. These are layout-internal, so the implementer names them freely.

Content: take the v6 markup and text. Apply the content changes recorded in `sync-notes.md`. Data → `chorus/`. NOTES heading → `<a href="notes/">`.

- [ ] **Step 1: Write the failing geometry tests** in `tests/geometry.test.js`:

```js
import test from 'node:test'; import assert from 'node:assert/strict';
import { catmull, beadTargetY, lenAtY, HEAD, EXIT_C1 } from '../js/geometry.js';
test('catmull first control point override', () => {
  const d = catmull([[240,752],[250,900],[318,1000]], EXIT_C1);
  assert.match(d, /^ C 283 807,/);
});
test('catmull segment count', () => {
  assert.equal(catmull([[0,0],[1,1],[2,2],[3,3]]).match(/C/g).length, 3);
});
test('HEAD ends inside triangle', () => assert.match(HEAD, /L 240 752$/));
test('beadTargetY', () => { assert.equal(beadTargetY(0), 102); assert.equal(beadTargetY(1000), 102 + 1000 + 144); });
test('lenAtY monotonic', () => {
  const s = { len: [0, 10, 20, 30], y: [0, 5, 5, 12] };
  assert.equal(lenAtY(s, 5), 10); assert.equal(lenAtY(s, 8.5), 25); assert.equal(lenAtY(s, 99), 30);
});
```

- [ ] **Step 2:** Run `node --test tests/`. Expected: FAIL, module not found.
- [ ] **Step 3:** Implement `js/geometry.js`. Lift the functions from template6.
- [ ] **Step 4:** Run `node --test tests/`. Expected: 5 pass.
- [ ] **Step 5:** Build `index.html`, `css/site.css` and `js/spine.js` from template6.
  - Texture masks reference `images/tex-a.png` and `images/tex-b.png`. The photo is `images/portrait.jpg`.
  - The name is also a visually hidden `<h1>Galen Hall</h1>`. Decorative SVG gets `aria-hidden="true"`. The hamburger is a `<button aria-expanded>`.
  - Glyph counts come from list lengths.
  - Re-run layout after `document.fonts.ready`.
- [ ] **Step 6:** Create `.claude/launch.json` with `{"name":"site","runtimeExecutable":"python3","runtimeArgs":["-m","http.server","8765"],"port":8765}`. Open it with preview_start, resize to 1170×900 and compare against spine-v6 at the same size: header, about, research, talks, data, notes, CV, end ring.
- [ ] **Step 7:** Browser assertions via `javascript_tool`. Expected: all true.
  - The paper glyph count equals `document.querySelectorAll('.list.papers li').length`, and the same for talks.
  - Temporarily append a test `<li>` to papers, call `mount()`, and confirm the circle count goes up by 1. Then remove it.
  - `document.querySelectorAll('a[href*="papers/"]').length === 0`.
  - No `<a>` inside `.list.talks`.
  - No `<a>` on `.wip` items.
- [ ] **Step 8:** Commit: `git add index.html css js tests .claude/launch.json && git commit -m "feat: spine desktop composition"`.

---

### Task 4: Desktop scaling

**Files:**
- Modify: `js/geometry.js`, `js/spine.js`, `css/site.css`, `tests/geometry.test.js`

**Interfaces:**
- `geometry.js` adds:
  - `MODE_BREAK = 960`;
  - `scaleFor(vw: number) -> number`;
  - `modeFor(vw: number) -> 'desktop'|'phone'`.
- `initBead` reads scroll as `scrollY / scale`, measured from the canvas top.

- [ ] **Step 1: Failing tests:**

```js
import { scaleFor, modeFor, MODE_BREAK } from '../js/geometry.js';
test('scaleFor', () => { assert.equal(scaleFor(1170), 1); assert.equal(scaleFor(3000), 1.25); assert.ok(Math.abs(scaleFor(960) - 960/1170) < 1e-9); });
test('modeFor', () => { assert.equal(modeFor(959), 'phone'); assert.equal(modeFor(MODE_BREAK), 'desktop'); });
```

- [ ] **Step 2:** Run `node --test tests/`. Expected: the 2 new tests fail.
- [ ] **Step 3:** Implement them.
  - `.page` gets `transform: scale(var(--s)); transform-origin: top center`.
  - The wrapper `.stage` gets its height set to `pageHeight * scale`.
  - The fixed burger and menu scale with `--s`.
- [ ] **Step 4:** Run `node --test tests/`. Expected: all pass.
- [ ] **Step 5:** Browser checks at 960×800, 1280×600, 1440×900 and 1920×1080. Expected at each:
  - `document.documentElement.scrollWidth <= innerWidth`.
  - After `scrollTo(0, 1e6)` and a 2s wait, the bead's centre is within 3 canvas px of the end ring centre.
- [ ] **Step 6:** Commit: `git commit -am "feat: scale desktop composition to viewport"`.

---

### Task 5: Phone layout

**Files:**
- Modify: `css/site.css`, `js/spine.js`, `js/geometry.js`, `tests/geometry.test.js`

**Interfaces:**
- `geometry.js` adds `phoneWaypoints(blocks: {top:number, bottom:number, swing:number}[], gutterX = 34) -> [number,number][]`:
  - It returns points that never go above any block's top or below the last bottom.
  - x stays in `[gutterX - 14, gutterX + swing]`.
  - y strictly increases.
- `spine.js` adds `layoutPhone(root) -> {d, marks}`. It uses the same `MarkSpec` and feeds `initBead(d, {scale: 1, endY})`.

Phone composition (spec, "Phone mode"):
- **Layout:** body `html.phone` puts `.block` in normal flow, padding-left 64px, padding-right 22px, body 17.5px.
- **Header:** the photo is top left, 92px. The name rides a short curve beside it. Nav lives only in the burger.
- **Glyphs:** each section glyph shrinks to fit a 90px band above its heading. The counts are kept.
- **Hexes:** the hex map scales to the column width.
- **CV timeline:** vertical, with years down a left axis and bars as vertical strokes.

- [ ] **Step 1: Failing tests:**

```js
import { phoneWaypoints } from '../js/geometry.js';
test('phoneWaypoints increasing and bounded', () => {
  const p = phoneWaypoints([{top:100,bottom:400,swing:30},{top:480,bottom:900,swing:50}]);
  for (let i = 1; i < p.length; i++) assert.ok(p[i][1] > p[i-1][1]);
  assert.ok(p.every(([x]) => x >= 20 && x <= 84));
  assert.ok(p[0][1] <= 100 && p.at(-1)[1] >= 900);
});
```

- [ ] **Step 2:** Run `node --test tests/`. Expected: the new test fails.
- [ ] **Step 3:** Implement `phoneWaypoints`, `layoutPhone` and the `html.phone` CSS.
- [ ] **Step 4:** Run `node --test tests/`. Expected: all pass.
- [ ] **Step 5:** Browser checks at 375×812, 414×896, 768×1024 and 667×375.
  - Expected: `scrollWidth <= innerWidth`.
  - Expected: for every text block, no spine sample point (`getPointAtLength` every 6px) falls inside its bounding rect.
  - Expected: glyph counts equal list lengths.
  - Repeat at 375px with `document.body.style.zoom = 1.3` and `mount()`. The same assertions hold.
- [ ] **Step 6:** Show 375 and 768 screenshots to Galen before going on.
- [ ] **Step 7:** Commit: `git commit -am "feat: phone composition"`.

---

### Task 6: Mode switching, reduced motion, accessibility

**Files:**
- Modify: `js/spine.js`, `css/site.css`

**Interfaces:**
- `mount(opts?: {reducedMotion?: boolean})` becomes idempotent. `reducedMotion` defaults to `matchMedia('(prefers-reduced-motion: reduce)').matches`. It it clears the generated SVG and rebuilds for `modeFor(innerWidth)`. A debounced `resize` listener (150ms) calls it when the mode or width changes.

- [ ] **Step 1:** Browser check, before the change:
  - Resize 1280 → 700 → 1280 and count `#marks` children each time.
  - Expected: the counts after the two 1280 renders differ, which is the stale-layout bug the test pins. If they already match, record it and go on.
- [ ] **Step 2:** Implement the idempotent `mount` and the resize listener.
- [ ] **Step 3:** Browser checks.
  - The child counts at the two 1280 renders are equal.
  - After each resize there's no horizontal scroll.
  - The bead still docks at the end at max scroll in both modes.
- [ ] **Step 4:** Implement `prefers-reduced-motion: reduce`: the bead is placed at the end ring, the trail isn't drawn, and the nav/burger transitions are off.
  - The browser pane can't emulate this media query, so `mount` takes an override: call `mount({reducedMotion: true})`.
  - Expected: no trail polylines, and the bead sits at the end ring.
- [ ] **Step 5:** Check:
  - the burger toggles `aria-expanded` on click and on Escape;
  - the `<h1>` text is "Galen Hall";
  - every decorative `<svg>` has `aria-hidden="true"`.
- [ ] **Step 6:** Commit: `git commit -am "feat: mode switching, reduced motion, a11y"`.

---

### Task 7: Full verification and handoff

**Files:**
- Modify: `README.md` (one short section: where the layout code is, and how to add a paper or talk so the glyphs follow).

- [ ] **Step 1:** Run the spec's width matrix: 375, 414, 768, 959, 960, 1024, 1280, 1440, 1920, and 667×375.
  - Expected: Task 4 and Task 5 assertions pass at each width.
  - Take a screenshot at 375, 960 and 1440.
- [ ] **Step 2:** Throttled smoothness check.
  - Without DevTools: scroll 0 → max over 3s in rAF steps and record frame gaps.
  - Expected: median frame gap under 20ms at 1440.
- [ ] **Step 3:** Link check.
  - Every `a[href^="https://doi.org"]` returns a non-404 status (curl `-I -L`).
  - `cv/Galen_Hall_CV.pdf`, `notes/` and `chorus/` exist or are served (`chorus/` is served by a separate repo; just confirm the link).
- [ ] **Step 4:** Update the README and commit: `git commit -am "docs: README for spine layout"`.
- [ ] **Step 5:** Tell Galen the branch is ready. Merging to `master` and pushing wait for Galen's word.
