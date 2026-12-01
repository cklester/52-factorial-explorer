# SoManyDecks.com — 52! Deck Permutation Explorer

**Live Site:** [https://somanydecks.com](https://somanydecks.com)

Every time you thoroughly shuffle a standard 52-card deck, you are almost certainly creating an arrangement of cards that has **never existed before in the history of the universe**.

**SoManyDecks.com** is a lightweight, zero-build web app that lets you explore the astronomical scale of **52 factorial (52!)** by mapping any integer from `0` to `52! − 1` directly to its exact, unique deck ordering—and tracks whether anyone else on the site has ever seen that exact configuration.

## Mind-Bending Numbers

* **Total Permutations (52!):** `80,658,175,170,943,878,571,660,636,856,403,766,975,289,505,440,883,277,824,000,000,000` (~8.07 × 10⁶⁷)
* **Impossible to Store:** Representing a single deck takes ~226 bits (29 bytes). Storing every possible deck would require **~2.34 × 10⁶⁹ bytes**—even at one bit per atom, that's the atoms of ~10²⁰ Earths, and built from today's SSDs the drives would outweigh all the ordinary matter in the observable universe.
* **Unseen in Physical Reality:** Even if all ~100 billion humans who have ever lived shuffled a deck once every second since the Big Bang (13.8 billion years ago), humanity would have produced only **~4.35 × 10²⁸ shuffles**—less than 0.0000000000000000000000000000000000001% of all combinations.

## Features

* **Factoradic (Lehmer Code) Mapping:** Treats any integer seed up to 68 digits as an exact coordinate in the factorial number system (`0!` through `51!`) to reconstruct its 52-card sequence on the fly using JavaScript `BigInt`.
* **Reverse Lookup (`reverse.html`):** Build a custom pattern or deal out a physical shuffled deck card-by-card—complete with toggle-to-remove and drag-and-drop reordering—to calculate its exact 68-digit seed via the inverse Lehmer code, with an optional self-reported flag for real physical shuffles.
* **Unbiased 226-Bit Randomness:** Uses `crypto.getRandomValues()` with rejection sampling across 232 bits so every single one of the 52! decks has an equal probability of appearing.
* **Global View & Discovery Counter:** A Cloudflare Worker backed by Workers KV records only the seeds visitors actually view, letting you know if you are the first person on the site to discover that sequence while updating a live total of unique decks discovered.
* **Human-Only Rate Limiting:** Enforces a **2-second cooldown** between lookups: the client disables all deck buttons with a countdown, and Cloudflare's native Rate Limiting binding caps each IP at 5 lookups per 10 seconds (plus `localStorage` deduplication) to prevent bot spam while keeping local card previews instant.
* **Multi-Page Deep Dives:** Includes companion articles on the hardware physics of storing 52! (`storage.html`) and other deterministic explorers (`innumerables.html`), plus shareable `#seed=...` URLs.

## Local Development

1. Ensure [Node.js](https://nodejs.org) is installed.
2. Run Cloudflare's local Worker emulator from the project root:
   ```bash
   npx wrangler dev
   ```
3. Open the local URL printed in your terminal (typically `http://localhost:8787`).

## Deployment

This repository deploys automatically to **Cloudflare Workers (with Static Assets)** on every push to `main`:

1. Create a Workers KV namespace named `deck-views` in the Cloudflare Dashboard and add its ID to `wrangler.toml`.
2. Connect the GitHub repository in **Cloudflare Dashboard → Workers & Pages → Create application** using `npx wrangler deploy` as the deploy command.
