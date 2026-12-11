// Bundled sample payloads (shape = CoinGecko API responses) so SwapLight can
// be demoed offline or when the free API rate-limits. Clearly labelled
// "SAMPLE" in the UI — these numbers are illustrative, not live prices.
window.SwapLightSamples = [
  {
    label: "Sample: healthy large-cap",
    market: {
      id: "sample-healthy", symbol: "hlth", name: "Sample Healthy (demo)",
      image: "", current_price: 142.5, market_cap: 8.2e10, market_cap_rank: 5,
      total_volume: 3.1e9, fully_diluted_valuation: 8.2e10,
      circulating_supply: 5.75e8, total_supply: 5.75e8,
      price_change_percentage_24h: 2.4, ath_change_percentage: -41.2,
      high_24h: 146.1, low_24h: 138.9,
    },
    detail: {
      categories: ["Smart Contract Platform"],
      community_score: 82.4,
      developer_data: { commit_count_4_weeks: 214 },
      platforms: { solana: "" },
    },
  },
  {
    label: "Sample: risky micro-cap meme",
    market: {
      id: "sample-risky", symbol: "moon", name: "Sample MoonDoge (demo)",
      image: "", current_price: 0.00042, market_cap: 3.8e6, market_cap_rank: 1240,
      total_volume: 41000, fully_diluted_valuation: 4.2e7,
      circulating_supply: 9.0e8, total_supply: 1.0e10,
      price_change_percentage_24h: 63.0, ath_change_percentage: -96.8,
      high_24h: 0.00061, low_24h: 0.00025,
    },
    detail: {
      categories: ["Meme"],
      community_score: 12.1,
      developer_data: { commit_count_4_weeks: 0 },
      platforms: { solana: "SampleMintAddress1111111111111111111111111" },
    },
  },
];
