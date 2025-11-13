# Steam Revenue QuickView

**Tiny Chrome extension that shows estimated *Gross* and *Net* revenue next to reviews on Steam store pages**

Quick, lightweight, and made for anyone who wants a fast back-of-the-napkin revenue glance without leaving the Steam page.

# What it does

* Injects two lines on a Steam app page (Gross Revenue / Net Revenue) beside the reviews
* Uses Steam APIs (price & review counts) when available, falls back to page parsing
* Estimates sales as `reviews × box` (the “box” value is inferred from `steam-revenue-calculator.com` scripts or defaults to 36) and applies several heuristic percentages (regional adjustments, discounts, refunds, Steam cut, VAT) to compute a net estimate

![preview](preview.png)

> These are **estimates only** — meant for quick intuition, not accounting-grade figures.

# Install

1. Clone or download this repo
2. Open `chrome://extensions/` in Chrome
3. Enable **Developer mode**
4. Click **Load unpacked** and select the extension folder

Or pack and distribute the `.zip` as you prefer

```bash
git clone https://github.com/levitifox/steam-revenue-quickview.git
# then load the folder in Chrome extensions (Load unpacked)
```

# How it works

1. Reads `appid`, price (from Steam API or page), and review counts
2. Sends `reviews` and `price` to the calculator endpoint to extract a likely “box” and percentage breakdowns
3. Computes:

   * `estimatedSales = reviews × box`
   * `gross = estimatedSales × price`
   * subtracts regional/disc/refund/steam/vat percentages → `net`
4. Injects formatted USD amounts into the page
