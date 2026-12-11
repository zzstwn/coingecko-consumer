// SwapLight logic tests — run: node tests/test_logic.mjs
import { createRequire } from "node:module";
import assert from "node:assert";
const require = createRequire(import.meta.url);
const L = require("../logic.js");

let passed = 0;
function t(name, fn) { fn(); passed++; console.log("ok -", name); }

t("solana address detection", () => {
  assert.equal(L.isSolanaAddress("DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263"), true); // BONK mint
  assert.equal(L.isSolanaAddress("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"), true); // USDC mint
  assert.equal(L.isSolanaAddress("bonk"), false);
  assert.equal(L.isSolanaAddress("0x1151cb3d861920e07a38e03eead12c32178567f6"), false); // EVM
  assert.equal(L.isSolanaAddress(""), false);
  assert.equal(L.isSolanaAddress(null), false);
});

t("formatting", () => {
  assert.equal(L.fmtUsd(8.2e10), "$82.00B");
  assert.equal(L.fmtUsd(3.8e6), "$3.8M");
  assert.equal(L.fmtUsd(null), "—");
  assert.equal(L.fmtPct(2.44), "+2.4%");
  assert.equal(L.fmtPct(-96.8, 0), "-97%");
});

const healthy = {
  market_cap: 8.2e10, total_volume: 3.1e9, fully_diluted_valuation: 8.2e10,
  circulating_supply: 5.75e8, total_supply: 5.75e8, market_cap_rank: 5,
  price_change_percentage_24h: 2.4, ath_change_percentage: -41.2,
};
const healthyDetail = { categories: ["Smart Contract Platform"], community_score: 82,
  developer_data: { commit_count_4_weeks: 214 } };

t("healthy token gets green light", () => {
  const v = L.evaluateToken(healthy, healthyDetail);
  assert.equal(v.light, "green");
  assert.ok(v.score >= 80, "score " + v.score); // large-caps trade ~4% of mcap/day = liquidity warn
  assert.ok(v.checks.filter(c => c.status === "bad").length === 0);
});

const risky = {
  market_cap: 3.8e6, total_volume: 41000, fully_diluted_valuation: 4.2e7,
  circulating_supply: 9e8, total_supply: 1e10, market_cap_rank: 1240,
  price_change_percentage_24h: 63, ath_change_percentage: -96.8,
};
const riskyDetail = { categories: ["Meme"], community_score: 12,
  developer_data: { commit_count_4_weeks: 0 } };

t("risky micro-cap meme gets red light with explained flags", () => {
  const v = L.evaluateToken(risky, riskyDetail);
  assert.equal(v.light, "red");
  assert.ok(v.score < 45, "score " + v.score);
  const questions = v.checks.map(c => c.question);
  assert.ok(questions.includes("Can you sell it again?"));
  assert.ok(questions.includes("Is it a meme coin?"));
  assert.ok(v.checks.filter(c => c.status === "bad").length >= 4);
});

t("mid token gets yellow light", () => {
  const mid = {
    market_cap: 5e7, total_volume: 1.5e6, fully_diluted_valuation: 9e7,
    circulating_supply: 6e8, total_supply: 1e9, market_cap_rank: 320,
    price_change_percentage_24h: -24, ath_change_percentage: -85,
  };
  const v = L.evaluateToken(mid, { categories: [], community_score: 40,
    developer_data: { commit_count_4_weeks: 3 } });
  assert.equal(v.light, "yellow", "score " + v.score);
});

t("missing data degrades gracefully, never crashes", () => {
  const v = L.evaluateToken({}, null);
  assert.equal(v.light, "red");
  assert.ok(v.score >= 0 && v.score <= 100);
  assert.ok(v.checks.length >= 5);
  const v2 = L.evaluateToken(healthy, null); // no detail payload
  assert.equal(v2.light, "green");
});

t("score always clamped 0-100", () => {
  const worst = { market_cap: 1e5, total_volume: 10, fully_diluted_valuation: 1e9,
    circulating_supply: 1, total_supply: 1e9, price_change_percentage_24h: 400,
    ath_change_percentage: -99.9 };
  const v = L.evaluateToken(worst, riskyDetail);
  assert.ok(v.score >= 0);
  assert.equal(v.light, "red");
});

console.log(`\n${passed} tests passed`);
