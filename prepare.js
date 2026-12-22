// Builds desktop/app from ../docs (the website) plus offline copies of the fonts.
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),docs=path.join(root,'..','docs'),app=path.join(root,'app'),nm=path.join(root,'node_modules');
fs.rmSync(app,{recursive:true,force:true});fs.mkdirSync(path.join(app,'fonts'),{recursive:true});
for(const f of fs.readdirSync(docs)){const s=path.join(docs,f);if(!f.startsWith('.')&&fs.statSync(s).isFile())fs.copyFileSync(s,path.join(app,f))}
const fonts=[['@fontsource-variable/bricolage-grotesque','bricolage-grotesque-latin-wght-normal.woff2'],['@fontsource/anton','anton-latin-400-normal.woff2'],['@fontsource-variable/jetbrains-mono','jetbrains-mono-latin-wght-normal.woff2'],['@fontsource-variable/fraunces','fraunces-latin-wght-normal.woff2'],['@fontsource-variable/fraunces','fraunces-latin-wght-italic.woff2']];
for(const [p,f] of fonts)fs.copyFileSync(path.join(nm,p,'files',f),path.join(app,'fonts',f));
fs.writeFileSync(path.join(app,'fonts','fonts.css'),[
'@font-face{font-family:"Bricolage Grotesque";font-style:normal;font-weight:200 800;font-display:swap;src:url(/fonts/bricolage-grotesque-latin-wght-normal.woff2) format("woff2")}',
'@font-face{font-family:"Anton";font-style:normal;font-weight:400;font-display:swap;src:url(/fonts/anton-latin-400-normal.woff2) format("woff2")}',
'@font-face{font-family:"Fraunces";font-style:normal;font-weight:100 900;font-display:swap;src:url(/fonts/fraunces-latin-wght-normal.woff2) format("woff2")}',
'@font-face{font-family:"Fraunces";font-style:italic;font-weight:100 900;font-display:swap;src:url(/fonts/fraunces-latin-wght-italic.woff2) format("woff2")}',
'@font-face{font-family:"JetBrains Mono";font-style:normal;font-weight:100 800;font-display:swap;src:url(/fonts/jetbrains-mono-latin-wght-normal.woff2) format("woff2")}'].join('\n')+'\n');
console.log('desktop/app is ready');
