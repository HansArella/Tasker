const {app,BrowserWindow,Menu,dialog,shell,session,screen,ipcMain,safeStorage}=require('electron');
const http=require('http'),fs=require('fs'),path=require('path');
const PORT=8765,MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
if(!app.requestSingleInstanceLock())app.quit();
let win=null,origin='',last='',flushed=false;
const DATA=()=>app.getPath('userData'),BK=()=>path.join(DATA(),'duesheet-data.json'),WS=()=>path.join(DATA(),'window.json');
const readJSON=f=>{try{return JSON.parse(fs.readFileSync(f,'utf8'))}catch(e){return null}};
const cr=require('crypto');
// Gmail sign-in and Google keys are encrypted with a key macOS keeps in the Keychain. Gmail belongs to one Due Sheet account, so each account has its own file.
let user='';
const readSecure=f=>{try{const j=JSON.parse(fs.readFileSync(f,'utf8'));return j.safe?JSON.parse(safeStorage.decryptString(Buffer.from(j.safe,'base64'))):null}catch(e){return null}};
const writeSecure=(f,o)=>{if(!safeStorage.isEncryptionAvailable())throw new Error('The macOS Keychain is not available, so the Gmail sign-in cannot be stored safely.');fs.writeFileSync(f,JSON.stringify({v:2,safe:safeStorage.encryptString(JSON.stringify(o)).toString('base64')}),{mode:0o600})};
function writeAtomic(f,t){const tmp=f+'.tmp';fs.writeFileSync(tmp,t);fs.renameSync(tmp,f)}
const FONT=/https:\/\/fonts\.googleapis\.com\/css2[^"'`]*/g;
function inject(h){const bk=readJSON(BK())||{};
 const s='<script>try{delete Navigator.prototype.serviceWorker}catch(e){}try{const b='+JSON.stringify(bk).replace(/</g,'\\u003c')+';for(const k in b)if(b[k]&&localStorage.getItem(k)===null)localStorage.setItem(k,b[k])}catch(e){}</script>';
 return h.replace('<head>','<head>'+s).replace(FONT,'/fonts/fonts.css')}
function pick(u){const r=path.join(__dirname,'app'),f=path.join(r,path.normalize(u));return f.startsWith(r+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()?f:null}
function listen(srv,p){return new Promise((res,rej)=>{srv.once('error',rej);srv.listen(p,'127.0.0.1',()=>res(srv.address().port))})}
async function serve(){const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/')u='/index.html';
  if(u==='/fonts/fonts.css'||u.startsWith('/fonts/')){}
  const f=pick(u);if(!f){r.writeHead(404);return r.end('not found')}
  let b=fs.readFileSync(f);const ext=path.extname(f);
  if(ext==='.html')b=Buffer.from(inject(b.toString('utf8')));else if(ext==='.js')b=Buffer.from(b.toString('utf8').replace(FONT,'/fonts/fonts.css'));
  r.writeHead(200,{'Content-Type':MIME[ext]||'application/octet-stream','Cache-Control':'no-store'});r.end(b)});
 for(const p of [PORT,PORT+1,PORT+2,0]){try{const port=await listen(srv,p);return port}catch(e){if(e.code!=='EADDRINUSE')throw e}}}
