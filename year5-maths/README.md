# Matematik Tahun 5 KSSR · Year 5 Maths Quiz

A quiz app for Year 5 KSSR Maths that works on phones and tablets, in Bahasa Melayu and English.

- **10 KSSR topics plus a Mixed Challenge.** Topics: Whole Numbers, Fractions, Decimals, Percentages, Money, Time, Measurement, Shapes & Space, Coordinates/Ratio/Rate, Data Handling.
- **Endless questions:** about 60 question types that generate new numbers every time.
- **Learning support:** after each answer the app explains how to work it out, and the results screen lists the questions the child got wrong.
- **Stars:** 1–3 stars per topic, with the best score saved on the device.
- **Offline, private and ad-free:** it works with no internet, collects no data, and has no ads or accounts. That makes Google Play's Families policy easy to meet.

## Try it on your computer
```bash
cd year5-maths
python3 -m http.server 8000
# open http://localhost:8000
```

## Files
| File | What it is |
|---|---|
| `questions.js` | All question generators. Add new question types here. |
| `app.js` | Screens: home, quiz and results |
| `styles.css` | Look and feel, with phone and tablet layouts |
| `manifest.json`, `sw.js` | Make it installable and work offline. **Bump `VERSION` in `sw.js` after any change.** |
| `privacy.html` | Privacy policy. Google Play needs a link to it. |
| `icons/` | App icons |

## Publishing to Google Play (easiest route: PWABuilder)

1. **Host the app online for free.** Use Netlify or Cloudflare Pages: drag the `year5-maths` folder onto Netlify Drop (app.netlify.com/drop). You get an address like `https://your-app.netlify.app`.
   Choose a host where the app sits at the root of the domain. Android needs a file at `/.well-known/assetlinks.json`, and a GitHub Pages *project* site can't serve that.
2. **Build the Android package.** Go to **pwabuilder.com**, paste your URL, and choose *Package for stores → Android*. Download the zip. It contains:
   - an `.aab` file, which you upload to Play
   - `assetlinks.json`, which goes into `year5-maths/.well-known/`. Redeploy after adding it, or the app shows a browser address bar.
   - a signing key. **Back it up somewhere safe.** You need it for every future update.
3. **Set up your Play Console account.** Go to play.google.com/console, pay the one-time USD 25 fee, and verify your identity with your IC.
4. **Create the app and fill in the store listing.**
   - Category: Education
   - Target age: 9–12
   - Privacy policy URL: `https://your-app.netlify.app/privacy.html`
   - Data safety: no data collected
   - Ads: none
   - Screenshots: one from a phone and one from a tablet
5. **Closed test.** Upload the `.aab` to a closed testing track, add **12 testers** (friends, family, parents of pupils), and keep it running for **14 days**.
6. **Apply for production access.** After the test, Google reviews the app, usually within a few days.

## Making money
- **Paid app** (RM3.90–RM9.90), or free with a one-time unlock for some topics through Google Play Billing.
- Pick your price in the Play Console. Google keeps 15%.
- Ideas for the next version: more question types, a timed mode, Year 4 and Year 6 versions (as separate apps or as unlockable packs), and printable worksheets.
