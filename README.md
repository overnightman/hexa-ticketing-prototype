# HEXA Ticket Exchange

Team HEXA’s EMIA2020 classroom prototype demonstrates a centralized concert ticket resale exchange.

## Run the demo

Download and open [dist/index.html](dist/index.html) in a browser. The HTML includes the concert artwork and runs offline.

- **Resale waitlist** shows preference-based matching, seat selection, and private offers that expire.
- **Sell tickets** shows the issuer and duplicate checks before a listing enters the pool.
- **Transactions** shows two-sided escrow, payout after venue admission, and evidence review for disputes.
- **Verify a ticket** checks sample watermarks and shows the status of resale tickets by serial.
- **Demo guide** links to the walkthroughs and lets testers record feedback or reset progress.

The demo uses sample accounts, bookings, identity checks, signatures and payments. It computes a local SHA-256 hash of a sample transaction record to illustrate the proposal’s blockchain reference.

## Edit the prototype

Edit `template.html`, `styles.css`, `exchange.js` or `app.js`, then regenerate the standalone HTML with Python 3.

```sh
python package-demo.py
```

## Presentation scope

The demo uses the original HEXA layout and [concert artwork](hero.webp). The resale flow follows the final Canva presentation, including buyer matching preferences, private timed offers, proof-of-purchase checks, two-sided escrow, venue check-in and dispute review.