const snap=()=>win&&!win.isDestroyed()?win.webContents.executeJavaScript('(()=>{const o=Object.assign({},localStorage);delete o.ds_tok;return JSON.stringify(o)})()').catch(()=>null):Promise.resolve(null);
async function backup(force){const s=await snap();if(!s||s==='{}'||(s===last&&!force))return;last=s;try{if(!backup.done&&fs.existsSync(BK()))fs.copyFileSync(BK(),BK()+'.bak');backup.done=1;writeAtomic(BK(),s);if(s.includes('"ds_data"'))for(const x of ['.bak','.before-import']){try{const f=BK()+x;if(fs.readFileSync(f,'utf8').includes('"duesheet"'))fs.unlinkSync(f)}catch(e){}}}catch(e){}}
async function exportData(){const s=await snap();if(!s)return;const r=await dialog.showSaveDialog(win,{defaultPath:'DueSheet-backup-'+new Date().toISOString().slice(0,10)+'.json',filters:[{name:'JSON',extensions:['json']}]});if(!r.canceled&&r.filePath)fs.writeFileSync(r.filePath,s)}
async function importData(){const r=await dialog.showOpenDialog(win,{properties:['openFile'],filters:[{name:'JSON',extensions:['json','txt']}]});if(r.canceled||!r.filePaths[0])return;
 let j;try{j=JSON.parse(fs.readFileSync(r.filePaths[0],'utf8'))}catch(e){return dialog.showErrorBox('Import failed','That file is not valid JSON.')}
 const add={};if(j&&Array.isArray(j.tasks))add.duesheet=JSON.stringify(j);else if(j&&(j.duesheet||j.ds_cache))add.duesheet=j.duesheet||j.ds_cache;if(j&&j.ds_data&&j.ds_lock)Object.assign(add,{ds_data:j.ds_data,ds_lock:j.ds_lock});
 if(!Object.keys(add).length)return dialog.showErrorBox('Import failed','No Due Sheet data found in that file.');
 const ok=await dialog.showMessageBox(win,{type:'question',buttons:['Continue','Cancel'],defaultId:0,cancelId:1,message:'Add the tasks in this file to your account?',detail:'Due Sheet opens Accounts, where you press Import under Old tasks. Your current tasks stay.'});if(ok.response!==0)return;
 await win.webContents.executeJavaScript('(()=>{const b='+JSON.stringify(add).replace(/</g,'\\u003c')+';for(const k of ["duesheet","ds_data","ds_lock","ds_old"])localStorage.removeItem(k);for(const k in b)localStorage.setItem(k,b[k]);if(typeof go==="function"&&!document.getElementById("ds-lock"))go("link");else location.reload()})()')}
