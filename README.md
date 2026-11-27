# HEXA Ticket Exchange

Team HEXA’s EMIA2020 classroom prototype demonstrates a centralized concert ticket resale exchange.

## Run the demo

Download and open [dist/index.html](dist/index.html) in a browser. The HTML includes the concert artwork and runs offline.

1. Open **Log in with iAM Smart** and simulate scanning the demo QR code.
2. In **Sell tickets**, set a price and use the preselected unused proof or attach a file. Run the issuer check, then select **Scan handprint**. The simulated scan passes and opens **Liveness check**. Select **Run liveness check** to see a gentle head shake and a small circle in either order. **Open camera** shows an optional live preview. Publish the listing and select **Set buyer preferences**.
3. In **Resale waitlist**, set preferences and join. Listings release and match every 20 seconds. Select **Run a matching round** to demonstrate the next release immediately.
4. Select **Open seller offer** to enter **Offer & payment**. Confirm the transfer to `Platform@fake_account`, then select **Scan handprint**, **Run liveness check**, and **Sign with iAM Smart** in order. The buyer’s offer appears in the same step, with a 12-hour countdown and a **Simulate expiry** control. Choose **Continue to payment** to open buyer checkout.
5. Confirm the buyer’s payment details and repeat the handprint check, liveness check, and signature in order. HEXA opens **Tickets & payout** automatically. Use **Simulate event ending** to release the seller’s payout.

- **Verify a ticket** checks sample watermarks and shows the status of resale tickets by serial.
- **Tickets & payout** includes venue check-in, disputes, transaction records and retention cleanup. **Demo guide** lets testers record feedback or reset progress.

Both the handprint check and the liveness check pass automatically. The optional camera provides a live preview during the liveness check and stops when the check finishes or the dialog closes. QR sign-in, proof uploads, identity verification, signatures and payments are simulated. The demo computes a local SHA-256 hash of the sample signed transaction record.

## Edit the prototype

Edit `template.html`, `styles.css`, `head-movement.js`, `exchange.js` or `app.js`, then regenerate the standalone HTML with Python 3.

```sh
python package-demo.py
```

## Presentation scope

The exchange uses [HEXA’s concert artwork](hero.webp) and follows the workflows on pages 34 and 35 of the final Canva presentation.
