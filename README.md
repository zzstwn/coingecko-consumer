# SwapLight — check a Solana token before you swap

Superteam Earn entry: **Long Tail: Consumer Apps with CoinGecko Data**
(built during the hackathon build window, December 2026).

Most people lose money on Solana long-tail tokens in the 30 seconds *before*
they swap: they can't tell a liquid, established token from a thin, locked-up
micro-cap with a dead chart. SwapLight is a consumer web app that answers that
in plain language. Paste a token name, symbol, or Solana contract (mint)
address and get a traffic light — 🟢 green / 🟡 yellow / 🔴 red — with every
check explained like a friend would, not like a trading terminal.

![Home](screenshots/01-home.png)
![Live BONK check — yellow light](screenshots/02-live-bonk.png)
![Sample risky token — red light](screenshots/03-sample-red.png)

**Live demo: https://zzstwn.github.io/coingecko-consumer/**

## Run it (30 seconds, zero dependencies)

```bash
git clone https://github.com/zzstwn/coingecko-consumer.git
cd coingecko-consumer
python3 -m http.server 8000
# open http://localhost:8000
```

That's it — vanilla HTML/CSS/JS, no build step, no framework, no backend.
It also works from any static host (GitHub Pages, Netlify, IPFS) because all
data comes from the CoinGecko API in the browser.

Try it:
- Type `bonk`, or tap a quick chip (SOL / BONK / WIF / JUP)
- Paste a Solana mint address, e.g. BONK:
  `DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263`
- No internet / rate-limited? **Offline sample demo** shows a healthy
  green-light token and a risky red-light micro-cap (clearly labelled SAMPLE)
- Deep links work: `?q=bonk` or `?q=<mint address>` auto-runs the check

## What it checks (plain-language questions)

1. **Can you sell it again?** — 24h volume vs market cap (exit liquidity)
2. **How big is it?** — market cap + rank (manipulation risk)
3. **How much supply is still locked away?** — circulating share + FDV multiple (unlock dumps)
4. **Is the price swinging wildly today?** — 24h % move
5. **How far below its best-ever price?** — ATH drawdown (dead-chart detector)
6. **Is it a meme coin?** — CoinGecko category (attention risk)
7. **Is anyone still building it?** — GitHub commits (4 weeks) + community score

Score 0–100, every deduction explained: green ≥70 · yellow ≥45 · red <45.
Unlisted contract addresses get an explicit warning instead of a blank page —
that is exactly where rug risk is highest.

## How CoinGecko API is used

CoinGecko is the core of the product — every light, score, and sentence is
derived from its data, fetched live in the browser:

- `GET /api/v3/search?query=...` — resolve a typed name/symbol to candidate
  tokens (with rank, so users can spot name-copying scams)
- `GET /api/v3/coins/solana/contract/{address}` — resolve a pasted Solana
  mint address to its CoinGecko listing
- `GET /api/v3/coins/markets?vs_currency=usd&ids=...` — price, market cap,
  24h volume, FDV, circulating/total supply, rank, ATH change, 24h change and
  range: drives checks 1–5 and the stat cards
- `GET /api/v3/coins/{id}` — `developer_data` (GitHub commits, 4 weeks),
  `community_score`, `categories` (meme detection), and `platforms.solana`
  (the mint address, linked to Solscan for verification): drives checks 6–7

Auth: **keyless by default** on the free public API. Users who hit rate limits
can paste their own free Demo/Analyst key in the UI; it is stored only in
their browser's `localStorage` and sent as the `x-cg-demo-api-key` header.
See `.env.example`. Self-hosters can also point the app at a caching proxy
with `?api=https://your-proxy.example/cg`.

## How Solana is used

SwapLight is built for the Solana consumer flow — the moment before a swap on
Jupiter/Raydium/Phantom:

- **Mint-address first**: paste the exact Solana contract address from a
  tweet, Telegram, or DEX link; SwapLight resolves it via CoinGecko's Solana
  platform endpoint (`/coins/solana/contract/{address}`) and validates the
  base58 address shape locally before calling the API
- **Anti-scam disambiguation**: name search shows market-cap rank so the real
  BONK is distinguishable from copycat tokens
- **Verify on Solscan**: every report links the canonical mint from
  CoinGecko's `platforms.solana` to Solscan, teaching users to compare the
  address they were given with the real one
- Checks target Solana retail failure modes specifically: thin DEX liquidity,
  FDV/unlock overhangs, abandoned memes far below ATH

Roadmap: Solana RPC checks (holder concentration, mint/freeze authority,
LP burn), Phantom deep-link handoff after a green light, watchlist alerts
when a held token's light changes.

## Tests

```bash
node tests/test_logic.mjs   # 7 tests: address detection, formatting,
                            # green/yellow/red verdicts, missing-data safety
```

Core scoring lives in `logic.js` as pure functions shared by the browser UI
and the Node test suite.

## Attribution & disclaimer

Data by [CoinGecko](https://www.coingecko.com). SwapLight is an educational
checklist, not financial advice. A green light means "no obvious red flags in
CoinGecko data" — it cannot see rug-pull intent, holder concentration, or
mint/freeze authority. Always verify the contract address on Solscan before
swapping.

## Demo

See `DEMO-SCRIPT.md` and `screenshots/`. Live check on 2026-12-11: BONK via
mint address → yellow light, 62/100 (established $163.9M cap and fully
circulating, but thin-ish trading, meme attention risk, 97% below ATH, no
tracked dev activity).