function menu(){Menu.setApplicationMenu(Menu.buildFromTemplate([{role:'appMenu'},{label:'File',submenu:[{label:'Sign Out',click:()=>win&&win.webContents.executeJavaScript('window.DSLOCK&&DSLOCK.lock()')},{type:'separator'},{label:'Export Data…',click:exportData},{label:'Import Data…',click:importData},{label:'Show Data Folder',click:()=>shell.openPath(DATA())},{type:'separator'},{role:'close'}]},{role:'editMenu'},{role:'viewMenu'},{role:'windowMenu'}]))}
const crypto=cr;
const AUTH_URL=process.env.DS_AUTH_URL||'https://accounts.google.com/o/oauth2/v2/auth',TOKEN_URL=process.env.DS_TOKEN_URL||'https://oauth2.googleapis.com/token',PROFILE_URL=process.env.DS_PROFILE_URL||'https://gmail.googleapis.com/gmail/v1/users/me/profile',REVOKE_URL='https://oauth2.googleapis.com/revoke',SCOPE='https://www.googleapis.com/auth/gmail.readonly';
const KEYS=()=>path.join(DATA(),'gmail-keys.json');
function keys(){for(const f of [KEYS(),path.join(DATA(),'google-desktop.json'),path.join(__dirname,'google-desktop.json')]){let j=null;try{j=f===KEYS()?readSecure(f):readJSON(f)}catch(e){}if(j&&j.clientId&&j.clientSecret)return j}return null}
const AUTHF=()=>path.join(DATA(),'gmail-auth-'+user+'.json'),OLDAUTH=()=>path.join(DATA(),'gmail-auth.json'),b64u=b=>b.toString('base64').replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const loadAuth=()=>user?readSecure(AUTHF()):null;
let pending=null;
async function tokenCall(p){const r=await fetch(TOKEN_URL,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(p)});let j={};try{j=await r.json()}catch(e){}if(!r.ok||j.error)throw new Error(j.error==='invalid_grant'?'invalid_grant: Gmail access expired or was removed. Reconnect Gmail.':(j.error_description||j.error||'Google returned HTTP '+r.status));return j}
function gmailConnect(clientId,clientSecret,remember){return new Promise((resolve,reject)=>{if(!user)return reject(new Error('Sign in to Due Sheet first.'));const f=AUTHF();if(pending)pending.cancel();
 const ver=b64u(crypto.randomBytes(48)),chal=b64u(crypto.createHash('sha256').update(ver).digest()),state=b64u(crypto.randomBytes(16));let to;
 const srv=http.createServer(async(q,r)=>{const u=new URL(q.url,'http://127.0.0.1');if(u.pathname!=='/oauth2callback'){r.writeHead(404);return r.end()}
  const code=u.searchParams.get('code'),err=u.searchParams.get('error');
  const page=(ok,msg)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end('<!doctype html><meta charset=utf-8><title>Due Sheet</title><body style="font:18px system-ui;padding:56px;text-align:center"><h2>'+(ok?'Gmail connected':'Could not connect')+'</h2><p>'+msg+'</p>');clearTimeout(to);try{srv.close()}catch(e){}pending=null;if(win){win.show();win.focus();app.focus({steal:true})}};
  if(u.searchParams.get('state')!==state||err||!code){page(false,'Google said: '+(err||'invalid response')+'. You can close this tab.');return reject(new Error(err||'Sign-in was cancelled'))}
  try{const t=await tokenCall({code,client_id:clientId,client_secret:clientSecret,redirect_uri:'http://127.0.0.1:'+srv.address().port+'/oauth2callback',grant_type:'authorization_code',code_verifier:ver});
   if(!t.refresh_token)throw new Error('Google did not return a refresh token. Remove Due Sheet at myaccount.google.com/permissions and connect again.');
   const a={clientId,clientSecret,refresh:t.refresh_token,access:t.access_token,exp:Date.now()+(t.expires_in-60)*1000,email:''};
   try{const pr=await(await fetch(PROFILE_URL,{headers:{Authorization:'Bearer '+a.access}})).json();a.email=pr.emailAddress||''}catch(e){}
   writeSecure(f,a);if(remember)writeSecure(KEYS(),{clientId,clientSecret});page(true,'You can close this tab and go back to Due Sheet.');resolve({email:a.email})}catch(e){page(false,String(e.message).replace(/</g,'&lt;'));reject(e)}});
 srv.on('error',e=>{pending=null;reject(e)});
 srv.listen(0,'127.0.0.1',()=>{const url=AUTH_URL+'?'+new URLSearchParams({client_id:clientId,redirect_uri:'http://127.0.0.1:'+srv.address().port+'/oauth2callback',response_type:'code',scope:SCOPE,code_challenge:chal,code_challenge_method:'S256',state,access_type:'offline',prompt:'consent'});
  if(process.env.DS_TEST)console.log('AUTH_URL '+url);else shell.openExternal(url)});
 to=setTimeout(()=>{try{srv.close()}catch(e){}pending=null;reject(new Error('Timed out waiting for Google. Try again.'))},300000);pending={cancel(){clearTimeout(to);try{srv.close()}catch(e){}pending=null;reject(new Error('Cancelled: a new sign-in was started'))}}})}
async function gmailToken(){const f=AUTHF(),a=loadAuth();if(!a||!a.refresh)throw new Error('Gmail is not connected. Open Accounts and connect it.');if(a.access&&Date.now()<a.exp)return a.access;
 const t=await tokenCall({client_id:a.clientId,client_secret:a.clientSecret,refresh_token:a.refresh,grant_type:'refresh_token'});a.access=t.access_token;a.exp=Date.now()+(t.expires_in-60)*1000;writeSecure(f,a);return a.access}
