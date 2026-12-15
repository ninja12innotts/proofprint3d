SEO RELEASE - PROOF PRINT 3D UK

Extract and commit public/ and src/ and wrangler.jsonc to existing GitHub repo. Keep existing Worker, production custom domain and YOUTUBE_API_KEY secret. Deploy command: npx wrangler deploy.

Includes homepage SEO title, description, canonical, Open Graph, WebSite structured data, visible topic description, YouTube subscribe CTA, robots.txt and sitemap.xml.

After deployment: https://proofprint3d.co.uk/robots.txt and https://proofprint3d.co.uk/sitemap.xml should work.

Google Search Console: Add Domain property proofprint3d.co.uk. Copy Google verification TXT record to Cloudflare DNS (do not alter Worker records). Verify then submit sitemap.xml.

Cloudflare dashboard > Web Analytics > Add a site > proofprint3d.co.uk > automatic setup.

This initial SEO release lists the homepage only in the sitemap. Individual video watch pages and video schema are not included. Those need a separate SEO upgrade because the current gallery is dynamically generated. Google indexing is not guaranteed.
