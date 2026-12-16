// Cloudflare Pages Function. Set YOUTUBE_API_KEY as a secret in Pages settings.
async function retrieve(env) {
  if (!env.YOUTUBE_API_KEY) return Response.json({error:'YouTube API key not configured'},{status:503});
  const key=env.YOUTUBE_API_KEY;
  async function api(endpoint,params){const u=new URL('https://www.googleapis.com/youtube/v3/'+endpoint);for(const [k,v] of Object.entries({...params,key}))u.searchParams.set(k,v);const r=await fetch(u);const j=await r.json();if(!r.ok)throw Error(j.error?.message||'YouTube API error');return j;}
  try {
    const channel=await api('channels',{part:'contentDetails',id:'UCOpN4Rg1LpRQjCn6OFkBs2Q'});
    const playlist=channel.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
    if(!playlist)throw Error('Channel not found');
    const listing=await api('playlistItems',{part:'snippet,contentDetails',playlistId:playlist,maxResults:'50'});
    const items=(listing.items||[]).filter(x=>x.contentDetails?.videoId);
    if(!items.length)return Response.json({videos:[]});
    const detail=await api('videos',{part:'contentDetails,status',id:items.map(x=>x.contentDetails.videoId).join(',')});
    const map=new Map((detail.items||[]).map(x=>[x.id,x]));
    function seconds(iso){const m=/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso||'');return m?Number(m[1]||0)*3600+Number(m[2]||0)*60+Number(m[3]||0):Infinity;}
    function cat(text){text=text.toLowerCase();return /h2c|h3c|bambu|printer/.test(text)?'Printers':/reveal|showcase|finished|model/.test(text)?'Showcases':'Timelapses';}
    const videos=items.filter(x=>{const d=map.get(x.contentDetails.videoId);return d&&d.status?.embeddable!==false&&seconds(d.contentDetails?.duration)<=180}).map(x=>{const a=x.snippet||{};return{id:x.contentDetails.videoId,title:a.title||'Untitled',thumb:a.thumbnails?.high?.url||a.thumbnails?.medium?.url||'',cat:cat((a.title||'')+' '+(a.description||'')),publishedAt:a.publishedAt||''}});
    const filtered=env.VIDEO_INCLUDE_KEYWORDS ? videos.filter(v=>env.VIDEO_INCLUDE_KEYWORDS.toLowerCase().split(',').map(x=>x.trim()).filter(Boolean).some(k=>v.title.toLowerCase().includes(k))) : videos;
    return Response.json({videos:filtered},{headers:{'Cache-Control':'public, max-age=900, s-maxage=3600'}});
  }catch(e){return Response.json({error:e.message},{status:502,headers:{'Cache-Control':'no-store'}})}
}


const ORIGIN='https://proofprint3d.co.uk';
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
async function latest(env){const r=await retrieve(env);if(!r.ok)throw Error('API unavailable');return (await r.json()).videos||[];}
function watch(v){const id=encodeURIComponent(v.id),title=esc(v.title),link=ORIGIN+'/watch/'+id;
const description='Watch '+v.title+' on Proof Print 3D UK.';
const schema={'@context':'https://schema.org','@type':'VideoObject',name:v.title,description,thumbnailUrl:[v.thumb],embedUrl:'https://www.youtube.com/embed/'+id,url:link,...(v.publishedAt?{uploadDate:v.publishedAt}:{})};
return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | Proof Print 3D UK</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${link}"><meta property="og:title" content="${title}"><meta property="og:image" content="${esc(v.thumb)}"><script type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\u003c')}</script><style>body{background:#0b1018;color:#fff;font:16px Arial;margin:0}main{max-width:900px;margin:auto;padding:24px}a{color:#38bfff}iframe{display:block;width:min(100%,420px);aspect-ratio:9/16;border:0;margin:24px auto}</style></head><body><main><a href="/">← Proof Print 3D UK</a><h1>${title}</h1><p>${esc(description)}</p><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${title}" allowfullscreen loading="lazy"></iframe><p><a href="https://www.youtube.com/shorts/${id}">Watch on YouTube ↗</a></p></main></body></html>`;}

export default {async fetch(request,env,ctx){
 const path=new URL(request.url).pathname;
 if(path==='/sitemap.xml'){
 let urls=[ORIGIN+'/'];try{if(env.YOUTUBE_API_KEY)urls.push(...(await latest(env)).filter(v=>/^[A-Za-z0-9_-]{11}$/.test(v.id)).map(v=>ORIGIN+'/watch/'+v.id))}catch(e){console.error(e.message)}
 return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>'<url><loc>'+u+'</loc></url>').join('')+'</urlset>',{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public,max-age=900'}});
}
const m=/^\/watch\/([A-Za-z0-9_-]{11})\/?$/.exec(path);
if(m){try{const v=(await latest(env)).find(x=>x.id===m[1]);return v?new Response(watch(v),{headers:{'Content-Type':'text/html; charset=utf-8'}}):new Response('Video not found',{status:404})}catch(e){return new Response('Video unavailable',{status:503})}}
if(path==='/api/shorts'){
  if(request.method!=='GET')return Response.json({error:'Method not allowed'},{status:405});
  const cached=await caches.default.match(request);
  if(cached)return cached;
  const response=await retrieve(env);
  if(response.ok)ctx.waitUntil(caches.default.put(request,response.clone()));
  return response;
 }
 if(path.startsWith('/api/'))return Response.json({error:'Not found'},{status:404});
 return env.ASSETS.fetch(request);
}};
