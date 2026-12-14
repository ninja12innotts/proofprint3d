// Cloudflare Pages Function. Set YOUTUBE_API_KEY as a secret in Pages settings.
export async function onRequestGet({env}) {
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
    const videos=items.filter(x=>{const d=map.get(x.contentDetails.videoId);return d&&d.status?.embeddable!==false&&seconds(d.contentDetails?.duration)<=180}).map(x=>{const a=x.snippet||{};return{id:x.contentDetails.videoId,title:a.title||'Untitled',thumb:a.thumbnails?.high?.url||a.thumbnails?.medium?.url||'',cat:cat((a.title||'')+' '+(a.description||''))}});
    return Response.json({videos},{headers:{'Cache-Control':'public, max-age=900, s-maxage=3600'}});
  }catch(e){return Response.json({error:e.message},{status:502,headers:{'Cache-Control':'no-store'}})}
}
