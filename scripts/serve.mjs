import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
const root=process.cwd();
const index=process.argv.indexOf('--port');
const port=Number(index>=0?process.argv[index+1]:process.env.PORT||4174);
if(!Number.isInteger(port)||port<1||port>65535) throw new Error('Invalid port');
const allowed=new Set(['/index.html','/src/app.js','/src/data.js','/src/engine.js','/src/styles.css','/src/journey.js','/src/JourneyUI.js']);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
http.createServer(async(req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 const file=pathname==='/'?'/index.html':pathname;
 res.setHeader('X-Robots-Tag','noindex, nofollow');res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET'||!allowed.has(file)){res.writeHead(404);res.end('Not found');return;}
 try{const data=await fs.readFile(path.join(root,file));res.setHeader('Content-Type',types[path.extname(file)]);res.end(data);}catch(error){console.error(error.message);res.writeHead(500);res.end('Could not load application.');}
}).listen(port,'127.0.0.1',()=>console.log(`Participant Engine: http://127.0.0.1:${port}`));
