# Working on this site

Personal site of Christian Dorado, a physicist in machine learning and real-time data for health. It is read by
technical people in health, data and AI, many of them on a phone. The site is in English.

If there is a `CLAUDE.local.md`, it holds the owner's own rules. They win over this file. This repo is public:
never copy anything from that file into code, commits or pull requests.

## Commands

- Preview: `bundle exec jekyll serve`, then http://127.0.0.1:4000
- Check: `python3 checks/check.py` while it is being served. `--quick` looks at two sizes instead of ten,
  `--links` also opens every link to another site.
- After changing `cv.html`: `python3 checks/cv.py`, look at the PDF, commit it with the page.

Run the check before every commit and fix what it finds. Then look at the page yourself, on a phone size too:
the check sees collisions, not ugliness.

## How the front page works

- `#top` is the opening: a real CT scan (`scan.js`, plain WebGL) that opens at the height of the cursor. On touch a sideways
  drag does it, and up and down stays for scrolling. `#dial` and `#seen` do the same from the keyboard. The spot in the lung
  is made up, painted by the shader and not in the scan. `.hold` stays on the screen while the dots become the
  line that the pen goes on with, and the paper comes up over it (`--lap`) before it lets go. The line hangs from the
  edge of the paper, at the x where the pen starts (`data-start`). Without WebGL or script there is a still picture.
- A phone's browser hides its bars when you scroll, and the screen grows. So `.hold` is `100lvh` tall, or the dots are cut
  at the bottom, and `--bar` keeps its texts above the bars. Chromium does not show this: look at it in Safari.
- Heights use `--sv` and `--lv`, not `svh` and `lvh`. An iPhone can keep the units of its other side, and `units()` in `page.js` then
  measures the screen. A phone on its side has its own layout, with the words on the left and the scan on the right.
- `#story` holds five scenes. Texts are `position: sticky` on the left; the paper `#strip` runs down the right
  on canvas tiles of 900 px. Scroll drives the pen. It is never blocked, slowed or snapped.
- The paper starts below the opening: `O` in `page.js` is where. The pen shows when the paper gets
  to its height. If the visitor goes back up into the dark before the failure, the recording starts again.
- `paper.js` works in paper coordinates and has no DOM: `Paper.make(width, heights)` returns where everything
  sits (`at`) and draws any stretch between two heights. `page.js` decides when.
- In the pump scene the paper is a clock, 12.5 px an hour, so a big square is a night of eight hours. The hours come
  from `_data/occlusion.yml`, and the check measures every mark. The Houston part is another study: it keeps the same
  paper speed, apart from those hours.
- At `at.fail` one lane goes flat and nothing says so. `confess()` tells the visitor at the end of the story.
- The detector compares the last 1.5 s of signal with its usual movement. It is a textbook method on purpose.
- With `prefers-reduced-motion` the whole recording is drawn from the start.

## Design

- Violet is the signal. Orange is Houston and nothing else. Red is the failure and nothing else.
- Barlow for text, B612 for what the machine says, Besley for the notes. The font files hold only the characters
  used so far: new accents or symbols need new subsets.
- The Houston card comes first in the work list, with the same type sizes as the other jobs.
- Short sentences and plain words. No slogans, no filler, no icons for decoration.

## Motion

- Something moves only to answer the visitor, to show where a thing came from, or to explain. Nothing loops for decoration.
- Changes that the visitor can undo halfway are CSS transitions, never `@keyframes`: a transition turns round from where it is.
- Buttons go down fast and spring back. The main ones lean towards the mouse, on a computer only.
- `turn.js` runs in the `<head>`, before the first paint. It tells the browser if the visitor goes in (from the right) or back (from the left),
  and the title of a note grows from its place on the front page. A browser without view transitions just changes the page.
- With `prefers-reduced-motion` there is none of this.

## Facts

- Every number on the site has a public source next to it. No source, no number.
- Drawn or invented things say so where they appear ("Drawn, not patient data", "made-up finding").
- A third-party logo only where its owner's published rules allow it. Read in December 2026: the University of Houston,
  UPV/EHU, URV and EIT Health ask for permission first, Zylk's legal notice asks for written consent, and Diatech's
  site is gone. So the places stay drawn as stamps. GitHub and LinkedIn allow their mark, in black, as a link to a profile.
- Never invent dates, quotes, visits or results.

## Privacy and the other pages

- The site sets no cookies. Before the visitor answers the notice, nothing is kept in the browser. Only `notice` and, after a yes,
  `visits` are in the local storage. Anything new that is kept or sent has to be on `privacy.html` first.
- `goatcounter` in `_config.yml` switches the analytics on, and changes the words of the notice, the footer and the privacy page.
- `head.html` holds a Content-Security-Policy: no inline scripts, and no scripts from other sites except the counter's, which is pinned
  to one version with its hash. A new outside address has to be added there, or the browser blocks it.
- Photos go in without their data (place, phone, date). Everything here has to work with the keyboard too, the rematch included.
- One main button in each part of the page (`.btn.main`), the filled one. The others are outlined or plain links.
- After changing the opening, run `python3 art/share.py`: it makes the picture for shared links (`assets/share.jpg`) and the icons.

## Notes

A note is a file in `_posts/` with `layout: note`. `title` is the headline on the page, `seo_title` is the question
people type, `papers` lists the sources. `draft_note: true` shows the word Draft next to the date.
The front page lists three notes by hand and the older posts by itself.
