# Swirl Society · Meadowlark Dairy Loyalty Mockup

A responsive, mobile-first web mockup of **Swirl Society**, a digital loyalty program for Meadowlark Dairy, the vintage family-owned drive-thru dairy in Pleasanton, CA. Points are called **Moo Perks**.

Theme: *Nostalgic Whirls in Modern Swirls*. It pairs 1960s small-town dairy charm with a clean, modern mobile UI.

## How to open it

It's a plain static site with no build step and no backend.

**Quickest:** download or clone the repo and double-click `index.html`. It opens in any modern browser.

**With a local server** (recommended, so the share/clipboard buttons behave like a real site):

```bash
# from the repo folder
python3 -m http.server 8000
# then open http://localhost:8000
```

**GitHub Pages:** in the repo on GitHub, go to *Settings → Pages*, choose *Deploy from a branch*, pick `main` and `/ (root)`. The site will be live at `https://<your-username>.github.io/<repo-name>/`.

To see the phone layout on a laptop, open your browser's dev tools and switch on the device toolbar (Chrome: `Cmd/Ctrl + Shift + M`).

## What's in the demo

### Sign in / Join
- Phone or email sign-in. Enter any valid number or email, then any 4-digit code. This creates a new member with 0 Moo Perks.
- **Quick Demo Login as Maya (Tri-Valley Student)** jumps straight to a pre-loaded dashboard with **185 Moo Perks**.

### Member dashboard
- **Digital member card** with a real, scannable QR code, the member's name, status and Moo Perks balance.
- **Simulate Drive-Thru Scan (+25 Moo Perks)** plays a scan animation, counts the balance up and animates the progress bar. Crossing a tier throws sprinkles and unlocks the reward.
- **Tiered rewards path**
  | Moo Perks | Reward |
  |---|---|
  | 50 | Free Upgraded Waffle Cone or Topping |
  | 100 | Free Small Classic or Seasonal Soft Serve (Blueberry Lavender, Strawberry Shortcake, Pot o' Matcha) |
  | 200 | 48-Hour Early Access Pass to Limited-Edition Merch Drops (Cow Plushies, Dad Hats, Reusable Cones) |
  | 350 | VIP Merch Bundle Discount + Free Large Swirl |

  Unlocked rewards get a button that shows a redemption code.
- **Automatic perks**
  - *Free Birthday Cone* with a live countdown. Maya's birthday is always set 5 days out, so the birthday-week claim button works in the demo. New members can add their birthday.
  - *PUSD Friday Night Student Perk*: 15% off Fridays 3–7 PM with Student ID. It shows "Live now" during that window, or when the next one starts, plus a pass to show at the counter.
- **Earn More Moo Perks checklist**
  - $1 spent = 10 Moo Perks (type an order total and log it)
  - Post with `#MeadowLikeItUp` = +30 Moo Perks
  - Refer a Friend = +50 Moo Perks (uses the phone's share sheet, or copies the link on desktop)
- **Recent activity** feed.

Progress is saved in your browser's `localStorage`, so a refresh keeps your place. **Sign out** resets everything.

## Files

```
index.html            Markup for both screens
css/styles.css        Palette, type, layout, animations
js/app.js             All demo logic and state
js/vendor/qrcode.js   QR code generator (Kazuhiko Arase, MIT)
```

## Design tokens

| Token | Hex | Use |
|---|---|---|
| Vintage cream | `#F5EFE6` | Background |
| Espresso brown | `#4A3525` | Text, member card, primary buttons |
| Caramel gold | `#C88A4B` | Highlights, scan button |
| Pastel lavender | `#D8C8E8` | Seasonal badges, student perk |
| Strawberry pink | `#F4B8C8` | Seasonal badges, birthday perk |

Type: **Fraunces** (retro-editorial serif headers) and **DM Sans** (body), loaded from Google Fonts with system fallbacks.

---

*Concept mockup only. Not an official Meadowlark Dairy product.*
