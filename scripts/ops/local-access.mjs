// Disposable identities only. No credentials are written to files or URLs.
import {createServer} from 'node:http';
import {randomBytes,timingSafeEqual} from 'node:crypto';

export async function serveLocal(principals,handler,{forms=false}={}){
 const accounts=principals.map(name=>{
  const password=randomBytes(24).toString('base64url');
  return {name,password,authorization:'Basic '+Buffer.from(name+':'+password).toString('base64')};
 });
 let url;
 const server=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; style-src 'self'; script-src 'self'; connect-src 'self'"+(forms?"; img-src 'self'":"")+(forms&&req.url==='/red/'?"; manifest-src 'self'":""));
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy',forms?'same-origin':'no-referrer');
  const end=(status,body='')=>{res.writeHead(status);res.end(body)};
  try{
   const origin=req.headers.origin,site=req.headers['sec-fetch-site'];
   if('http://'+req.headers.host!==url||!req.url.startsWith('/')||new URL(req.url,url).origin!==url||
      (origin!==undefined&&origin!==url)||(site&&!['same-origin','none'].includes(site)))return end(403);
   const auth=Buffer.from(req.headers.authorization||'');
   const account=accounts.find(a=>auth.length===a.authorization.length&&timingSafeEqual(auth,Buffer.from(a.authorization)));
   if(!account){
    res.setHeader('WWW-Authenticate','Basic realm="Cinema CCU - ensayo local"');
    return end(401);
   }
   if(!['GET','POST'].includes(req.method))return end(405);
   const headers=new Headers(),chunks=[];
   if(req.method==='POST'){
    if(origin!==url)return end(403);
    const type=req.headers['content-type']||'';
    if(forms?!/^application\/x-www-form-urlencoded(?:;\s*charset=utf-8)?$/i.test(type):!/^application\/json(?:;\s*charset=utf-8)?$/i.test(type))return end(415);
    headers.set('Content-Type',type);
    headers.set('Origin',url);
    const limit=forms&&new URL(req.url,url).pathname==='/cultura'?65536:4096;
    let size=0;
    for await(const c of req){size+=c.length;if(size>limit)return end(413);chunks.push(c)}
   }
   const request=new Request(new URL(req.url,url),{method:req.method,headers,body:req.method==='POST'?Buffer.concat(chunks):undefined});
   const result=await handler(account.name,request);
   if(result.status===303){
    const link=new URL(result.headers.get('Location'),url);
    if(link.origin!==url)return end(403);
    res.setHeader('Location',link.href);
   }
   res.setHeader('Content-Type',result.headers.get('Content-Type')||'application/octet-stream');
   end(result.status,Buffer.from(await result.arrayBuffer()));
  }catch{end(500)}
 });
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)});
 url='http://127.0.0.1:'+server.address().port;
 return {url,accounts,close:()=>new Promise((ok,fail)=>{server.close(e=>e?fail(e):ok());server.closeAllConnections()})};
}
