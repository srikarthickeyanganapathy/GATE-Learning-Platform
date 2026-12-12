export function youtubeEmbed(input:string){
 try{
  const url=new URL(input);
  if(!['https:','http:'].includes(url.protocol))return;
  const host=url.hostname.toLowerCase().replace(/^(www|m)\./,'');
  if(!['youtube.com','youtu.be','youtube-nocookie.com'].includes(host))return;
  const video=host==='youtu.be'?url.pathname.split('/')[1]:url.searchParams.get('v')??url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1];
  const playlist=url.searchParams.get('list');
  if(video&&/^[\w-]{11}$/.test(video)){
   const start=url.searchParams.get('start')??url.searchParams.get('t')??'';
   return 'https://www.youtube.com/embed/'+video+'?rel=0'+(/^\d{1,6}$/.test(start)&&Number(start)>0?'&start='+Number(start):'');
  }
  if(playlist&&/^[\w-]{10,}$/.test(playlist))return 'https://www.youtube.com/embed/videoseries?list='+playlist;
 }catch{/* Invalid or non-embeddable reference. */}
}
