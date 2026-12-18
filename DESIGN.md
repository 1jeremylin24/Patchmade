# Patchmade design

Every mistake gets patched. The home page is dark ink lit by one bright orange, loud and made to be played with: it catches mistakes while you move, the way the product does. The app is laid out like software people already know: a dark ink sidebar and phone tab bar with an orange current page, a light working area so forms and lists stay easy to read, and the same orange at the moments that matter: what to do next, and before and after a send. The Start screen opens with the same dark tile field as the home page, calmer, and its progress pills fill in green as steps are done.

Colors, fonts and easing are tokens in `app/globals.css`. Use the tokens, never raw values.

## Color

| Token | Use |
| --- | --- |
| `accent` `#ff5c1c` | Brand orange: main button, current page in the menu, big panels. **Text on it is always ink** (5.6:1). White is only 3:1, so never use it |
| `accent-deep` `#ee4f0e` | Orange buttons on hover |
| `accent-soft` `#ffeadf` | Pale orange behind ink text: a chosen option, initials, the short version of a legal page |
| `accent-ink` `#b83a00` | Links and small orange text on white |
| `ink` / `muted` / `line` | Text, secondary text, dividers |
| `paper` / `wash` | Page, and quiet panels such as the sidebar |
| `mark` `#ffe066` | Highlighter. Means one thing: "look here". Never decoration. Use the `.marked` class |
| `patched` `#34d27b` | Dark grounds only: a mistake that was caught and fixed (the live dot, the patched tiles). Never body text on white; use `ok` there |
| `ok` / `bad` | Success and errors, always with words or an icon beside them |

One main (orange) button per screen. Everything else is `secondary`, or `quiet` when it repeats on every row.

## Type

- **Familjen Grotesk** (`font-display`): page titles and big numbers only.
- **Atkinson Hyperlegible Next** (`font-sans`): everything else. It was made for easy reading.
- Both have open licenses and are served from our own site. Fields are 16px or larger, because iPhones zoom in on smaller ones.

## Logo

A P with a check mark cut out of it, in `components/logo.tsx`. It takes the color of the text around it: orange on white or ink, ink on orange. Don't outline, tilt or add effects to it. `app/icon.svg`, `favicon.ico` and `apple-icon.png` use the same shape.

## Shape and motion

- Corners: 6px on controls, 12px on panels. Dividers rather than boxes around everything. The one shadow is under the home page example.
- Dashed lines are the flyer's tear-off edge. Use them for that, and for "not included" (a skipped person, a drop area).
- The "Good to go" stamp appears only when a real check has passed.
- Phones: the app's tabs sit at the bottom. Keep 7rem of space under the page so nothing hides behind them.

## Motion

Two kinds. The calm kind answers something the visitor did, or explains a change, and is CSS in `app/globals.css`. The flashy kind is the home page's showpiece layer and is allowed to move by itself, but only inside the limits listed under "The showpiece layer" below.

| Class | Use |
| --- | --- |
| `.marked` with `data-fixed` | The highlighter wipes away when a mistake is fixed |
| `.mark-in` | The highlighter finds the mistakes, once, when the home page opens |
| `.struck-on-scroll`, `.marked-on-scroll` | Drawn by scrolling, so they never run on their own |
| `.stamp` | The stamp landing |
| `.swap-in` | New content replacing old |
| `.rise-title`, `.rise` | The home page opening, once. They move but never fade, so everything is fully visible from the first paint (search, contrast checks, load timing) |
| `.settle-on-scroll`, `.tick-on-scroll` | Section headings settle in, and the "ready" check marks pop in row by row, as scrolling brings them up. Scroll-driven, like the strike and highlighter |
| `.story`, `.s-*` | The one big moment on the home page: a pinned scene the scrollbar plays, from messy spreadsheet to sent and taken back. Built from the real import check, never a drawing. Only where scroll-driven animation works and motion is allowed; everywhere else it is a still picture of the finished check. It is picture only (`aria-hidden`), so the steps beside it must say everything it shows |
| `.site-header` | A thin edge appears under the sticky header once the page has moved, and an orange line along its bottom fills as the page is scrolled |
| `.footer-mark` | An oversized outlined "patchmade" closes the footer and lights up under the mouse. Decorative (`aria-hidden`) |
| `.pill` | The Start screen's progress pills fill in one after another when it opens |

Nothing moves in menus, lists or anything used many times a day, and the app stays still. The calm kind never loops.

### The showpiece layer (home page only)

| Piece | What it does | Where |
| --- | --- | --- |
| `PatchField` | A quilt of tiles behind the hero, the closing section and the app's Start screen. It runs frames only while something is changing and rests otherwise; the resting quilt is painted once and copied each frame; it runs at about 25fps by itself and full rate only under a moving pointer; tiles are larger on phones. Tiles swell near the pointer; now and then one flares yellow (a caught mistake) and is patched green with a stitched edge and a check; a click sends a ripple of patches. Hand-written canvas, no library | `components/patch-field.tsx` |
| `ScrambleWord` | One word (`mistakes`, `mistake`) falls into typos and corrects itself under a highlighter underline, on load or when scrolled into view, and again on hover. The real word always stays in the layout (hidden while it plays) and the typos are drawn on top without taking space, so nothing can reflow. Never change that: the old version wrapped the headline and scored a layout shift of 2.4 | `components/scramble-word.tsx` |
| `TiltCard` | The example email tips toward the mouse with a light that follows it. Mouse only. Never add `transform-style: preserve-3d`: it breaks clicks on the tabs along the card's bottom edge | `components/tilt-card.tsx` |
| `GlowLayer` | A soft orange light follows the mouse across a dark section | `components/glow-layer.tsx` |
| `Magnetic` | A main button leans toward a nearby mouse | `components/magnetic.tsx` |
| `ApologyTicker` | Two lanes of the apology lines scroll past, the second as outlines. Pauses on hover | `components/apology-ticker.tsx` |

Limits that keep it honest and usable:

- Decorative only: canvas and tickers are `aria-hidden`, and each piece of copy exists once as real text for screen readers and search.
- Real text is in the page from the first paint. Effects never hide it, and the scrambled word is typed correctly in the HTML.
- **Anything that moves by itself for more than five seconds can be paused.** There is one `MotionToggle` ("Pause animations"), in the hero, not one per section: two identical buttons confuse screen-reader users. It sets `data-motion="off"` on the page; the canvas, ticker, word effect and live dot all honour it. It is not saved anywhere.
- Everything stops under reduced motion; the canvas draws one still frame.
- Loops run only while on screen and in a visible tab. Pointer effects are for a mouse; touch and pen get none of them.
- Gradients are allowed only as light (pointer glow, a fade to the next section), never as a flat decorative fill or on text.

## Rules

- Works from 360px wide and by keyboard alone. Touch targets are 44px. WCAG 2.2 AA.
- Show the real product, not a drawing of it. The home page example runs the app's own checks.
- Plain words. Say what is wrong and what to do about it.
- No rows of three matching cards, no stock photos, no gradient text.
- On dark grounds, text is white or `white/80` at the lightest, and the orange headline word is `accent` (6:1 on ink).
