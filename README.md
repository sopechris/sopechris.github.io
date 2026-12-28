# sopechris.github.io

My website: <https://sopechris.github.io>. The front page opens with a real CT scan that you can go
through with the cursor or a finger. Its dots become a line, and the line goes on in a chart recorder. Scrolling feeds
the paper, a pen draws one line, the line becomes a molecule cloud, an insulin pump, 64 sensors and a CT scan, and one of the
signals fails without saying so.

It is a plain Jekyll site: no theme, no framework, no build step of its own.

## Run it

```sh
bundle install
bundle exec jekyll serve        # http://127.0.0.1:4000
```

## What is where

| | |
|---|---|
| `index.html` | the front page |
| `assets/scan.js` | the scan at the top: plain WebGL, no library |
| `assets/scan.bin`, `scan.webp`, `scan-still.webp` | its dots, its slices, and a still picture for browsers without WebGL |
| `art/scan.py` | makes the dots and the slices from the public CT scan. The site does not need it to run |
| `assets/paper.js` | what the pen draws, and the detector. No DOM in it |
| `assets/page.js` | scrolling, the failure, the rematch, the visit report |
| `assets/drawings.js` | stamps, icons and illustrations, as code |
| `assets/turn.js` | the change from one page to the next: which way it goes, and which title goes along |
| `assets/notice.js`, `_includes/notice.html` | the notice about cookies, and what the browser may keep |
| `privacy.html`, `terms.html` | what the site records, and what can be reused |
| `404.html`, `assets/flat.js` | the page for an address that does not exist, with a signal that stops |
| `art/share.py` | makes the picture for shared links and the icons |
| `assets/ct.js` | twelve slices traced from a public CT scan |
| `_posts/` | notes (`layout: note`) and older posts |
| `_data/occlusion.yml` | the hours in the insulin pump scene and in the chart of its note |
| `cv.html` | the CV. `checks/cv.py` prints it to PDF |
| `checks/check.py` | opens every page at ten sizes and looks for overlaps, errors and dead links, and for what a page needs before it is published |

## Credits

- CT scan at the top (made into dots and recoloured) and CT slices (traced) from the [TotalSegmentator dataset](https://zenodo.org/records/10047292), Wasserthal J. et al.,
  *Radiology: Artificial Intelligence*, 2023, CC BY 4.0. The spot in the lung and the finding that the page circles are made up.
- Fonts: Barlow, B612 and Besley, SIL Open Font License 1.1, cut down to the characters used here.
- GitHub mark from [Primer Octicons](https://github.com/primer/octicons), MIT. LinkedIn mark from
  [Font Awesome Free](https://fontawesome.com/license/free), CC BY 4.0. Both are trademarks of their owners.
