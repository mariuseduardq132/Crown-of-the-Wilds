# The Far Shores delivery service

This is a separate server deployment. GitHub Pages and the Windows installer do not execute it. The shop administrator must provision a Cloudflare Worker with Durable Objects, a verified Resend sender and the Stripe endpoint. Keep all credentials outside the public repository, browser and chat.

1. From this directory use Wrangler to deploy worker.mjs with wrangler.jsonc. The unconfigured endpoint rejects payments until secrets are set. Keep the same Durable Object namespace across releases.
2. In Stripe configure a live webhook for https://<worker-host>/stripe for checkout.session.completed and checkout.session.async_payment_succeeded. Use the exact plink_ identifier of the existing Far Shores payment link. The buy.stripe.com URL is not the identifier.
3. Set Worker secrets in the Cloudflare dashboard. STRIPE_SECRET is the endpoint signing secret, LINK_ID is the plink_ identifier, AMOUNT is the exact total in minor units and CURRENCY is lowercase. Use a fixed one-time price and quantity. Variable taxes, discounts and currency conversion can trigger manual review. FROM is the verified sender, RESEND_KEY is a send-only credential and SIGNING_KEY is the existing PKCS8 PEM held by the seller. Do not generate a replacement. Store a secure offline backup.
4. Verify with a controlled purchase before announcing automatic delivery. Check Stripe response 204, Resend delivery status and activation. Test-mode notifications are deliberately ignored. The game currently describes manual fulfillment. Update that copy only after verification. Reconcile previous purchases separately to avoid issuing duplicate codes.
5. Monitor non-2xx webhook responses, failed deliveries and bounces. After 23 hours of uncertain mail status reconcile with Resend before manual intervention. Provider acceptance does not guarantee inbox delivery. Refunds do not revoke offline licenses. Each order stores its license and delivery status, without the email address. Never expose the order store publicly.

Run SIGNING_KEY_FILE=/path/to/key node --test service.test.mjs. Tests use synthetic requests and a simulated mail provider.
