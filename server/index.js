import express from 'express'; import cors from 'cors'; import jwt from 'jsonwebtoken';
import {neon} from '@neondatabase/serverless';
import fs from 'fs'; import crypto from 'crypto'; import path from 'path'; import {fileURLToPath} from 'url';
const {PORT=5000,ADMIN_USER,ADMIN_PASS,JWT_SECRET}=process.env;
const dir=path.dirname(fileURLToPath(import.meta.url)), F=path.join(dir,'data.json');
const isVercel=process.env.VERCEL==='1';
const defaultContactPhone='+971569073866';
const defaultContactEmail='infoshamzitours@gmail.com';
const databaseUrl=process.env.DATABASE_URL||process.env.POSTGRES_URL;
const sql=databaseUrl?neon(databaseUrl):null;
const g=(a,b)=>`linear-gradient(${a},${b})`;
const defaultServices=[
 {icon:'✈️',title:'Flight tickets',description:'Find the right flights for your route and budget.'},
 {icon:'🏨',title:'Hotel booking',description:'Comfortable stays selected around your plans.'},
 {icon:'🛂',title:'Visa assistance',description:'Guidance to help you prepare your visa application.'},
 {icon:'🛡️',title:'Travel insurance',description:'Travel with added confidence and support.'},
 {icon:'🌴',title:'Holiday packages',description:'Thoughtfully planned trips for every kind of traveller.'},
 {icon:'📄',title:'Certificate attestation',description:'Support with document attestation requirements.'}
];
const seed={
 settings:{heroTitle:'Explore the World Together',heroText:'Discover breathtaking destinations, create unforgettable memories, and let Shamzi plan your next adventure.',phone:defaultContactPhone,email:defaultContactEmail},
 destinations:[['Asia','Thailand',g('#7fd0d8','#2f7a4e')],['Asia','Japan',g('#a6c8f0','#d8564a')],['Asia','Bali',g('#8ac0e8','#2f6a3a')],['Asia','Dubai',g('#f0a868','#1d2e56')],
  ['Europe','Santorini',g('#7fb4e8','#2a6fd0')],['Europe','Paris',g('#e8b27a','#6b7a99')],['North America','Banff',g('#9cc4ee','#2a6a4a')],
  ['South America','Machu Picchu',g('#9cc4e8','#4e9a6a')],['Africa','Safari, Kenya',g('#f4b66a','#8a5a2a')],['Oceania','Sydney',g('#8ac0f0','#2a5a9a')]]
  .map(([region,name,bg])=>({id:crypto.randomUUID(),region,name,bg,image:''})),
 services:defaultServices,enquiries:[]};
if(!sql&&!isVercel&&!fs.existsSync(F))fs.writeFileSync(F,JSON.stringify(seed,null,2));
const readLocal=()=>fs.existsSync(F)?JSON.parse(fs.readFileSync(F,'utf8')):JSON.parse(JSON.stringify(seed));
const saveLocal=d=>fs.writeFileSync(F,JSON.stringify(d,null,2));
let storeReady;
const missingDatabase=()=>Object.assign(new Error('Persistent storage is not configured. Set DATABASE_URL or POSTGRES_URL.'),{statusCode:503});
async function ensureStore(){
 if(!sql){if(isVercel)throw missingDatabase();return}
 if(!storeReady)storeReady=(async()=>{
  await sql`CREATE TABLE IF NOT EXISTS shamzi_app_state (id INTEGER PRIMARY KEY CHECK (id=1), state JSONB NOT NULL, version BIGINT NOT NULL DEFAULT 0)`;
  await sql`INSERT INTO shamzi_app_state (id,state) VALUES (1,${JSON.stringify(seed)}::jsonb) ON CONFLICT (id) DO NOTHING`;
 })().catch(error=>{storeReady=undefined;throw error});
 await storeReady;
}
const parseState=value=>typeof value==='string'?JSON.parse(value):value;
async function readState(){
 if(!sql){await ensureStore();return readLocal()}
 await ensureStore();
 const rows=await sql`SELECT state FROM shamzi_app_state WHERE id=1`;
 if(!rows.length)throw new Error('Persistent application state is missing.');
 return parseState(rows[0].state);
}
async function updateState(change){
 if(!sql){await ensureStore();const state=readLocal(),result=change(state);saveLocal(state);return result}
 await ensureStore();
 for(let attempt=0;attempt<5;attempt++){
  const rows=await sql`SELECT state,version FROM shamzi_app_state WHERE id=1`;
  if(!rows.length)throw new Error('Persistent application state is missing.');
  const state=parseState(rows[0].state),result=change(state);
  const saved=await sql`UPDATE shamzi_app_state SET state=${JSON.stringify(state)}::jsonb,version=version+1 WHERE id=1 AND version=${rows[0].version} RETURNING version`;
  if(saved.length)return result;
 }
 throw Object.assign(new Error('State changed concurrently; please retry the request.'),{statusCode:409});
}
const s=(v,n=500)=>String(v??'').trim().slice(0,n);

