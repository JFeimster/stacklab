import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root = resolve(import.meta.dirname,'../dist');
const config = JSON.parse(await readFile(new URL('../vercel.json',import.meta.url)));
const headerRules = config.headers.map(rule => ({...rule, pattern:new RegExp(`^${rule.source}$`)}));
const mime = {
  '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8',
  '.json':'application/json', '.svg':'image/svg+xml', '.webp':'image/webp', '.jpg':'image/jpeg',
  '.md':'text/markdown; charset=utf-8', '.zip':'application/zip', '.xml':'application/xml',
  '.txt':'text/plain', '.webmanifest':'application/manifest+json'
};
const port = Number(process.env.PORT || 8080);

createServer(async (req,res) => {
  try {
    const url = new URL(req.url,'http://localhost');
    const pathname = decodeURIComponent(url.pathname);
    for (const {pattern,headers} of headerRules) {
      if (!pattern.test(pathname)) continue;
      for (const {key,value} of headers) {
        const localValue = key === 'Content-Security-Policy'
          ? value.replace('; upgrade-insecure-requests','')
            .replace("frame-ancestors 'self'","frame-ancestors 'self' http://localhost:* http://127.0.0.1:*")
          : value;
        res.setHeader(key,localValue);
      }
    }
    let file = resolve(root,'.'+pathname);
    if (file !== root && !file.startsWith(root+sep)) throw Error('Path');
    if ((await stat(file)).isDirectory()) {
      if (!pathname.endsWith('/')) {
        res.writeHead(308,{Location:pathname+'/'+url.search});
        res.end();
        return;
      }
      file = resolve(file,'index.html');
    }
    const content = await readFile(file);
    res.setHeader('Content-Type',mime[extname(file)] || 'application/octet-stream');
    res.end(content);
  } catch {
    res.statusCode = 404;
    res.setHeader('Content-Type',mime['.html']);
    res.end(await readFile(resolve(root,'404.html')).catch(() => Buffer.from('Not found. Run npm run build.')));
  }
}).listen(port,'127.0.0.1',() => console.log(`StackLab: http://localhost:${port}`));
