// Same-origin local HTTP contract. No vendor API or remote binding.
export function liveHandler(broker,side){
 return async(req,res,pathname,host)=>{
  if(!pathname.startsWith('/api/live-camera/'))return false;
  const reply=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));return true;};
  if(!broker)return reply(503,{error:'Gemeinsamen Windows-Starter verwenden.'});
  if(req.headers['sec-fetch-site']!=='same-origin')return reply(403,{error:'Nur gleicher lokaler Ursprung.'});
  if(req.method==='GET'&&pathname==='/api/live-camera/status')return reply(200,{ticket:broker.status()});
  if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json'||req.headers['x-darts-live']!=='confirmed-dart')return reply(403,{error:'Lokale Live-Aktion nicht erlaubt.'});
  const action=pathname.split('/').at(-1),allowed=side==='app'?['arm','cancel']:['claim','submit'];
  if(!allowed.includes(action))return reply(403,{error:'Aktion für diese Seite gesperrt.'});
  try{
   if(Number(req.headers['content-length'])>8192)return reply(413,{error:'Meldung zu groß'});
   let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>8192)return reply(413,{error:'Meldung zu groß'});chunks.push(chunk);}
   const data=JSON.parse(Buffer.concat(chunks).toString('utf8'));return reply(200,{ticket:broker[action](data)});
  }catch(e){return reply(409,{error:e.message});}
 };
}
