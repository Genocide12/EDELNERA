// Isolated local fixture. No Vercel credentials or external storage.
const http=require('node:http'),fs=require('node:fs');
const {randomUUID}=require('node:crypto');
const {handlerForTest}=require('../api/store');
process.env.EDELNERA_OWNER_KEY=randomUUID();
let current=null;
const handle=handlerForTest({
 async get(){return current&&{blob:{etag:current.etag},stream:current.text}},
 async put(_,text,options){
  if(current&&options.ifMatch!==current.etag)throw Error('Conflict');
  current={text,etag:randomUUID()};return current;
 }
});
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1');
 if(url.pathname==='/api/store'){
  let data='';for await(const chunk of req)data+=chunk;
  req.body=data?JSON.parse(data):{};
  req.query=Object.fromEntries(url.searchParams);
  res.status=n=>{res.statusCode=n;return res};
  res.json=o=>{res.setHeader('content-type','application/json');res.end(JSON.stringify(o))};
  return handle(req,res);
 }
 const path=url.pathname==='/'?'index.html':url.pathname.slice(1);
 if(!/^(index\.html|(?:assets|icons)\/[\w.-]+|manifest\.webmanifest|install\.(js|css)|sw\.js)$/.test(path)||!fs.existsSync(path)){res.writeHead(404);res.end();return}
 res.setHeader('content-type',({'webmanifest':'application/manifest+json','png':'image/png','js':'text/javascript','css':'text/css','html':'text/html','svg':'image/svg+xml'})[path.split('.').pop()]||'application/octet-stream');
 res.end(fs.readFileSync(path));
});
module.exports={server,key:process.env.EDELNERA_OWNER_KEY};
