# Credit Card Perk Patrol

A personal tracker for credit card benefits. Add any number of cards, check off each credit as you use it, and let the app reset everything on schedule (monthly, quarterly, every six months, yearly, by card anniversary, or every four years).

## Features

- Preloaded cards: Amex Platinum, Amex Gold, Chase Sapphire Reserve, Capital One Venture X, Frontier Airlines World Mastercard
- Custom cards and benefits, with card colors
- Color-coded expiry warnings ("Use now" and "Soon") and an Expiring filter
- Calendar reminders: download a .ics file of repeating reminders before each credit resets
- Totals for credits captured this year versus annual fees

## Running it

It's a single `index.html` with no build step. Open it in a browser, or serve it with GitHub Pages.

On GitHub Pages, cards are saved in each visitor's browser. Find benefits works here after a one-time setup: tap **Set up Find benefits** in the app, which walks you through putting `worker.js` on a free Cloudflare Worker with your own Claude API key. The version hosted in Claude also syncs across devices, looks up benefits for any card with a web search, and sends push reminders.

Benefit lists were checked in December 2026. Issuers change credits often, so use Edit to adjust any card.
