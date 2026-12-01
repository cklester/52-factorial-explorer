# 52! Deck Permutation Explorer

Every time you thoroughly shuffle a standard 52-card deck, you are almost certainly creating an arrangement of cards that has **never existed before in the history of the universe**.

This lightweight web app lets you explore the astronomical scale of **52 factorial (52!)** by mapping any integer from `0` to `52! − 1` directly to its exact, unique deck ordering.

## Mind-Bending Numbers

* **Total Permutations (52!):** `80,658,175,170,943,878,571,660,636,856,403,766,975,289,505,440,883,277,824,000,000,000` (~8.07 × 10⁶⁷)
* **Impossible to Store:** Representing a single deck takes ~226 bits (29 bytes). Storing every possible deck would require **~2.34 × 10⁶⁹ bytes**—far exceeding the ~10⁸⁰ atoms in the observable universe if every atom were a storage drive.
* **Unseen in Physical Reality:** Even if all ~100 billion humans who have ever lived shuffled a deck once every second since the Big Bang (13.8 billion years ago), humanity would have produced only **~4.35 × 10²⁸ shuffles**—less than 0.0000000000000000000000000000000000001% of all combinations.

## How It Works

1. **Factoradic (Lehmer Code) Mapping:** Instead of storing decks, the app treats your integer seed as a 68-digit address in the factorial number system (`0!` through `51!`) and deterministically reconstructs that exact card order on the fly using JavaScript `BigInt`.
2. **Unbiased 226-Bit Randomness:** Standard `Math.random()` only provides 53 bits of entropy and can never reach 99.9999% of possible decks. This app uses `crypto.getRandomValues()` with rejection sampling so every one of the 52! decks has an exact equal probability of appearing.
3. **Sparse Global Tracking:** A Cloudflare Pages Function backed by Workers KV records only the seeds visitors actually view, letting you know if you are the first person on the site to discover that sequence (rate-limited to 1 lookup per 10 seconds per IP).

## Project Structure

```text
├── index.html              # UI, styles, and scale statistics
├── app.js                  # Factoradic BigInt math and API client
├── wrangler.toml           # Cloudflare KV and rate-limiter bindings
└── functions/
    └── api/
        └── track.js        # Serverless view counter endpoint
```

## Deploying to Cloudflare Pages

1. Fork or push this repository to GitHub.
2. In the **Cloudflare Dashboard**, go to **Storage & Databases → KV** and create a namespace named `deck-views`.
3. Copy your KV Namespace ID into `wrangler.toml`.
4. Go to **Compute (Workers & Pages) → Create → Pages → Connect to Git**, select your repo, and deploy with `/` as the build output directory.

To test locally on Windows:
```bash
npx wrangler pages dev . --kv DECK_VIEWS
```
