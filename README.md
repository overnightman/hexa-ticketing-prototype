# HEXA Ticket Exchange

Team HEXA’s EMIA2020 classroom prototype shows how a resale waitlist, verified listings, and escrow could protect concert buyers and sellers.

## Run the demo

Download and open [dist/index.html](dist/index.html) in a browser. The HTML includes the concert artwork and runs offline.

- **Buy tickets** shows preference-based matching, seat selection, and offers that expire.
- **Sell tickets** shows the issuer and duplicate checks before a listing enters the pool.
- **Transactions** shows two-sided escrow, payout after venue admission, and evidence review for disputes.
- **Demo guide** links to each walkthrough, the original 12 ideas, and buttons to record feedback or reset progress.

The demo uses sample accounts, bookings, identity checks, signatures and payments. It computes a local SHA-256 hash of a sample transaction record to illustrate the proposal’s blockchain reference.

## Edit the prototype

Edit `template.html`, `styles.css`, `exchange.js` or `app.js`, then regenerate the standalone HTML with Python 3.

```sh
python package-demo.py
```

## Design references

The concert bill pairs a plum-and-apricot duotone portrait with an italic event title. The booking form uses condensed headings and native radio groups for quantity and matching priority. [Anthropic Frontend Design](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md) informed the visual direction. [Vercel Web Design Guidelines](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines) informed checks of keyboard controls, focus visibility and responsive layout.

## Artwork

The packaged [concert bill artwork](assets/afterglow-bill.webp) is a duotone version of the [original generated concert photo](assets/afterglow-stage.webp). Instrument Sans and Barlow Condensed ship with their SIL Open Font Licenses in [assets/fonts](assets/fonts).

<details>
<summary>Image brief</summary>

Photoreal editorial concert photograph for the Afterglow Live show poster on HEXA, a fictional Hong Kong ticket exchange. Authentic 35mm color concert photography at an indoor arena. From near the front row and slightly below stage level, photograph a single East Asian woman indie-electronic vocalist, in a simple silver stage jacket, singing into a handheld mic, a clear half-length silhouette in the upper right half. Dramatic blue-violet stage wash and a single diagonal white spotlight, with real haze, mild sensor grain and deep indigo in the lower foreground. A few believable audience silhouettes below the stage. Focus and striking highlight on the performer, calm dark lower-left area for big typographic overlay added in CSS. Frame as landscape 4:3 with subject near x 68%, y 45% so still visible in a shorter mobile crop. Real music press photo, unposed, strong contrast and legible silhouette. No generated text, poster borders, graphic effects, signs, logos, or watermark.

</details>
