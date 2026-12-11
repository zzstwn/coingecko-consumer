# Superteam submission fields — Long Tail: Consumer Apps with CoinGecko Data

Listing: https://superteam.fun/earn/listing/long-tail-consumer-apps-with-coingecko-data/
Deadline: 15 Dec 2026 23:59 UTC

## Project name
SwapLight — check a Solana token before you swap

## One-liner
Paste a Solana token name or mint address, get a plain-language traffic-light
safety check (green/yellow/red) powered live by CoinGecko data.

## Description
Most retail losses on Solana long-tail tokens happen in the 30 seconds before
a swap: a mint address drops in Telegram, the chart is pumping, and a
first-time buyer cannot tell a liquid established token from a thin, locked-up
micro-cap with a dead chart. SwapLight is a consumer web app that answers that
moment in plain language. Paste a name, symbol, or exact Solana contract
address and get a traffic light with a 0–100 safety score where every point is
explained: Can you sell it again? How big is it? How much supply is still
locked away? Is the price swinging wildly today? How far below its best-ever
price? Is it a meme coin? Is anyone still building it? Name search shows
market-cap rank to expose copycat tokens, every report links the canonical
mint to Solscan for verification, and unlisted addresses get an explicit rug-risk
warning instead of a blank page. Zero-dependency static app (vanilla
HTML/CSS/JS), keyless on CoinGecko's free API with optional user API key,
offline labelled sample demo, 7 passing logic tests.

## How CoinGecko API is used
CoinGecko is the core: /search resolves names (with rank for anti-copycat),
/coins/solana/contract/{address} resolves pasted Solana mints,
/coins/markets drives liquidity/size/locked-supply/volatility/ATH checks,
/coins/{id} drives meme detection, developer activity, community score, and
the Solscan mint link. Keyless by default; optional user key sent as
x-cg-demo-api-key from browser localStorage only.

## How Solana is used
Built for the pre-swap moment on Solana: mint-address-first paste flow with
base58 validation, CoinGecko Solana platform contract lookup, anti-scam ranked
search, and Solscan verification of the canonical mint on every report. Checks
target Solana retail failure modes: thin DEX liquidity, FDV/unlock overhangs,
abandoned memes far below ATH.

## Links
- Live demo: https://zzstwn.github.io/coingecko-consumer/
- Repo: https://github.com/zzstwn/coingecko-consumer
- Demo video: <upload swaplight-demo.mp4 to YouTube/Loom, paste link here>
- Run locally: python3 -m http.server 8000 → http://localhost:8000

## Anything else
Built during the hackathon window. Distinct project from my AI Agents track
entry (LongTail Sentinel, a CLI due-diligence agent) — SwapLight is the
consumer-facing web experience. Educational tool, not financial advice;
attribution "Data by CoinGecko" in-app and in README.
