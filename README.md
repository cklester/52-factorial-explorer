# 52! Deck Permutation Explorer

Every time you thoroughly shuffle a standard 52-card deck, you are almost certainly creating an arrangement of cards that has **never existed before in the history of the universe**.

This lightweight, zero-build web app lets you explore the astronomical scale of **52 factorial (52!)** by mapping any integer from `0` to `52! − 1` directly to its exact, unique deck ordering—and tracks whether anyone else on the site has ever seen that exact configuration.

## Mind-Bending Numbers

* **Total Permutations (52!):** `80,658,175,170,943,878,571,660,636,856,403,766,975,289,505,440,883,277,824,000,000,000` (~8.07 × 10⁶⁷)
* **Impossible to Store:** Representing a single deck takes ~226 bits (29 bytes). Storing every possible deck would require **~2.34 × 10⁶⁹ bytes**—far exceeding the ~10⁸⁰ atoms in the observable universe if every atom were a storage drive.
* **Unseen in Physical Reality:** Even if all ~100 billion humans who have ever lived shuffled a deck once every second since the Big Bang (13.8 billion years ago), humanity would have produced only **~4.35 × 10²⁸ shuffles**—less than 0.0000000000000000000000000000000000001% of all combinations.

## Features

* **Factoradic (Lehmer Code) Mapping:** Treats any integer seed up to 68 digits as an exact coordinate in the factorial number system (`0!` through `51!`) to reconstruct its 52-card sequence on the fly using JavaScript `BigInt`.
* **Unbiased 226-Bit Randomness:** Uses `crypto.getRandomValues()` with rejection sampling across 232 bits so every single one of the 52! decks has an equal probability of appearing.
* **Global View Tracking:** A Cloudflare Pages Function backed by Workers KV records only the seeds visitors actually view, letting you know if you are the first person on the site to discover that sequence.
* **Human-Only Rate Limiting:** Enforces a strict **1 lookup per 10 seconds per IP** cooldown via Cloudflare's native Rate Limiting binding (plus `localStorage` deduplication) to prevent bot spam while keeping local card previews instant.
* **Shareable URLs & Hardware Deep Dive:** Syncs seeds to the URL hash (`#seed=...`) for direct sharing and includes a dedicated `storage.html` page breaking down the information theory and physical limits of storing 52!.

## Project Structure

```text
├── index.html              # Interactive 52! deck generator & scale overview
├── storage.html            # Deep-dive article on why storing 52! is impossible
├── style.css               # Shared dark-mode styles and navigation bar
├── app.js                  # Factoradic BigInt math, presets, and API client
├── wrangler.toml           # Cloudflare Pages, KV, and rate-limiter config
└── functions/
    └── api/
        └── track.js        # Serverless view counter and validation endpoint
```

## Local Development (Windows / macOS / Linux)

1. Ensure [Node.js](https://nodejs.org) is installed.
2. Run Cloudflare's local Pages emulator from the project root:
   ```bash
   npx wrangler pages dev . --kv DECK_VIEWS
   ```
3. Open `http://localhost:8788` in your browser.

## Deploying to Cloudflare Pages

1. Push this repository to GitHub.
2. In the **Cloudflare Dashboard**, go to **Storage & Databases → KV** and create a namespace named `deck-views`.
3. Paste your KV Namespace ID into `wrangler.toml` under `[[kv_namespaces]]`.
4. Go to **Compute (Workers & Pages) → Create → Pages → Connect to Git**, select your repository, leave the build command blank, and set the build output directory to `/`.
