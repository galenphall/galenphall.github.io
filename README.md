# Galen Hall Website

This site is plain static HTML.

## Editing The Homepage

Edit `index.html` directly.

## Homepage Layout

The homepage is one hand-composed drawing: an ink "spine" line threads every section, and a bead travels down it as you scroll.

- `index.html` holds all the text. Edit it directly.
- `css/site.css` styles both layouts.
- `js/spine.js` builds the drawing and positions everything. `js/geometry.js` holds the pure maths, tested with `node --test 'tests/*.test.js'`.
- Windows 960px and wider get the desktop composition, a 1120px canvas scaled to fit (up to 1.25×). Narrower windows get the phone composition: text in one column, with the spine down the left edge.

**Adding a paper or talk:** add an `<li>` to the right list.
- Research: `.list.papers`. Give unpublished work `class="wip"` and no link.
- Talks: `.list.talks`. Talks have no links.

The shapes follow the lists by themselves: one circle per paper (filled when published, open when in progress) and one square per talk.

**Textures:** `tools/gen_assets.py` regenerates `images/tex-a.png`, `images/tex-b.png` and `images/portrait.jpg`.

## Writing Notes

1. Copy `notes/_template.md` to a new file in `notes/`, for example `notes/2026-09-14-my-note.md`.
2. Edit the title, date, optional summary, and Markdown body.
3. Run:

```sh
python3 build_notes.py
```

The script rebuilds `notes/index.html` and each note page. The homepage links to the Notes page.

Markdown supports headings, paragraphs, links, bold text, lists, code fences, inline code, horizontal rules, and LaTeX math with `$...$` or `$$...$$`.

## Private Notes

Keep private notes in `private-notes/` at the repository root, alongside `notes/`.
This folder is ignored by Git and is not read by `build_notes.py`, so its contents
are excluded from normal commits and website builds. Create it locally if it is
missing from a fresh clone.

These files have no Git version history. They can still sync through Dropbox,
subject to the folder's sharing settings. Do not force-add them to Git or copy
them into `notes/` unless you intend to publish them.
