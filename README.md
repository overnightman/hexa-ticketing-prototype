# HEXA Ticket Exchange

Team HEXA’s EMIA2020 classroom prototype demonstrates a centralized concert ticket resale exchange.

## Run the demo

Download and open [dist/index.html](dist/index.html) in a browser. The HTML includes the concert artwork and runs offline.

1. Open **Log in with iAM Smart** and simulate scanning the demo QR code.
2. On **Sell tickets**, see the simulated waitlist length, set a price, and use a sample proof or attach a file. Run the simulated issuer check and the biometric check, then publish the listing.
3. On **Resale waitlist**, set preferences, join the queue, and run a matching round. The buyer’s initial position is one more than the number already waiting.
4. On **Transactions**, transfer the seller’s tickets to `Platform@fake_account`, run the simulated biometric check, and sign with iAM Smart.
5. Open the buyer offer, review the seats and price, then pay the same escrow account. Complete the buyer’s biometric check and signature. The tickets appear immediately in **My tickets**.
6. Use **Simulate event ending** in **Transactions** to release the seller’s payout.

- **Verify a ticket** checks sample watermarks and shows the status of resale tickets by serial.
- **Transactions** also supports evidence review for disputes. **Demo guide** lets testers record feedback or reset progress.

The demo simulates QR sign-in, proof uploads, camera previews, identity checks, signatures and payments in the browser. It computes a local SHA-256 hash of the sample signed transaction record.

## Edit the prototype

Edit `template.html`, `styles.css`, `exchange.js` or `app.js`, then regenerate the standalone HTML with Python 3.

```sh
python package-demo.py
```

## Presentation scope

The demo uses the original HEXA layout and [concert artwork](hero.webp). The workflow follows page 35 of the final Canva presentation.
