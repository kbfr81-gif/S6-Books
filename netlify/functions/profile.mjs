// Small private-prototype username/password progress API for Netlify Functions.
// This is NOT an identity provider and is not suitable for high-risk/personal data.
import { getStore } from '@netlify/blobs';
import { createHash, createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCb);
const secret = () => process.env.S6_SESSION_SECRET || '';
const json = (data, status=200) => new Response(JSON.stringify(data), { status,
 headers:{ 'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff' }});
const error = (message, code=400) => json({error:message}, code);
const now = () => Date.now();
const normalize = (value) => String(value||'').normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase('en');
function accountKey(name){return 'accounts/'+createHash('sha256').update(normalize(name)).digest('hex');}
function validName(name){return name.length>=2&&name.length<=40 && /^[\p{L}\p{N} ._\-]+$/u.test(name);}
function tokenSign(body){return createHmac('sha256',secret()).update(body).digest('base64url');}
function createToken(key){const p=Buffer.from(JSON.stringify({key,exp:now()+7*24*3600*1000})).toString('base64url');return p+'.'+tokenSign(p);}
function verifyToken(token){
 if(!token||typeof token!=='string'||token.length>1600)return null;
 const [p,s,...rest]=token.split('.');if(!p||!s||rest.length)return null;
 const expected=Buffer.from(tokenSign(p));const received=Buffer.from(s);
 if(expected.length!==received.length||!timingSafeEqual(expected,received))return null;
 try{const payload=JSON.parse(Buffer.from(p,'base64url').toString('utf8'));
  if(typeof payload.key!=='string'||!/^accounts\/[0-9a-f]{64}$/.test(payload.key)||typeof payload.exp!=='number'||payload.exp<now())return null;
  return payload.key;
 }catch{return null}
}
async function keyHash(password,salt){return (await scrypt(password,Buffer.from(salt,'hex'),64)).toString('hex');}
function compareHex(a,b){if(!a||!b||a.length!==b.length)return false;try{return timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'))}catch{return false}}
function sanitizedProgress(p){
 if(!p||Array.isArray(p)||typeof p!=='object')throw Error('invalid-progress');
 const out={redDone:{},greenDone:{},yellowDone:{},greenState:{},work:{}};
 for(const tag of ['redDone','greenDone','yellowDone']){
  const data=p[tag]||{};if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).length>550)throw Error('invalid-progress');
  for(const [k,v] of Object.entries(data))if(k.length<=100&&typeof v==='boolean')out[tag][k]=v;
 }
 const green=p.greenState||{};if(!green||typeof green!=='object'||Array.isArray(green)||Object.keys(green).length>15)throw Error('invalid-progress');
 for(const [key,items] of Object.entries(green)){
  if(key.length>20||!Array.isArray(items)||items.length>120)throw Error('invalid-progress');
  out.greenState[key]=items.filter(x=>x&&typeof x.text==='string'&&x.text.length<=300).map(x=>({text:x.text,done:!!x.done}));
 }
 const work=p.work||{};if(!work||typeof work!=='object'||Array.isArray(work)||Object.keys(work).length>525)throw Error('invalid-progress');
 for(const [k,entry] of Object.entries(work)){
  if(!/^(green|red|yellow):[a-zA-Z0-9:-]{1,95}$/.test(k)||!entry||typeof entry!=='object'||Array.isArray(entry))continue;
  const answer=typeof entry.answer==='string'?entry.answer.slice(0,4000):'';
  out.work[k]={answer,hasPhoto:!!entry.hasPhoto,updatedAt:Number.isFinite(entry.updatedAt)?entry.updatedAt:0};
 }
 return out;
}
function validPhotoID(id){return typeof id==='string' && /^(green|red|yellow):[a-zA-Z0-9:-]{1,95}$/.test(id)}
function photoKey(doc,id){return 'photos/'+doc.uid+'/'+id}
function publicUser(doc){return {uid:doc.uid,name:doc.name};}
const store = () => getStore({name:'s6-books-accounts',consistency:'strong'});
export default async function handler(request){
 if(request.method==='GET')return json({ok:secret().length>=32});
 if(request.method!=='POST')return error('method',405);
 if(secret().length<32)return error('offline',503);
 if(Number(request.headers.get('content-length')||'0')>1250000)return error('too-large',413);
 let input;try{const body=await request.text();if(body.length>1250000)return error('too-large',413);input=JSON.parse(body)}catch{return error('invalid-json')}
 if(!input||typeof input!=='object')return error('invalid-json');
 const action=input.action; if(!['signup','login','save','load','logout','photoSave','photoLoad','photoRemove'].includes(action))return error('invalid-action');
 try{
  const blobs=store();
  if(action==='signup'||action==='login'){
   const name=String(input.name||'').normalize('NFKC').trim().replace(/\s+/g,' ');
   const pwd=input.password;
   if(!validName(name)||typeof pwd!=='string'||pwd.length<8||pwd.length>128)return error('invalid',400);
   const key=accountKey(name);const existing=await blobs.get(key,{type:'json'});
   if(action==='signup'){
    if(existing)return error('exists',409);
    const salt=randomBytes(24).toString('hex');const hash=await keyHash(pwd,salt);
    const doc={uid:key.slice(9),name,salt,hash,failed:0,lockedUntil:0,progress:{redDone:{},greenDone:{},greenState:{},yellowDone:{},work:{}}};
    await blobs.set(key,JSON.stringify(doc));return json({user:publicUser(doc),token:createToken(key),progress:doc.progress},201);
   }
   if(!existing)return error('invalid',401);
   if((existing.lockedUntil||0)>now())return error('rate',429);
   const hashed=await keyHash(pwd,existing.salt);
   if(!compareHex(hashed,existing.hash)){
    existing.failed=(existing.failed||0)+1;
    if(existing.failed>=8){existing.failed=0;existing.lockedUntil=now()+15*60*1000}
    await blobs.set(key,JSON.stringify(existing));return error('invalid',401);
   }
   if(existing.failed||existing.lockedUntil){existing.failed=0;existing.lockedUntil=0;await blobs.set(key,JSON.stringify(existing))}
   return json({user:publicUser(existing),token:createToken(key),progress:existing.progress||{redDone:{},greenDone:{},greenState:{},yellowDone:{},work:{}}});
  }
  const auth=request.headers.get('Authorization')||'';
  const key=verifyToken(auth.startsWith('Bearer ')?auth.slice(7):'');if(!key)return error('session',401);
  const doc=await blobs.get(key,{type:'json'});if(!doc)return error('session',401);
  if(action==='photoSave'||action==='photoLoad'||action==='photoRemove'){
   if(!validPhotoID(input.id))return error('invalid-photo',400);
   const keyPhoto=photoKey(doc,input.id);
   if(action==='photoRemove'){await blobs.delete(keyPhoto);return json({ok:true})}
   if(action==='photoLoad'){const data=await blobs.get(keyPhoto,{type:'text'});return json({data:data||null})}
   const data=input.data;
   if(typeof data!=='string'||data.length>530000||!/^data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/.test(data))return error('invalid-photo',400);
   const buf=Buffer.from(data.split(',')[1],'base64');if(buf.length>395000)return error('too-large',413);
   await blobs.set(keyPhoto,data);return json({ok:true});
  }
  if(action==='logout')return json({ok:true}); // client deletes its token; valid until 7-day expiry.
  if(action==='load')return json({user:publicUser(doc),progress:doc.progress||{redDone:{},greenDone:{},greenState:{},yellowDone:{},work:{}}});
  if(action==='save'){
   let progress;try{progress=sanitizedProgress(input.progress)}catch{return error('invalid-progress',400)}
   doc.progress=progress;await blobs.set(key,JSON.stringify(doc));return json({ok:true});
  }
 }catch(err){console.error('S6 profile error',String(err?.message||err));return error('offline',503)}
 return error('invalid-action');
}
