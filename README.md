# HEXA Ticket Exchange

Team HEXA’s EMIA2020 classroom prototype demonstrates a centralized concert ticket resale exchange.

## Run the demo

Download and open [dist/index.html](dist/index.html) in a browser. The HTML includes the concert artwork and runs offline.

1. Open **Log in with iAM Smart** and simulate scanning the demo QR code.
2. In **Sell tickets**, set a price and use the preselected unused proof or attach a file. Run the issuer check, select **Open camera**, and choose **Run demo check**. Follow four randomized head prompts with three seconds per prompt. Publish the listing and select **Set buyer preferences**.
3. In **Resale waitlist**, set preferences and join. Listings release and match every 20 seconds. Select **Run a matching round** to demonstrate the next release immediately.
4. Select **Open seller offer** to enter **Offer & payment**. Transfer the tickets to `Platform@fake_account`, complete the camera check, and sign. The buyer’s offer appears in the same step, with a 12-hour countdown and a **Simulate expiry** control. Choose **Continue to payment** to open buyer checkout.
5. Complete the buyer’s camera check and signature. HEXA opens **Tickets & payout** automatically. Use **Simulate event ending** to release the seller’s payout.

- **Verify a ticket** checks sample watermarks and shows the status of resale tickets by serial.
- **Tickets & payout** includes venue check-in, disputes, transaction records and retention cleanup. **Demo guide** lets testers record feedback or reset progress.

The camera analyzes and discards frames on your device and stops when you finish or close the check. It checks for stalled or replaced feeds, sustained loss of the face, multiple faces and abrupt position changes. Randomized prompts appear one at a time. Defending against generated or prerecorded feeds requires separate security validation. If camera access is blocked in an embedded viewer, open the HTML directly in Chrome and allow camera access to complete the check. QR sign-in, proof uploads, identity verification, signatures and payments are simulated. The demo computes a local SHA-256 hash of the sample signed transaction record.

## Edit the prototype

Edit `template.html`, `styles.css`, `head-movement.js`, `exchange.js` or `app.js`, then regenerate the standalone HTML with Python 3.

```sh
python package-demo.py
```

## Presentation scope

The exchange uses [HEXA’s concert artwork](hero.webp) and follows the workflows on pages 34 and 35 of the final Canva presentation.

The offline file bundles [pico.js](https://github.com/nenadmarkus/picojs/tree/afffa50ec4134a47005f2cbf8112eaa69f65f37e) and the [pico face detector](https://github.com/nenadmarkus/pico/tree/7d550c78b2c31a4e1dfc5bcdfe9da013297b5cc8) under the [MIT license](assets/vendor/PICO-LICENSE.txt).
