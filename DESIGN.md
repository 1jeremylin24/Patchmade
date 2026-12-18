# Patchmade design

A club flyer on a clean page: white, one bright orange, dark ink. The home page is loud and made to be played with. The app is laid out like software people already know, with the same orange at the moments that matter: what to do next, and before and after a send.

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

Every animation answers something the visitor did, or explains a change. All of it is CSS in `app/globals.css`.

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
| `.site-header` | A thin edge appears under the sticky header once the page has moved |

Nothing loops. Nothing moves in menus, lists or anything used many times a day. Everything stops for people who ask for reduced motion, and the page must make sense without it.

## Rules

- Works from 360px wide and by keyboard alone. Touch targets are 44px. WCAG 2.2 AA.
- Show the real product, not a drawing of it. The home page example runs the app's own checks.
- Plain words. Say what is wrong and what to do about it.
- No gradients, no rows of three matching cards, no stock photos.