async function gmailDisconnect(){if(pending)pending.cancel();const a=loadAuth();try{fs.unlinkSync(AUTHF())}catch(e){}if(a&&a.refresh&&!process.env.DS_TEST)try{await fetch(REVOKE_URL+'?token='+encodeURIComponent(a.refresh),{method:'POST'})}catch(e){}return true}
ipcMain.handle('gmail:connect',(e,id,sec)=>{id=String(id||'').trim();sec=String(sec||'').trim();if(id&&sec)return gmailConnect(id,sec,true);const k=keys();if(!k)throw new Error('No Google keys yet. Paste your client ID and secret first.');return gmailConnect(k.clientId,k.clientSecret,false)});
ipcMain.handle('gmail:token',()=>gmailToken());
ipcMain.handle('gmail:status',()=>{const a=loadAuth();return{connected:!!(a&&a.refresh),email:a&&a.email||'',configured:!!keys()}});
ipcMain.handle('gmail:disconnect',()=>gmailDisconnect());
ipcMain.handle('gmail:forget',async()=>{await gmailDisconnect();try{fs.unlinkSync(KEYS())}catch(e){}return{configured:!!keys()}});
ipcMain.handle('user',(e,id)=>{id=String(id||'').replace(/[^\w-]/g,'');if(id!==user&&pending)pending.cancel();user=id;return true});
// Files from the old app are locked with a key made from the old password. The page sends it after that password opened the old tasks.
ipcMain.handle('adopt',(e,hex)=>{const k=Buffer.from(String(hex||''),'hex');if(k.length!==32||!user)return false;
 const old=f=>{try{const b=Buffer.from(JSON.parse(fs.readFileSync(f,'utf8')).enc,'base64'),d=cr.createDecipheriv('aes-256-gcm',k,b.subarray(0,12));d.setAuthTag(b.subarray(12,28));return JSON.parse(Buffer.concat([d.update(b.subarray(28)),d.final()]).toString('utf8'))}catch(x){return null}};
 const ks=old(KEYS()),au=old(OLDAUTH());if(ks)writeSecure(KEYS(),ks);if(au){if(!loadAuth())writeSecure(AUTHF(),au);fs.unlinkSync(OLDAUTH())}return !!(ks||au)});
ipcMain.handle('gmail:cancel',()=>{if(pending)pending.cancel();return true});
async function start(){const port=await serve();origin='http://localhost:'+port;
 const ses=session.defaultSession;ses.setUserAgent(ses.getUserAgent().replace(/\s*Electron\/\S+/,'').replace(/\s*Due Sheet\/\S+/,'').replace(/\s*due-sheet\/\S+/,''));
 ses.setPermissionRequestHandler((wc,p,cb)=>cb(p==='notifications'));ses.setPermissionCheckHandler((wc,p)=>p==='notifications');
 const ws=readJSON(WS())||{},bounds=ws.bounds&&screen.getAllDisplays().some(d=>{const b=d.bounds,w=ws.bounds;return w.x>=b.x-50&&w.y>=b.y-50&&w.x<b.x+b.width-100&&w.y<b.y+b.height-100})?ws.bounds:{width:1240,height:880};
 win=new BrowserWindow({...bounds,minWidth:380,minHeight:560,title:'Due Sheet',backgroundColor:'#10101B',show:false,webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true,backgroundThrottling:false,spellcheck:false}});
 if(ws.max)win.maximize();win.once('ready-to-show',()=>win.show());
 win.webContents.setWindowOpenHandler(({url})=>{if(/^https:\/\/accounts\.google\.com\//.test(url))return{action:'allow',overrideBrowserWindowOptions:{width:520,height:720,parent:win,autoHideMenuBar:true}};if(/^https?:/.test(url))shell.openExternal(url);return{action:'deny'}});
 win.webContents.on('will-navigate',(e,u)=>{if(!u.startsWith(origin)){e.preventDefault();if(/^https?:/.test(u))shell.openExternal(u)}});
 win.on('close',e=>{if(flushed)return;e.preventDefault();flushed=true;try{writeAtomic(WS(),JSON.stringify({bounds:win.getNormalBounds(),max:win.isMaximized()}))}catch(x){}backup(true).finally(()=>win.close())});
 setInterval(()=>backup(false),4000);await win.loadURL(origin+'/index.html').catch(()=>{})}
app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus()}});
app.on('window-all-closed',()=>app.quit());
app.whenReady().then(()=>{if(process.env.DS_TEST&&process.platform==='linux')safeStorage.setUsePlainTextEncryption(true);menu();start()});
