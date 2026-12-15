PROOF PRINT 3D UK - WORKERS DEPLOYMENT

Extract this ZIP and upload these files to the root of your GitHub repository:
public/index.html
src/index.js
wrangler.jsonc

Remove the old functions/ folder (it belongs to Cloudflare Pages).
Cloudflare Worker proofprint3d > Settings > Builds:
Build command: blank
Deploy command: npx wrangler deploy
Root directory: repository root

Add YOUTUBE_API_KEY as a Worker SECRET in Settings > Variables and Secrets. Rotate the key previously shared in chat and restrict the replacement to YouTube Data API v3. Do not commit API keys.

After deployment, test:
https://proofprint3d.craig-groombridge.workers.dev/
https://proofprint3d.craig-groombridge.workers.dev/api/shorts

The YouTube API cannot definitively identify Shorts; this displays videos up to 180 seconds from the latest 50 uploads.
