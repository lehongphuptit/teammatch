import fs from 'node:fs';
const read=file=>fs.readFileSync(file,'utf8');
const root='dist/';
const image=fs.readFileSync(root+'hero.jpg').toString('base64');
const scripts=['recruiting.js','accounts.js','group-catalog.js','team-state.js','team-controls.js','matching-tools.js','group-space.js','discovery-tools.js','app.js'].map(f=>read(root+f)).join('\n').replaceAll('src="hero.jpg"','src="data:image/jpeg;base64,'+image+'"').replace("pagesSite?'./dist/hero.jpg':'hero.jpg'","pagesSite?'./dist/hero.jpg':'data:image/jpeg;base64,"+image+"'");
const html=read(root+'index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read(root+'style.css')+read(root+'space.css')+'</style>').replace('<script src="recruiting.js"></script><script src="app.js"></script>',()=>'<script>'+scripts+'</script>');
fs.mkdirSync(root+'server',{recursive:true});
fs.writeFileSync(root+'server/index.js','const SITE_HTML='+JSON.stringify(html)+';\n'+read('worker.mjs')+'\n'+read('account-api.mjs')+'\n'+read('team-operations.mjs')+'\n'+read('collaboration-api.mjs'));
if(process.argv[2])fs.writeFileSync(process.argv[2],html.replace("const offlineGroups = location.protocol === 'file:' || pagesSite;","const offlineGroups = true;"));