const app=express(); app.use(cors()); app.use(express.json({limit:'100kb'}));
const auth=(req,res,next)=>{
 if(!JWT_SECRET)return res.status(503).json({error:'Admin authentication is not configured'});
 try{jwt.verify((req.headers.authorization||'').replace('Bearer ',''),JWT_SECRET);next()}catch{return res.status(401).json({error:'Please log in again'})}
};
const wrap=fn=>(req,res)=>Promise.resolve().then(()=>fn(req,res)).catch(error=>{
 console.error('API request failed',error);
 const status=error.statusCode||500;
 res.status(status).json({error:status===500?'Server error':error.message});
});

// public
app.get('/api/destinations',wrap(async(q,r)=>r.json((await readState()).destinations)));
app.get('/api/settings',wrap(async(q,r)=>{
 const settings=(await readState()).settings;
 r.json({...settings,phone:settings.phone||defaultContactPhone,email:settings.email||defaultContactEmail});
}));
app.get('/api/services',wrap(async(q,r)=>r.json((await readState()).services||defaultServices)));
app.post('/api/enquiries',wrap((req,res)=>{
 const b=req.body||{}, e={id:crypto.randomUUID(),name:s(b.name,100),phone:s(b.phone,30),email:s(b.email,120),dest:s(b.dest,100),date:s(b.date,20),pax:Number(b.pax)||1,notes:s(b.notes,1000),status:'new',createdAt:new Date().toISOString()};
 if(!e.name||!e.phone||!/^\S+@\S+\.\S+$/.test(e.email))return res.status(400).json({error:'Name, phone and a valid email are required'});
 return updateState(d=>{d.enquiries.unshift(e)}).then(()=>res.status(201).json({ok:true}));
}));

// admin
app.post('/api/login',(req,res)=>{const {username,password}=req.body||{};
 if(!ADMIN_USER||!ADMIN_PASS||!JWT_SECRET)return res.status(503).json({error:'Admin authentication is not configured'});
 if(username===ADMIN_USER&&password===ADMIN_PASS)return res.json({token:jwt.sign({role:'admin'},JWT_SECRET,{expiresIn:'8h'})});
 res.status(401).json({error:'Wrong username or password'})});
app.get('/api/admin/enquiries',auth,wrap(async(q,r)=>r.json((await readState()).enquiries)));
app.patch('/api/admin/enquiries/:id',auth,wrap(async(req,res)=>{
 if(!['new','contacted','booked','closed'].includes(req.body.status))return res.status(400).json({error:'Invalid request'});
 const e=await updateState(d=>{const item=d.enquiries.find(x=>x.id===req.params.id);if(!item)return null;item.status=req.body.status;return item});
 if(!e)return res.status(400).json({error:'Invalid request'});
 res.json(e);
}));
app.delete('/api/admin/enquiries/:id',auth,wrap(async(req,res)=>{
 await updateState(d=>{d.enquiries=d.enquiries.filter(x=>x.id!==req.params.id)});
 res.json({ok:true});
}));
app.post('/api/admin/destinations',auth,wrap(async(req,res)=>{const b=req.body||{};if(!s(b.name)||!s(b.region))return res.status(400).json({error:'Region and name are required'});
 const x={id:crypto.randomUUID(),region:s(b.region,40),name:s(b.name,60),image:s(b.image,500),bg:g('#7fb4e8','#1d2e56')};
 await updateState(d=>{d.destinations.push(x)});res.status(201).json(x)}));
app.put('/api/admin/destinations/:id',auth,wrap(async(req,res)=>{
 const b=req.body||{},result=await updateState(d=>{
  const x=d.destinations.find(v=>v.id===req.params.id);if(!x)return false;
  x.region=s(b.region,40)||x.region;x.name=s(b.name,60)||x.name;x.image=s(b.image,500);return x;
 });
 if(!result)return res.status(404).json({error:'Not found'});
 res.json(result);
}));
app.delete('/api/admin/destinations/:id',auth,wrap(async(req,res)=>{
 await updateState(d=>{d.destinations=d.destinations.filter(x=>x.id!==req.params.id)});
 res.json({ok:true});
}));
app.put('/api/admin/services',auth,wrap((req,res)=>{
 const services=req.body;
 if(!Array.isArray(services)||services.length>30)return res.status(400).json({error:'Services must be a list of up to 30 items'});
 return updateState(d=>{d.services=services.map(item=>({icon:s(item.icon,12),title:s(item.title,80),description:s(item.description,240)})).filter(item=>item.title);return d.services})
  .then(saved=>res.json(saved));
}));
app.put('/api/admin/settings',auth,wrap(async(req,res)=>{const b=req.body||{};
 const settings={heroTitle:s(b.heroTitle,80),heroText:s(b.heroText,300),phone:s(b.phone,30),email:s(b.email,120)};
 await updateState(d=>{d.settings=settings});
 res.json(settings);
}));

// serve built React app in production
const dist=path.join(dir,'../client/dist');
if(fs.existsSync(dist)){app.use(express.static(dist));app.get('*',(q,r)=>r.sendFile(path.join(dist,'index.html')))}
if(!isVercel)app.listen(PORT,()=>console.log(`Shamzi server on http://localhost:${PORT}`));

export default app;
