# Working on this site

Personal site of Christian Dorado, a physicist in machine learning and real-time data for health. It is read by
technical people in health, data and AI, many of them on a phone. The site is in English.

If there is a `CLAUDE.local.md`, it holds the owner's own rules. They win over this file. This repo is public:
never copy anything from that file into code, commits or pull requests.

## Commands

- Preview: `bundle exec jekyll serve`, then http://127.0.0.1:4000
- Check: `python3 checks/check.py` while it is being served. `--quick` looks at two sizes instead of ten.
- After changing `cv.html`: `python3 checks/cv.py`, look at the PDF, commit it with the page.

Run the check before every commit and fix what it finds. Then look at the page yourself, on a phone size too:
the check sees collisions, not ugliness.

## How the front page works

- `#top` is the opening: a real CT scan (`scan.js`, plain WebGL) that opens at the height of the cursor. On touch a sideways
  drag does it, and up and down stays for scrolling. `#dial` and `#seen` do the same from the keyboard. The spot in the lung
  is made up, painted by the shader and not in the scan. `.hold` stays on the screen for 65 svh while the dots become the
  line that the pen goes on with. Without WebGL or script there is a still picture.
- `#story` holds five scenes. Texts are `position: sticky` on the left; the paper `#strip` runs down the right
  on canvas tiles of 900 px. Scroll drives the pen. It is never blocked, slowed or snapped.
- The paper starts below the opening: `O` in `page.js` is where. The pen rides up with its edge, then keeps its height.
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

## Facts

- Every number on the site has a public source next to it. No source, no number.
- Drawn or invented things say so where they appear ("Drawn, not patient data", "made-up finding").
- A third-party logo only where its owner's published rules allow it. Read in December 2026: the University of Houston,
  UPV/EHU, URV and EIT Health ask for permission first, Zylk's legal notice asks for written consent, and Diatech's
  site is gone. So the places stay drawn as stamps. GitHub and LinkedIn allow their mark, in black, as a link to a profile.
- Never invent dates, quotes, visits or results.

## Notes

A note is a file in `_posts/` with `layout: note`. `title` is the headline on the page, `seo_title` is the question
people type, `papers` lists the sources. `draft_note: true` shows the word Draft next to the date.
The front page lists three notes by hand and the older posts by itself.
