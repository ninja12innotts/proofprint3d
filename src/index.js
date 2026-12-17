const ORIGIN='https://proofprint3d.co.uk';const CHANNEL='UCOpN4Rg1LpRQjCn6OFkBs2Q';
const json=(o,status=200)=>Response.json(o,{status,headers:{'Cache-Control':status===200?'public, max-age=300, s-maxage=900':'no-store'}});
async function yt(endpoint,p,key){const u=new URL('https://www.googleapis.com/youtube/v3/'+endpoint);for(const [k,v] of Object.entries({...p,key}))u.searchParams.set(k,v);const r=await fetch(u);const j=await r.json();if(!r.ok)throw Error(j.error?.message||'YouTube API error');return j}
function seconds(s){const m=/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(s||'');return m?Number(m[1]||0)*3600+Number(m[2]||0)*60+Number(m[3]||0):Infinity}
function cat(s){s=s.toLowerCase();return /h2c|h3c|bambu|printer/.test(s)?'Printers':/reveal|showcase|finished|model/.test(s)?'Showcases':'Timelapses'}
async function getVideos(env){if(!env.YOUTUBE_API_KEY)throw Error('YouTube API key not configured');const key=env.YOUTUBE_API_KEY;const channel=await yt('channels',{part:'contentDetails',id:CHANNEL},key);const uploads=channel.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;if(!uploads)throw Error('Channel not found');const listing=await yt('playlistItems',{part:'snippet,contentDetails',playlistId:uploads,maxResults:'50'},key);const items=(listing.items||[]).filter(x=>x.contentDetails?.videoId);if(!items.length)return [];const details=await yt('videos',{part:'contentDetails,status',id:items.map(x=>x.contentDetails.videoId).join(',')},key);const byId=new Map((details.items||[]).map(x=>[x.id,x]));return items.filter(x=>{const d=byId.get(x.contentDetails.videoId);return d&&d.status?.embeddable!==false&&durationOK(d.contentDetails?.duration)}).map(x=>{const s=x.snippet||{};return{id:x.contentDetails.videoId,title:s.title||'Untitled',thumb:s.thumbnails?.high?.url||s.thumbnails?.medium?.url||'',publishedAt:s.publishedAt||'',cat:cat((s.title||'')+' '+(s.description||''))}})}
function durationOK(d){return seconds(d)<=180}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function watch(v){const id=encodeURIComponent(v.id),title=esc(v.title),url=ORIGIN+'/watch/'+id,description='Watch '+v.title+' on Proof Print 3D UK.';const schema={'@context':'https://schema.org','@type':'VideoObject',name:v.title,description,thumbnailUrl:[v.thumb],embedUrl:'https://www.youtube.com/embed/'+id,url,...(v.publishedAt?{uploadDate:v.publishedAt}:{})};return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | Proof Print 3D UK</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${url}"><script type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\u003c')}</script><link rel="stylesheet" href="/style.css"></head><body><main class="page"><a href="/">← Home</a><h1>${title}</h1><p>${esc(description)}</p><iframe style="display:block;width:min(100%,420px);aspect-ratio:9/16;border:0;margin:24px auto" src="https://www.youtube-nocookie.com/embed/${id}" title="${title}" allowfullscreen loading="lazy"></iframe><p><a href="https://www.youtube.com/shorts/${id}" target="_blank" rel="noopener noreferrer">Watch on YouTube ↗</a></p></main></body></html>`}
export default{async fetch(request,env,ctx){const path=new URL(request.url).pathname;if(path==='/api/shorts'){if(request.method!=='GET')return json({error:'Method not allowed'},405);const cached=await caches.default.match(request);if(cached)return cached;try{const response=json({videos:await getVideos(env)});ctx.waitUntil(caches.default.put(request,response.clone()));return response}catch(e){console.error(e.message);return json({error:'Unable to retrieve videos; check Worker secret and YouTube API access.'},503)}}if(path==='/sitemap.xml'){const urls=[ORIGIN+'/',...['about.html','services.html','projects.html','contact.html'].map(x=>ORIGIN+'/'+x)];try{urls.push(...(await getVideos(env)).map(v=>ORIGIN+'/watch/'+v.id))}catch(e){console.error('Sitemap:',e.message)}const xml='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>'<url><loc>'+u+'</loc></url>').join('')+'</urlset>';return new Response(xml,{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public,max-age=900'}})}const match=/^\/watch\/([A-Za-z0-9_-]{11})\/?$/.exec(path);if(match){try{const v=(await getVideos(env)).find(x=>x.id===match[1]);return v?new Response(watch(v),{headers:{'Content-Type':'text/html; charset=utf-8'}}):new Response('Video not found',{status:404})}catch(e){return new Response('Video unavailable',{status:503})}}if(path==='/api/projects'){
  if(request.method!=='GET')return json({error:'Method not allowed'},405);
  const fallback=async()=>{
    const u=new URL('/projects.json',request.url);
    const r=await env.ASSETS.fetch(new Request(u.toString(),{headers:{'Accept':'application/json'}}));
    if(!r.ok)throw Error('Static catalogue unavailable');
    const data=await r.json();
    if(!Array.isArray(data.projects))throw Error('Invalid static catalogue');
    return data;
  };
  try{
    const upstream=await fetch('https://projects-api.craiggroombridge.co.uk/api/projects',{
      headers:{'Accept':'application/json'},signal:AbortSignal.timeout(6000),
      cf:{cacheTtl:120,cacheEverything:true}
    });
    if(!upstream.ok)throw Error('Project API returned '+upstream.status);
    const data=await upstream.json();
    if(!Array.isArray(data.projects))throw Error('Invalid project API response');
    const projects=data.projects.map(p=>({
      id:p.project_slug||String(p.project_id),title:p.title,description:p.description||'',
      category:p.category||'Other',material:p.material,colour:p.colour,
      printer:p.printer,printTime:p.print_time,videoUrl:p.youtube_url,
      images:Array.isArray(p.images)?p.images:[]
    }));
    return new Response(JSON.stringify({projects}),{headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=60, s-maxage=120'}});
  }catch(e){
    console.error('Projects API fallback:',e.message);
    try{return new Response(JSON.stringify(await fallback()),{headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Projects-Source':'static-fallback'}})}
    catch(err){console.error('Projects fallback failed:',err.message);return json({error:'Project catalogue temporarily unavailable'},503)}
  }
}if(path.startsWith('/api/'))return json({error:'Not found'},404);return env.ASSETS.fetch(request)}};
