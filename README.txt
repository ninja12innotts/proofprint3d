Cloudflare Pages Git deployment

Repository structure:
public/index.html
functions/api/shorts.js

Build command: leave empty
Build output directory: public
Root directory: leave blank (repository root)

Add YOUTUBE_API_KEY as a secret in Cloudflare Pages Settings, then redeploy.

Do not upload the zip as a single file to GitHub. Extract it and commit both folders at repository root.
