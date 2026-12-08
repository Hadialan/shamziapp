import express from 'express'; import cors from 'cors'; import jwt from 'jsonwebtoken';
import fs from 'fs'; import crypto from 'crypto'; import path from 'path'; import {fileURLToPath} from 'url';
const {PORT=5000,ADMIN_USER,ADMIN_PASS,JWT_SECRET}=process.env;
if(!ADMIN_USER||!ADMIN_PASS||!JWT_SECRET){console.error('Set ADMIN_USER, ADMIN_PASS, and JWT_SECRET before starting the server.');process.exit(1)}
const dir=path.dirname(fileURLToPath(import.meta.url)), F=path.join(dir,'data.json');
const isVercel=process.env.VERCEL==='1';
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
 settings:{heroTitle:'Explore the World Together',heroText:'Discover breathtaking destinations, create unforgettable memories, and let Shamzi plan your next adventure.',phone:'',email:''},
 destinations:[['Asia','Thailand',g('#7fd0d8','#2f7a4e')],['Asia','Japan',g('#a6c8f0','#d8564a')],['Asia','Bali',g('#8ac0e8','#2f6a3a')],['Asia','Dubai',g('#f0a868','#1d2e56')],
  ['Europe','Santorini',g('#7fb4e8','#2a6fd0')],['Europe','Paris',g('#e8b27a','#6b7a99')],['North America','Banff',g('#9cc4ee','#2a6a4a')],
  ['South America','Machu Picchu',g('#9cc4e8','#4e9a6a')],['Africa','Safari, Kenya',g('#f4b66a','#8a5a2a')],['Oceania','Sydney',g('#8ac0f0','#2a5a9a')]]
  .map(([region,name,bg])=>({id:crypto.randomUUID(),region,name,bg,image:''})),
 services:defaultServices,enquiries:[]};
if(!fs.existsSync(F)&&!isVercel)fs.writeFileSync(F,JSON.stringify(seed,null,2));
const db=()=>fs.existsSync(F)?JSON.parse(fs.readFileSync(F,'utf8')):JSON.parse(JSON.stringify(seed)), save=d=>fs.writeFileSync(F,JSON.stringify(d,null,2));
const s=(v,n=500)=>String(v??'').trim().slice(0,n);

const app=express(); app.use(cors()); app.use(express.json({limit:'100kb'}));
const auth=(req,res,next)=>{try{jwt.verify((req.headers.authorization||'').replace('Bearer ',''),JWT_SECRET);next()}catch{res.status(401).json({error:'Please log in again'})}};
const wrap=fn=>(req,res)=>{try{fn(req,res)}catch(e){res.status(500).json({error:'Server error'})}};

// public
app.get('/api/destinations',wrap((q,r)=>r.json(db().destinations)));
app.get('/api/settings',wrap((q,r)=>r.json(db().settings)));
app.get('/api/services',wrap((q,r)=>r.json(db().services||defaultServices)));
app.post('/api/enquiries',wrap((req,res)=>{
 const b=req.body||{}, e={id:crypto.randomUUID(),name:s(b.name,100),phone:s(b.phone,30),email:s(b.email,120),dest:s(b.dest,100),date:s(b.date,20),pax:Number(b.pax)||1,notes:s(b.notes,1000),status:'new',createdAt:new Date().toISOString()};
 if(!e.name||!e.phone||!/^\S+@\S+\.\S+$/.test(e.email))return res.status(400).json({error:'Name, phone and a valid email are required'});
 const d=db(); d.enquiries.unshift(e); save(d); res.status(201).json({ok:true});
}));

// admin
app.post('/api/login',(req,res)=>{const {username,password}=req.body||{};
 if(username===ADMIN_USER&&password===ADMIN_PASS)return res.json({token:jwt.sign({role:'admin'},JWT_SECRET,{expiresIn:'8h'})});
 res.status(401).json({error:'Wrong username or password'})});
app.get('/api/admin/enquiries',auth,wrap((q,r)=>r.json(db().enquiries)));
app.patch('/api/admin/enquiries/:id',auth,wrap((req,res)=>{const d=db(),e=d.enquiries.find(x=>x.id===req.params.id);
 if(!e||!['new','contacted','booked','closed'].includes(req.body.status))return res.status(400).json({error:'Invalid request'});e.status=req.body.status;save(d);res.json(e)}));
app.delete('/api/admin/enquiries/:id',auth,wrap((req,res)=>{const d=db();d.enquiries=d.enquiries.filter(x=>x.id!==req.params.id);save(d);res.json({ok:true})}));
app.post('/api/admin/destinations',auth,wrap((req,res)=>{const b=req.body||{};if(!s(b.name)||!s(b.region))return res.status(400).json({error:'Region and name are required'});
 const d=db(),x={id:crypto.randomUUID(),region:s(b.region,40),name:s(b.name,60),image:s(b.image,500),bg:g('#7fb4e8','#1d2e56')};d.destinations.push(x);save(d);res.status(201).json(x)}));
app.put('/api/admin/destinations/:id',auth,wrap((req,res)=>{const d=db(),x=d.destinations.find(v=>v.id===req.params.id);if(!x)return res.status(404).json({error:'Not found'});
 const b=req.body||{};x.region=s(b.region,40)||x.region;x.name=s(b.name,60)||x.name;x.image=s(b.image,500);save(d);res.json(x)}));
app.delete('/api/admin/destinations/:id',auth,wrap((req,res)=>{const d=db();d.destinations=d.destinations.filter(x=>x.id!==req.params.id);save(d);res.json({ok:true})}));
app.put('/api/admin/services',auth,wrap((req,res)=>{
 const services=req.body;
 if(!Array.isArray(services)||services.length>30)return res.status(400).json({error:'Services must be a list of up to 30 items'});
 const d=db();d.services=services.map(item=>({icon:s(item.icon,12),title:s(item.title,80),description:s(item.description,240)})).filter(item=>item.title);
 save(d);res.json(d.services);
}));
app.put('/api/admin/settings',auth,wrap((req,res)=>{const d=db(),b=req.body||{};
 d.settings={heroTitle:s(b.heroTitle,80),heroText:s(b.heroText,300),phone:s(b.phone,30),email:s(b.email,120)};save(d);res.json(d.settings)}));

// serve built React app in production
const dist=path.join(dir,'../client/dist');
if(fs.existsSync(dist)){app.use(express.static(dist));app.get('*',(q,r)=>r.sendFile(path.join(dist,'index.html')))}
app.listen(PORT,()=>console.log(`Shamzi server on http://localhost:${PORT}`));
