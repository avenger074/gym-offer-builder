---
name: marketing-measurement
description: Measure and interpret ad and marketing performance — tracking setup, attribution, incrementality, MER vs ROAS, CAC, LTV, breakeven ROAS. Use when reading results, checking tracking, or deciding if ads are profitable.
---

# Marketing Measurement

What gets measured gets improved — but only if the measurement is right.

## Key metrics

| Metric | Formula | Use |
|---|---|---|
| CTR | clicks ÷ impressions | Is the ad interesting? |
| Hook rate | 3s video views ÷ impressions | Does the first 3s stop the scroll? (aim 25%+) |
| Hold rate | 15s views (or ThruPlays) ÷ 3s views | Does the video keep attention? |
| CPC / CPM | cost ÷ clicks / cost ÷ 1000 impressions | Cost of traffic and reach |
| CVR | conversions ÷ clicks | Is the page/offer converting? |
| CPA / CPL | spend ÷ conversions (or leads) | Cost per result |
| ROAS | revenue from ads ÷ ad spend | Platform-attributed return |
| MER | total revenue ÷ total ad spend | Real business-level efficiency |
| AOV | revenue ÷ orders | Average order size |
| CAC | total acquisition cost ÷ new customers | True cost of a customer |
| LTV | AOV × purchases per customer × gross margin | Value of a customer over time |
| LTV:CAC | LTV ÷ CAC | Health check (aim 3:1+) |

## Breakeven math

- **Breakeven ROAS** = 1 ÷ gross margin %. (40% margin → breakeven ROAS 2.5)
- **Max CPA** = AOV × gross margin % (before profit).
- For COD markets, adjust revenue for refusal/return rate: real revenue = revenue × (1 − refusal rate).

## Attribution

- Platforms (Meta, Google, TikTok) each over-credit themselves. Sum of platform conversions > real sales.
- Use **MER** and real backend sales (store, CRM) as the source of truth.
- Compare attribution windows (e.g. 7-day click vs 1-day view) before judging.

## Incrementality

The real question: would this sale have happened without the ad?
- **Holdout tests:** turn off or reduce in one region / audience and compare.
- **Conversion lift studies** (Meta) when budget allows.
- Watch for retargeting and branded search taking credit for sales that would happen anyway.

## Tracking checklist

1. Pixel + Conversions API (server-side) installed and deduplicated.
2. Events fire correctly (ViewContent, AddToCart, Lead, Purchase) with value and currency.
3. UTMs on every ad link, consistent naming.
4. GA4 receiving sessions; ad clicks ≈ sessions (big gaps = broken tracking or bad traffic).
5. Backend sales reconciled weekly against platform numbers.

## Reading results — decision rules

- Low CTR / hook rate → creative problem.
- Good CTR, low CVR → page, offer or audience-message mismatch.
- Good CVR, high CPA → traffic too expensive (CPM) or AOV too low.
- Rising frequency + falling CTR → creative fatigue.
- Wait for enough data (roughly 50+ conversions per ad set per week, or at least 2–3× target CPA spent) before killing or scaling.

## Output

When analyzing performance: give a 3-line summary, the funnel bottleneck, breakeven check, and 3 prioritized actions. Always state which numbers are platform-reported vs backend.
