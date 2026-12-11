// SwapLight UI + CoinGecko API client.
// Keyless by default (free public API); an optional user-supplied
// COINGECKO_API_KEY is kept in localStorage and sent as x-cg-demo-api-key.
(function () {
  "use strict";
  var L = window.SwapLightLogic;
  // Default: CoinGecko public API directly. Self-hosters can point SwapLight
  // at their own caching/rate-limit proxy with ?api=https://proxy.example/cg
  var params = new URLSearchParams(location.search);
  var API = params.get("api") || "https://api.coingecko.com/api/v3";
  var $ = function (id) { return document.getElementById(id); };

  function apiKey() {
    try { return localStorage.getItem("swaplight_cg_key") || ""; } catch (e) { return ""; }
  }

  function cgFetch(path) {
    var headers = {};
    var key = apiKey();
    if (key) headers["x-cg-demo-api-key"] = key;
    return fetch(API + path, { headers: headers }).then(function (res) {
      if (res.status === 429) {
        throw new Error("CoinGecko rate limit hit (free tier). Wait a minute, add your own API key below, or try the offline sample demo.");
      }
      if (res.status === 404) throw new Error("Not found on CoinGecko. Check the name or contract address.");
      if (!res.ok) throw new Error("CoinGecko API error (HTTP " + res.status + "). Try again shortly.");
      return res.json();
    });
  }

  function setStatus(msg) { $("status").textContent = msg || ""; }
  function busy(on) { $("check").disabled = on; $("check").textContent = on ? "Checking…" : "Check token"; }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // Full check for a CoinGecko coin id: markets row + detail payload.
  function checkById(id) {
    busy(true); setStatus("Fetching live CoinGecko data for " + id + "…");
    $("results").hidden = true;
    var marketP = cgFetch("/coins/markets?vs_currency=usd&ids=" + encodeURIComponent(id));
    var detailP = cgFetch("/coins/" + encodeURIComponent(id) +
      "?localization=false&tickers=false&market_data=false&community_data=true&developer_data=true")
      .catch(function () { return null; }); // health checks are optional
    return Promise.all([marketP, detailP]).then(function (pair) {
      var market = pair[0] && pair[0][0];
      if (!market) throw new Error("No market data returned for " + id + ".");
      render(market, pair[1], false);
      setStatus("");
    }).catch(function (e) { setStatus(e.message); })
      .finally(function () { busy(false); });
  }

  // Paste-a-mint-address flow: resolve the Solana contract on CoinGecko first.
  function checkBySolanaAddress(addr) {
    busy(true); setStatus("Looking up Solana contract " + addr.slice(0, 6) + "…" + addr.slice(-4) + " on CoinGecko…");
    return cgFetch("/coins/solana/contract/" + encodeURIComponent(addr))
      .then(function (coin) { return checkById(coin.id); })
      .catch(function (e) {
        setStatus("That address is not listed on CoinGecko as a Solana token (" + e.message +
          ") Unlisted tokens are exactly where rug risk is highest — verify on Solscan before swapping.");
        busy(false);
      });
  }

  function searchByName(query) {
    busy(true); setStatus("Searching CoinGecko for “" + query + "”…");
    return cgFetch("/search?query=" + encodeURIComponent(query)).then(function (data) {
      var coins = (data.coins || []).slice(0, 8);
      if (!coins.length) { setStatus("No tokens match “" + query + "”. Try the contract address instead."); return; }
      if (coins.length === 1) return checkById(coins[0].id);
      var box = $("results");
      box.innerHTML = coins.map(function (c) {
        return '<button type="button" class="result" data-id="' + esc(c.id) + '">' +
          (c.thumb ? '<img src="' + esc(c.thumb) + '" alt="" width="28" height="28">' : "") +
          "<span><strong>" + esc(c.name) + "</strong> (" + esc((c.symbol || "").toUpperCase()) + ")</span>" +
          '<span class="rank">' + (c.market_cap_rank ? "#" + c.market_cap_rank : "unranked") + "</span></button>";
      }).join("");
      box.hidden = false;
      setStatus("Multiple matches — pick the right one (scammers copy names; check the rank).");
      Array.prototype.forEach.call(box.querySelectorAll(".result"), function (btn) {
        btn.addEventListener("click", function () { checkById(btn.getAttribute("data-id")); });
      });
    }).catch(function (e) { setStatus(e.message); })
      .finally(function () { busy(false); });
  }

  function run() {
    var q = $("query").value.trim();
    if (!q) { setStatus("Type a token name or paste a Solana contract address first."); return; }
    if (L.isSolanaAddress(q)) checkBySolanaAddress(q);
    else searchByName(q);
  }

  function render(market, detail, isSample) {
    var verdict = L.evaluateToken(market, detail);
    $("report").hidden = false;
    var img = $("token-img");
    img.onerror = function () { img.hidden = true; };
    if (market.image) { img.src = market.image; img.hidden = false; } else img.hidden = true;
    $("token-name").textContent = market.name + " (" + (market.symbol || "").toUpperCase() + ")";
    $("token-sub").textContent =
      (isSample ? "SAMPLE DATA — illustrative only · " : "Live CoinGecko data · ") +
      "Price " + L.fmtUsd(market.current_price) + " · 24h " + L.fmtPct(market.price_change_percentage_24h) +
      (market.market_cap_rank ? " · Rank #" + market.market_cap_rank : "");
    ["red", "yellow", "green"].forEach(function (c) {
      $("lamp-" + c).classList.toggle("on", verdict.light === c);
    });
    var head = $("headline");
    head.textContent = verdict.headline;
    head.className = "headline " + verdict.light;
    $("score-line").textContent = "Safety score " + verdict.score + "/100 — every point below is explained, no black box.";

    $("checks").innerHTML = verdict.checks.map(function (c) {
      var icon = c.status === "good" ? "✓" : c.status === "warn" ? "!" : c.status === "bad" ? "✕" : "?";
      return '<div class="check ' + c.status + '"><span class="q">' + icon + " " + esc(c.question) + "</span>" +
        '<span class="a">' + esc(c.answer) + '</span><p class="d">' + esc(c.detail) + "</p></div>";
    }).join("");

    var stats = [
      ["Market cap", L.fmtUsd(market.market_cap)],
      ["24h volume", L.fmtUsd(market.total_volume)],
      ["Fully diluted", L.fmtUsd(market.fully_diluted_valuation)],
      ["24h range", L.fmtUsd(market.low_24h) + " – " + L.fmtUsd(market.high_24h)],
      ["From all-time high", L.fmtPct(market.ath_change_percentage, 0)],
    ];
    $("stats").innerHTML = stats.map(function (s) {
      return '<div class="stat"><div class="k">' + esc(s[0]) + '</div><div class="v">' + esc(s[1]) + "</div></div>";
    }).join("");

    var links = [];
    if (!isSample) {
      links.push('<a href="https://www.coingecko.com/en/coins/' + esc(market.id) + '" target="_blank" rel="noopener">View on CoinGecko</a>');
    }
    var mint = detail && detail.platforms && detail.platforms.solana;
    if (mint && L.isSolanaAddress(mint)) {
      links.push('<a href="https://solscan.io/token/' + esc(mint) + '" target="_blank" rel="noopener">Verify mint on Solscan: ' +
        esc(mint.slice(0, 6)) + "…" + esc(mint.slice(-4)) + "</a>");
    }
    $("links").innerHTML = links.join("");
    $("report").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // Sample demo cycles healthy -> risky so both lights can be seen offline.
  var sampleIdx = 0;
  $("demo").addEventListener("click", function () {
    var s = window.SwapLightSamples[sampleIdx % window.SwapLightSamples.length];
    sampleIdx += 1;
    setStatus(s.label + " (click again for the other sample)");
    render(s.market, s.detail, true);
  });

  $("check").addEventListener("click", run);
  $("query").addEventListener("keydown", function (e) { if (e.key === "Enter") run(); });
  Array.prototype.forEach.call(document.querySelectorAll(".chip[data-q]"), function (chip) {
    chip.addEventListener("click", function () {
      $("query").value = chip.getAttribute("data-q");
      run();
    });
  });

  if (apiKey()) $("apikey").placeholder = "Key saved in this browser (paste to replace)";
  $("savekey").addEventListener("click", function () {
    var v = $("apikey").value.trim();
    try {
      if (v) localStorage.setItem("swaplight_cg_key", v);
      else localStorage.removeItem("swaplight_cg_key");
    } catch (e) { /* private mode */ }
    $("apikey").value = "";
    setStatus(v ? "API key saved locally in your browser." : "API key cleared — back to keyless mode.");
  });

  // Deep-link support: ?q=bonk or ?q=<mint address> auto-runs the check.
  var q = params.get("q");
  if (q) { $("query").value = q; run(); }
  if (params.get("sample") !== null) {
    var idx = parseInt(params.get("sample"), 10) || 0;
    var s = window.SwapLightSamples[idx % window.SwapLightSamples.length];
    render(s.market, s.detail, true);
  }
})();
