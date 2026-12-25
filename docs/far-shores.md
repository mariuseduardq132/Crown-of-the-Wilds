# The Far Shores
Story access covers the four eastern nations and the eastern map for western nations. The normal twelve-win crossing requirement remains. Other modes are unchanged.

The Stripe checkout URL and the public verification key are configured. The corresponding seller key is outside the repository. Back it up privately before releasing. Never publish it, include it in game builds or replace it when updating the game. Keep the existing public key so old receipts remain valid.

After verifying the paid status, product, amount and customer email in Stripe, issue one license per paid order from the project directory.

    node build/license.cjs issue /workspace/.seller/shore.pem

Email the result privately to the buyer. Store the order-to-license mapping securely. If working on a different computer, use the path to the restored private key. The checkout address is also explicitly allowed in desktop/main.cjs. Run node build/mobile.cjs after changing the game.

The player pastes the license into The Far Shores dialog. Keep the receipt to reactivate after clearing storage or changing devices. Offline verification does not prevent license sharing or modified clients. No automated fulfillment, account binding or refund revocation is included.

Run python3 tests/dlc.py with Chromium and Playwright for the isolated activation test.
