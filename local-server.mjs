import http from 'node:http';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {passwords} from './password-auth.mjs';
import worker from './dist/server/index.js';
import {fileURLToPath} from 'node:url';
const root=new URL('./',import.meta.url);
const publicUrl=process.env.TEAMMATCH_PUBLIC_ORIGIN ? new URL(process.env.TEAMMATCH_PUBLIC_ORIGIN) : null;
if(publicUrl && (publicUrl.protocol!=='https:' || publicUrl.href!==publicUrl.origin+'/'))throw Error('TEAMMATCH_PUBLIC_ORIGIN must be an HTTPS origin.');
if(publicUrl && !process.env.TEAMMATCH_DB_PATH)throw Error('Set TEAMMATCH_DB_PATH on a persistent volume.');
const database=new DatabaseSync(process.env.TEAMMATCH_DB_PATH||fileURLToPath(new URL('teammatch-local.sqlite',root)));
database.exec('CREATE TABLE IF NOT EXISTS applied_migrations(name TEXT PRIMARY KEY)');
for(const name of fs.readdirSync(new URL('drizzle/',root)).filter(f=>f.endsWith('.sql')).sort()){
 if(database.prepare('SELECT name FROM applied_migrations WHERE name=?').get(name))continue;
 database.exec('BEGIN');try{database.exec(fs.readFileSync(new URL('drizzle/'+name,root),'utf8'));database.prepare('INSERT INTO applied_migrations VALUES(?)').run(name);database.exec('COMMIT')}catch(e){database.exec('ROLLBACK');throw e}
}
class Query{
 constructor(sql,args=[]){this.sql=sql;this.args=args}
 bind(...args){return new Query(this.sql,args)}
 first(){return database.prepare(this.sql).get(...this.args)??null}
 all(){return {results:database.prepare(this.sql).all(...this.args)}}
 run(){return {meta:database.prepare(this.sql).run(...this.args)}}
}
const DB={prepare:sql=>new Query(sql),batch(queries){database.exec('BEGIN');try{const result=queries.map(q=>q.sql.startsWith('SELECT')?q.all():q.run());database.exec('COMMIT');return result}catch(e){database.exec('ROLLBACK');throw e}}};
const auth=passwords(database);
const port=Number(process.env.PORT||process.env.TEAMMATCH_PORT||43921);
http.createServer(async(req,res)=>{
 try{
  const origin=publicUrl?.origin||'http://127.0.0.1:'+port;
  if(req.headers.host!==new URL(origin).host){res.writeHead(403).end();return}
  const url=new URL(req.url,origin);
  if(url.pathname.startsWith('/auth/')){await auth.handle(req,res,url.pathname,origin);return}
  if(url.pathname==='/api/account'&&req.method!=='GET'){res.writeHead(405).end();return}
  const identity=auth.actor(req);
  const headers=new Headers();if(identity)headers.set('oai-authenticated-user-id',identity);
  for(const k of ['content-type','origin'])if(req.headers[k])headers.set(k,req.headers[k]);
  const parts=[];for await(const chunk of req)parts.push(chunk);
  const reply=await worker.fetch(new Request(url,{headers,method:req.method,body:parts.length?Buffer.concat(parts):undefined}),{DB});
  let body=await reply.text();if(url.pathname==='/api/account'&&reply.ok)body=JSON.stringify({...JSON.parse(body),passwordLogin:true});
  res.writeHead(reply.status,Object.fromEntries(reply.headers)).end(body);
 }catch(e){console.error(e.message);res.writeHead(500).end('Không thể xử lý yêu cầu.')}
}).listen(port,publicUrl?'0.0.0.0':'127.0.0.1',()=>console.log('TeamMatch: http://127.0.0.1:'+port));

