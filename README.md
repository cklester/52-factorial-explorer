# SoManyDecks.com — How many orders can a deck of cards be in?

**Live site:** [https://somanydecks.com](https://somanydecks.com)

A standard 52-card deck can be put in **52!** (52 factorial) different orders: about 8.07 × 10⁶⁷. That's so many that a well-shuffled deck is almost certainly in an order nobody has ever held.

**SoManyDecks.com** is a small, zero-build web app for exploring that number. Every possible deck has its own number from `0` to `52! − 1`, and the site works out the cards from the number on the spot. Nothing is stored except which decks visitors have looked at, so the site can tell you whether anyone here has seen your deck before.

## The numbers

* **Possible orders (52!):** `80,658,175,170,943,878,571,660,636,856,403,766,975,289,505,440,883,277,824,000,000,000` (~8.07 × 10⁶⁷).
* **Small decks get big fast:** with just 14 cards, every person alive today (~8 billion) could be handed about 11 different orders each, with no two people sharing one.
* **Too many to store with anything we can build:** one deck takes at least 226 bits (29 bytes), so all of them would take ~2.34 × 10⁶⁹ bytes. At one bit per atom that's the atoms of ~10²⁰ Earths; built from today's SSDs, the drives would outweigh all the ordinary matter in the observable universe. Physics alone doesn't forbid it, though: given until the heat death of the universe and machines at the theoretical limits, it would be possible.
* **Never all seen:** if all ~100 billion people who have ever lived had shuffled once a second since the Big Bang, that's ~4.35 × 10²⁸ shuffles, less than a trillionth of a trillionth of a trillionth of all possible orders.

## Pages

| Page | What it does |
| --- | --- |
| **Shuffle** (`index.html`) | Shows the deck for any number, or a random one. Famous numbers to try (0, the age of the universe in seconds, atoms in the Earth, 52! − 1), a counter of different decks seen on the site with an "at this rate" estimate, and a **small-deck explorer** (1–52 cards) that shows n!, why each card multiplies the count, and every order for small decks. |
| **How it works** (`how.html`) | Step by step: how a number turns into a deck. A 4-card walkthrough you can change, why dividing by factorials works, and a 52-step table for any deck number. |
| **Shuffle lab** (`lab.html`) | Riffle shuffles with a sloppiness slider, from perfect faro shuffles (8 bring the deck back to its starting order) to ordinary hands (about 7 to mix it). Includes a color-stripe history, rising-sequence and neighbor meters, and the Bayer–Diaconis results. |
| **Find your number** (`reverse.html`) | Deal a real shuffled deck (or build a pattern) card by card, with drag-to-reorder, and get its 68-digit number. Optional flag for decks dealt from real shuffles. |
| **Why not store them?** (`storage.html`) | Information theory and hardware limits for storing every deck, plus what physics alone would allow. |
| **More huge spaces** (`innumerables.html`) | Other spaces too big to store but easy to address, like the Library of Babel and every Bitcoin private key. |

## How it works

* **Number to deck:** the number is read in the factorial number system (place values `51!` down to `0!`), and each digit picks one of the cards still left (the Lehmer code). Uses JavaScript `BigInt`, so all 68 digits are exact.
* **Unbiased random decks:** `crypto.getRandomValues()` draws 232 bits, with rejection sampling, so every one of the 52! decks is equally likely.
* **View counter:** a Cloudflare Worker (`worker.js`) backed by Workers KV records only the decks visitors actually look at, reports whether you're the first, and keeps a running total of different decks seen.
* **Rate limiting:** a 2-second cooldown between lookups in the page, plus Cloudflare's Rate Limiting binding (5 lookups per 10 seconds per IP) and `localStorage` deduplication. Local previews while typing stay instant.
* **Themes and tooltips:** light and dark themes with a toggle in the nav (`theme.js`, follows the system setting until changed), and styled tooltips that also work with the keyboard (`tooltip.js`).
* **Shareable links:** `index.html#seed=…` opens a specific deck; `how.html?seed=…` shows its steps.

## Local development

1. Install [Node.js](https://nodejs.org).
2. Run Cloudflare's local Worker emulator from the project root:
   ```bash
   npx wrangler dev
   ```
3. Open the local URL printed in your terminal (usually `http://localhost:8787`).

## Deployment

This repository deploys automatically to **Cloudflare Workers (with Static Assets)** on every push to `main`:

1. Create a Workers KV namespace named `deck-views` in the Cloudflare Dashboard and add its ID to `wrangler.toml`.
2. Connect the GitHub repository in **Cloudflare Dashboard → Workers & Pages → Create application**, using `npx wrangler deploy` as the deploy command.

## License

The code is under the [MIT License](LICENSE). The site's written content and images are under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): reuse them however you like, as long as you credit SoManyDecks.com. See [LICENSE](LICENSE) and [LICENSE-CONTENT](LICENSE-CONTENT) for details.
