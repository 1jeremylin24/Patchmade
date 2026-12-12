# Patchmade design

A club flyer on a clean page: white, one strong orange, dark ink. The home page is loud. The app is quiet and looks like software people already know.

Colors, fonts and easing are tokens in `app/globals.css`. Use the tokens, never raw values.

## Color

| Token | Use |
| --- | --- |
| `accent` `#c2410c` | Brand orange: main button, current page in the menu, the home page band. White text on it is 5.2:1 |
| `accent-ink` `#9a3412` | Links, and orange buttons on hover |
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

A P with a check mark cut out of it, in `components/logo.tsx`. It takes the color of the text around it: orange on white, white on orange. Don't outline, tilt or add effects to it. `app/icon.svg`, `favicon.ico` and `apple-icon.png` use the same shape.

## Shape and motion

- Corners: 6px on controls, 12px on panels. Dividers rather than boxes around everything. The one shadow is under the home page example.
- Dashed lines are the flyer's tear-off tabs. They belong to the home page only.
- Motion is short and only confirms an action, such as the highlighter wiping away when a mistake is fixed. It turns off for people who ask for reduced motion.

## Rules

- Works from 360px wide and by keyboard alone. Touch targets are 44px. WCAG 2.2 AA.
- Show the real product, not a drawing of it. The home page example runs the app's own checks.
- Plain words. Say what is wrong and what to do about it.
- No gradients, no rows of three matching cards, no stock photos.
