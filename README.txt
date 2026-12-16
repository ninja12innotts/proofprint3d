Proof Print 3D UK Version 3 for existing Cloudflare Worker.

Extract and commit public/index.html, public/robots.txt, src/index.js, wrangler.jsonc at repository root. Remove old public/sitemap.xml: the Worker now generates it dynamically.

Keep Worker proofprint3d, domain proofprint3d.co.uk, runtime YOUTUBE_API_KEY secret. Build command blank; deploy command npx wrangler deploy.

Test homepage, /api/shorts, /sitemap.xml and /watch/VIDEO_ID. Resubmit sitemap.xml in Google Search Console.

VideoObject schema and individual video pages use titles, thumbnails and upload dates returned by YouTube. The YouTube API cannot definitively identify Shorts. Pages for videos outside the latest 50 eligible uploads will return 404. Google indexing is not guaranteed.
