import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const require=createRequire(import.meta.url);
const { chromium } = require(execSync('npm root -g').toString().trim()+'/playwright');
import { TEST_ADMIN, TEST_PW, TEST_CODE } from './server.mjs';
const base='http://127.0.0.1:8099/';
let pass=0,fail=0; const ok=(c,m)=>{(c?pass++:fail++);console.log((c?'ok  ':'FAIL')+' '+m)};
const block=async p=>{await p.route(/accounts\.google\.com|fonts\.googleapis\.com|fonts\.gstatic\.com|gmail\.googleapis/,r=>r.abort())};
const b=await chromium.launch();
async function fresh(){const c=await b.newContext({viewport:{width:1280,height:900}});const p=await c.newPage();await block(p);
 p.on('pageerror',e=>{if(!/ServiceWorker|Notification/.test(e.message))console.log('   pageerror:',e.message)});return {c,p}}
// ---- 1. student signup ----
{const {c,p}=await fresh();await p.goto(base);await p.waitForSelector('#ds-lock #nm');
 await p.fill('#nm','Student1');await p.fill('#p1','secret1');await p.fill('#p2','secret1');await p.click('#go');
 await p.waitForSelector('#cp.on',{timeout:8000}).catch(()=>{});
 await p.waitForTimeout(400);
 // web shows "Continue with Google"; skip it
 if(await p.$('#sk')) await p.click('#sk');
 await p.waitForFunction(()=>!document.getElementById('ds-lock')&&document.querySelector('#tabs button'),{timeout:9000});
 ok(true,'student signup -> app booted');
 const tok=await p.evaluate(()=>localStorage.ds_tok); ok(!!tok,'student token stored');
 const nmv=await p.evaluate(()=>localStorage.ds_name); ok(nmv==='Student1','ds_name stored');
 // resume: reload should skip the room
 await p.reload();await p.waitForFunction(()=>!document.getElementById('ds-lock')&&document.querySelector('#tabs button'),{timeout:9000}).then(()=>ok(true,'reload auto-resumes into app (no room)')).catch(()=>ok(false,'reload auto-resume'));
 await c.close();}
// ---- 2. admin login + dashboard ----
let eidReset=false;
{const {c,p}=await fresh();await p.goto(base);await p.waitForSelector('#ds-lock #nm');
 await p.click('#mode'); // switch to sign-in
 await p.waitForSelector('#p1');await p.fill('#nm',TEST_ADMIN);await p.fill('#p1',TEST_PW);await p.click('#go');await p.click('#cp.on #sk');await p.click('#adbtn');
 await p.waitForSelector('#adm',{timeout:9000});ok(true,'admin login -> admin dashboard');
 await p.waitForSelector('.a-card');
 const names=await p.$$eval('.a-card .a-top b',els=>els.map(e=>e.textContent));
 ok(names.includes(TEST_ADMIN)&&names.includes('Student1'),'dashboard lists admin + student ('+names.join(', ')+')');
 // view-as Eason
 await p.click('[data-act="view"][data-name="Student1"]');
 await p.waitForSelector('#adm-modal',{state:'visible',timeout:5000});
 const vis=await p.evaluate(()=>getComputedStyle(document.getElementById('adm-modal')).display); ok(vis==='flex','view-as modal opens');
 await p.click('#mclose');
 // reset Eason via prompt override
 
  // no native dialog since we overrode prompt
 await p.click('[data-act="reset"][data-name="Student1"]');await p.fill('#npw','newpass9');await p.click('#nok');
 await p.waitForFunction(()=>{const t=document.getElementById('adm-toast');return t&&/reset/i.test(t.textContent)},{timeout:5000}).then(()=>ok(true,'admin reset student password (toast)')).catch(()=>ok(false,'reset toast'));
 eidReset=true;
 await c.close();}
// ---- 3. old vs new student password after reset ----
{const r1=await fetch('http://127.0.0.1:8777/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Student1',password:'secret1'})});ok(r1.status===401,'old student password rejected after reset');
 const r2=await fetch('http://127.0.0.1:8777/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Student1',password:'newpass9'})});ok(r2.status===200,'new student password works after reset');}
// ---- 4. create-admin via gate code in UI ----
{const {c,p}=await fresh();await p.goto(base);await p.waitForSelector('#ds-lock #nm');
 await p.waitForTimeout(500); // allow /api/public to reveal admin toggle
 ok(await p.$('#adtog')&&!(await p.$eval('#adtog',e=>e.hidden)),'“Create an admin account” offered when open');
 await p.click('#adtog');await p.fill('#nm','Teacher2');await p.fill('#p1','secret1');await p.fill('#p2','secret1');await p.fill('#acode',TEST_CODE);await p.click('#go');await p.click('#cp.on #sk');await p.click('#adbtn');
 await p.waitForSelector('#adm',{timeout:9000}).then(()=>ok(true,'correct admin code -> admin dashboard')).catch(()=>ok(false,'admin code create'));
 await c.close();}
// ---- 5. wrong admin code ----
{const {c,p}=await fresh();await p.goto(base);await p.waitForSelector('#ds-lock #nm');await p.waitForTimeout(400);
 await p.click('#adtog');await p.fill('#nm','Teacher3');await p.fill('#p1','secret1');await p.fill('#p2','secret1');await p.fill('#acode','NOPE');await p.click('#go');
 await p.waitForFunction(()=>/admin code/i.test(document.getElementById('er')?.textContent||''),{timeout:6000}).then(()=>ok(true,'wrong admin code shows error, stays on login')).catch(()=>ok(false,'wrong code error'));
 await c.close();}
// ---- 6. too many wrong passwords ----
{const {c,p}=await fresh();await p.goto(base);await p.waitForSelector('#ds-lock #nm');await p.click('#mode');
 await p.fill('#nm','Student1');
 for(let i=0;i<6;i++){await p.fill('#p1','wrong-pw-'+i);await p.click('#go');await p.waitForFunction(()=>!document.getElementById('go').disabled&&document.getElementById('er').textContent,{timeout:6000})}
 ok(/^Too many wrong tries\. Try again in 15 minutes\.$/.test(await p.textContent('#er')),'sixth wrong password shows the wait time');
 await c.close();}
console.log('\n'+pass+' passed, '+fail+' failed');
await b.close();process.exit(fail?1:0);
