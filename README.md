# HEXA Ticket Exchange

Team HEXA’s EMIA2020 classroom prototype demonstrates a centralized concert ticket resale exchange.

## Run the demo

Download and open [dist/index.html](dist/index.html) in a browser. The HTML includes the concert artwork and runs offline.

1. Open **Log in with iAM Smart** and simulate scanning the demo QR code.
2. On **Sell tickets**, see the simulated waitlist length, set a price, and use the preselected unused proof or attach a file. Run the simulated issuer check, select **Open camera**, allow access if prompted, and choose **Run demo check**. Center your face, then follow four randomized head prompts with three seconds per prompt. Publish the listing to get the next unused proof.
3. On **Resale waitlist**, set preferences and join the queue. Listings release every 20 seconds and the demo matches eligible tickets automatically. Select **Run a matching round** to release the next batch immediately. The buyer’s initial position is one more than the number already waiting.
4. On **Transactions**, transfer the seller’s tickets to `Platform@fake_account`, run the simulated biometric check, and sign with iAM Smart.
5. Open the buyer offer, review the seats and price, then pay the same escrow account. The 12-hour payment countdown starts when the seller signs the transfer. Select **Simulate expiry** to demonstrate an expired offer immediately. Complete the buyer’s biometric check and signature to receive the tickets in **My tickets**.
6. Use **Simulate event ending** in **Transactions** to release the seller’s payout.

- **Verify a ticket** checks sample watermarks and shows the status of resale tickets by serial.
- **Transactions** also supports evidence review for disputes. **Demo guide** lets testers record feedback or reset progress.

The camera analyzes and discards frames on your device and stops when you finish or close the check. It checks for stalled or replaced feeds, sustained loss of the face, multiple faces and abrupt position changes. Randomized prompts appear one at a time. Defending against generated or prerecorded feeds requires separate security validation. If camera access is blocked in an embedded viewer, open the HTML directly in Chrome and allow camera access to complete the check. QR sign-in, proof uploads, identity verification, signatures and payments are simulated. The demo computes a local SHA-256 hash of the sample signed transaction record.

## Edit the prototype

Edit `template.html`, `styles.css`, `head-movement.js`, `exchange.js` or `app.js`, then regenerate the standalone HTML with Python 3.

```sh
python package-demo.py
```

## Presentation scope

The demo uses the original HEXA layout and [concert artwork](hero.webp). The workflow follows page 35 of the final Canva presentation.

The offline file bundles [pico.js](https://github.com/nenadmarkus/picojs/tree/afffa50ec4134a47005f2cbf8112eaa69f65f37e) and the [pico face detector](https://github.com/nenadmarkus/pico/tree/7d550c78b2c31a4e1dfc5bcdfe9da013297b5cc8) under the [MIT license](assets/vendor/PICO-LICENSE.txt).
