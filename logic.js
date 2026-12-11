// SwapLight core logic — pure functions, no DOM, no network.
// Loaded by index.html in the browser and by tests/test_logic.mjs in Node.
// Every check answers one plain-language question a first-time buyer asks
// before swapping into a Solana token. All inputs come from CoinGecko.

(function (root) {
  "use strict";

  // Solana mint addresses are base58 (no 0, O, I, l), typically 32-44 chars.
  var BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

  function isSolanaAddress(text) {
    return typeof text === "string" && BASE58.test(text.trim());
  }

  function fmtUsd(n) {
    if (n === null || n === undefined || !isFinite(n)) return "—";
    if (Math.abs(n) >= 1e9) return "$" + (n / 1e9).toFixed(2) + "B";
    if (Math.abs(n) >= 1e6) return "$" + (n / 1e6).toFixed(1) + "M";
    if (Math.abs(n) >= 1e3) return "$" + (n / 1e3).toFixed(1) + "K";
    if (Math.abs(n) >= 1) return "$" + n.toFixed(2);
    return "$" + n.toPrecision(3);
  }

  function fmtPct(n, digits) {
    if (n === null || n === undefined || !isFinite(n)) return "—";
    var d = digits === undefined ? 1 : digits;
    return (n > 0 ? "+" : "") + n.toFixed(d) + "%";
  }

  // market: one item from GET /coins/markets
  // detail: GET /coins/{id} payload (optional; health checks skipped without it)
  // Returns { score, light, headline, checks[] } where each check is
  // { question, answer, status: "good"|"warn"|"bad"|"unknown", detail }
  function evaluateToken(market, detail) {
    var checks = [];
    var score = 100;

    function add(question, answer, status, detailText, penalty) {
      checks.push({ question: question, answer: answer, status: status, detail: detailText });
      score -= penalty;
    }

    var mcap = market.market_cap || 0;
    var vol = market.total_volume || 0;
    var fdv = market.fully_diluted_valuation || null;
    var circ = market.circulating_supply || null;
    var total = market.total_supply || null;
    var rank = market.market_cap_rank || null;
    var change24 = market.price_change_percentage_24h;
    var athChange = market.ath_change_percentage;

    // 1. Liquidity — the #1 way retail gets trapped in long-tail tokens.
    var liqRatio = mcap > 0 ? vol / mcap : 0;
    if (mcap <= 0) {
      add("Can you sell it again?", "No market data", "bad",
        "CoinGecko has no market cap for this token — assume you may not be able to exit.", 30);
    } else if (liqRatio >= 0.1) {
      add("Can you sell it again?", "Yes — healthy trading", "good",
        fmtUsd(vol) + " traded in 24h against a " + fmtUsd(mcap) + " market cap. Exits look easy.", 0);
    } else if (liqRatio >= 0.02) {
      add("Can you sell it again?", "Probably, but thin", "warn",
        "Only " + fmtUsd(vol) + " traded in 24h (" + (liqRatio * 100).toFixed(1) +
        "% of market cap). Bigger sells may move the price against you.", 12);
    } else {
      add("Can you sell it again?", "Risky — very thin trading", "bad",
        "Just " + fmtUsd(vol) + " traded in 24h (" + (liqRatio * 100).toFixed(2) +
        "% of market cap). You might get stuck holding it.", 28);
    }

    // 2. Size — tiny tokens are easy to manipulate.
    if (mcap >= 1e8) {
      add("How big is it?", "Established (" + fmtUsd(mcap) + ")", "good",
        "Rank #" + (rank || "—") + " by market cap. Hard for one wallet to push around.", 0);
    } else if (mcap >= 1e7) {
      add("How big is it?", "Small (" + fmtUsd(mcap) + ")", "warn",
        "Rank #" + (rank || "—") + ". Small caps swing hard and are easier to manipulate.", 10);
    } else if (mcap > 0) {
      add("How big is it?", "Tiny (" + fmtUsd(mcap) + ")", "bad",
        "Micro-cap territory. A single buyer or seller can move this price a lot.", 20);
    } else {
      add("How big is it?", "Unknown size", "bad", "No market cap reported.", 15);
    }

    // 3. Locked / unreleased supply — future unlocks can dump on you.
    var circShare = circ && total ? circ / total : null;
    var fdvMultiple = fdv && mcap ? fdv / mcap : null;
    if (circShare !== null) {
      var pctOut = Math.round(circShare * 100);
      if (circShare >= 0.8) {
        add("How much supply is still locked away?", "Almost none — " + pctOut + "% already out", "good",
          "Most tokens already circulate, so unlock dumps are unlikely.", 0);
      } else if (circShare >= 0.5) {
        add("How much supply is still locked away?", "A fair amount — only " + pctOut + "% out", "warn",
          "The rest can unlock over time and pressure the price" +
          (fdvMultiple ? " (fully diluted value is " + fdvMultiple.toFixed(1) + "× today's market cap)." : "."), 10);
      } else {
        add("How much supply is still locked away?", "Most of it — only " + pctOut + "% out", "bad",
          "Early holders/insiders likely control the unreleased majority" +
          (fdvMultiple ? "; fully diluted value is " + fdvMultiple.toFixed(1) + "× today's market cap." : "."), 20);
      }
    } else if (fdvMultiple !== null && fdvMultiple > 3) {
      add("How much supply is still locked away?", "A lot — FDV is " + fdvMultiple.toFixed(1) + "× market cap", "bad",
        "Supply data is incomplete, but the valuation gap signals heavy future dilution.", 16);
    } else {
      add("How much supply is still locked away?", "Not reported", "unknown",
        "CoinGecko does not publish full supply data for this token. Treat that as a yellow flag by itself.", 6);
    }

    // 4. Today's price action — chasing a vertical candle or catching a knife.
    if (change24 === null || change24 === undefined) {
      add("Is the price swinging wildly today?", "No data", "unknown", "No 24h price change reported.", 4);
    } else if (Math.abs(change24) >= 50) {
      add("Is the price swinging wildly today?", "Yes — " + fmtPct(change24) + " in 24h", "bad",
        "Extreme moves usually mean hype or a dump in progress. Waiting costs nothing.", 16);
    } else if (Math.abs(change24) >= 20) {
      add("Is the price swinging wildly today?", "Quite a bit — " + fmtPct(change24) + " in 24h", "warn",
        "A 20%+ daily move is normal for small tokens but painful if you buy the top.", 8);
    } else {
      add("Is the price swinging wildly today?", "No — " + fmtPct(change24) + " in 24h", "good",
        "Price action today is within a normal range.", 0);
    }

    // 5. Distance from all-time high — dead-token detector.
    if (athChange === null || athChange === undefined) {
      add("How far below its best-ever price?", "No data", "unknown", "No all-time-high data reported.", 4);
    } else if (athChange <= -95) {
      add("How far below its best-ever price?", Math.abs(athChange).toFixed(0) + "% below — near-dead chart", "bad",
        "Tokens down 95%+ from their peak rarely recover; earlier buyers are exit liquidity hunters.", 14);
    } else if (athChange <= -80) {
      add("How far below its best-ever price?", Math.abs(athChange).toFixed(0) + "% below", "warn",
        "Deep drawdown. Could be a bargain or a slow rug — the other checks matter more.", 7);
    } else {
      add("How far below its best-ever price?", Math.abs(athChange).toFixed(0) + "% below", "good",
        "Not in dead-chart territory.", 0);
    }

    // 6. Is anyone still building / does anyone care? (needs detail payload)
    if (detail) {
      var dev = detail.developer_data || {};
      var commits = dev.commit_count_4_weeks;
      var community = detail.community_score;
      var categories = detail.categories || [];
      var isMeme = categories.some(function (c) { return /meme/i.test(c || ""); });
      if (isMeme) {
        add("Is it a meme coin?", "Yes — buy the joke, not a product", "warn",
          "Meme tokens trade on attention. When attention leaves, liquidity usually leaves with it.", 6);
      }
      if (commits === null || commits === undefined) {
        add("Is anyone still building it?", "No public code activity found", "warn",
          "CoinGecko tracks no GitHub activity for this project.", 6);
      } else if (commits >= 10) {
        add("Is anyone still building it?", "Yes — " + commits + " code commits in 4 weeks", "good",
          "Developers are actively shipping." +
          (community !== null && community !== undefined ? " Community score " + community.toFixed(0) + "/100." : ""), 0);
      } else if (commits > 0) {
        add("Is anyone still building it?", "Barely — " + commits + " commits in 4 weeks", "warn",
          "Development looks slow or winding down.", 6);
      } else {
        add("Is anyone still building it?", "No commits in 4 weeks", "bad",
          "No tracked development activity. Abandoned projects rarely recover.", 12);
      }
    }

    score = Math.max(0, Math.min(100, Math.round(score)));
    var light, headline;
    if (score >= 70) {
      light = "green";
      headline = "Green light — no major red flags found";
    } else if (score >= 45) {
      light = "yellow";
      headline = "Yellow light — swap with care, small size";
    } else {
      light = "red";
      headline = "Red light — think twice before swapping";
    }

    return { score: score, light: light, headline: headline, checks: checks };
  }

  var api = {
    isSolanaAddress: isSolanaAddress,
    fmtUsd: fmtUsd,
    fmtPct: fmtPct,
    evaluateToken: evaluateToken,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SwapLightLogic = api;
})(typeof window !== "undefined" ? window : globalThis);
