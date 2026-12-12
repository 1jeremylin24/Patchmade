# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

First audience: small clubs, community groups and nonprofits where several people share the email work and nobody does it full time. This is a working choice, to be tested with real groups later, so keep the product usable by any small organization.

Their job: send a newsletter, invitation or reminder to a list kept in a spreadsheet, without embarrassing the group.

## Product Purpose

Patchmade helps a small organization email its contacts and catch mistakes before anything goes out. Success is a first-time user sending a correct email to the right people without help. It is a class demo now and is meant to become a real service later.

## Positioning

It shows what is wrong before you send: which spreadsheet rows can't be used and why, who will and won't get the email, and what in the message needs fixing. Every send then waits five minutes so it can be undone. No single feature is unique; the combination and the plain language are the point.

## Operating Context

Contacts arrive as messy CSV exports. The person sending is often a volunteer, on a laptop or phone, in the evening, between other things. Work is occasional, so they forget how the tool works between sends.

## Capabilities and Constraints

- Works: guest demo, contacts and lists, CSV import with explanations, block-based templates with preview and checks, campaigns with a pre-send check, undo and stop, simulated reports, public unsubscribe page.
- **It cannot send email.** Sending is simulated, and every surface must say so.
- Demo workspaces only accept example.com, example.org and example.net addresses.
- No open rates, no AI writing, no bought lists.
- Next.js 16, React 19, Tailwind 4, Cloudflare Workers. Static marketing pages.
- Undecided: pricing.

## Brand Commitments

- Name: Patchmade, written lowercase in the logo.
- Voice: plain, short, specific. No hype, no jargon, no em dashes, no emojis.
- The look is described in DESIGN.md.

## Evidence on Hand

- The working product itself, with an invented workspace (Riverside Community Garden) and invented contacts.
- Sample files in `public/samples/`.
- No customers, testimonials, usage figures or press. Never invent them.

## Product Principles

1. Show the problem before the send, not after.
2. Say what is true today. Planned features are labelled as planned.
3. Suggest, never silently change.
4. Someone who unsubscribed stays off, whatever happens next.
5. A person who uses this twice a year should not need to relearn it.

## Accessibility & Inclusion

WCAG 2.2 AA for the app, the site and the emails it makes. Works from 360px wide, by keyboard alone, and with reduced motion.
