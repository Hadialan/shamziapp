import {useEffect,useState} from 'react';

const api=async(p,o={},t)=>{
  const r=await fetch('/api'+p,{...o,headers:{'Content-Type':'application/json',...(t&&{Authorization:'Bearer '+t})},body:o.body&&JSON.stringify(o.body)});
  const j=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(j.error||'Request failed');
  return j;
};
const bgOf=d=>d.image?`url(${d.image}) center/cover`:d.bg;
const defaultContactPhone='+971569073866';
const defaultServices=[
  {icon:'✈️',title:'Flight tickets',description:'Find the right flights for your route and budget.'},
  {icon:'🏨',title:'Hotel booking',description:'Comfortable stays selected around your plans.'},
  {icon:'🛂',title:'Visa assistance',description:'Guidance to help you prepare your visa application.'},
  {icon:'🛡️',title:'Travel insurance',description:'Travel with added confidence and support.'},
  {icon:'🌴',title:'Holiday packages',description:'Thoughtfully planned trips for every kind of traveller.'},
  {icon:'📄',title:'Certificate attestation',description:'Support with document attestation requirements.'}
];

export default function App(){
  return location.pathname.startsWith('/admin')?<Admin/>:<Home/>;
}

/* ---------------- Public site ---------------- */
function Home(){
  const [dests,setDests]=useState([]),[set,setSet]=useState({}),[services,setServices]=useState(defaultServices),[region,setRegion]=useState('Asia');
  const [menu,setMenu]=useState(false),[solid,setSolid]=useState(false);
  const [f,setF]=useState({name:'',phone:'',email:'',dest:'',date:'',pax:2,notes:''}),[msg,setMsg]=useState(''),[sentEnquiry,setSentEnquiry]=useState(null);
  useEffect(()=>{api('/destinations').then(setDests);api('/settings').then(setSet);api('/services').then(setServices).catch(()=>{});
    const h=()=>setSolid(scrollY>40);addEventListener('scroll',h);return()=>removeEventListener('scroll',h)},[]);
  const regions=[...new Set(dests.map(d=>d.region))];
  const contactPhone=set.phone||defaultContactPhone;
  const whatsappNumber=contactPhone.replace(/\D/g,'');
  const whatsappHref=message=>`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
  const upd=k=>e=>setF({...f,[k]:e.target.value});
  const submit=async e=>{e.preventDefault();setMsg('');setSentEnquiry(null);
    const message=[
      'New Shamzi Tours & Travels enquiry',
      `Name: ${f.name}`,
      `Phone: ${f.phone}`,
      `Email: ${f.email}`,
      `Destination: ${f.dest||'Not sure yet'}`,
      `Travel date: ${f.date||'Not specified'}`,
      `Travellers: ${f.pax}`,
      `Notes: ${f.notes||'None'}`
    ].join('\n');
    let emailHref=null;
    const adminEmail=(set.email||'').trim();
    if(/^\S+@\S+\.\S+$/.test(adminEmail)){
      emailHref=`mailto:${encodeURIComponent(adminEmail)}?subject=${encodeURIComponent('New Shamzi Tours & Travels enquiry')}&body=${encodeURIComponent(message)}`;
    }
    try{await api('/enquiries',{method:'POST',body:f})}
    catch(err){setMsg(err.message);return}
    const whatsappUrl=whatsappNumber?whatsappHref(message):null;
    setMsg(emailHref
      ?`Thanks ${f.name.split(' ')[0]}, your enquiry is saved. Review and send the WhatsApp message and email draft.`
      :`Thanks ${f.name.split(' ')[0]}, your enquiry is saved. Configure the admin contact email in Site settings to enable email drafts.`);
    setSentEnquiry({whatsappUrl,emailHref});
    if(whatsappUrl)window.open(whatsappUrl,'_blank','noopener,noreferrer');
    if(emailHref)window.open(emailHref,'_blank','noopener,noreferrer');
    setF({...f,name:'',phone:'',email:'',notes:''})};
  return(<>
    <header className={solid?'solid':''}><div className="wrap"><nav>
      <a className="logo" href="#home"><img src="/logo.png" alt="Shamzi Tours & Travels"/></a>
      <ul className={'links'+(menu?' open':'')} onClick={()=>setMenu(false)}>
        <li><a href="#home" className="active">Home</a></li><li><a href="#services">Services</a></li><li><a href="#destinations">Destinations</a></li>
        <li><a href="#about">About</a></li><li><a href="#plan">Contact</a></li></ul>
      <a className="btn" href="#plan">Plan your trip</a>
      <button className="menu" onClick={()=>setMenu(!menu)} aria-label="Menu">☰</button></nav></div></header>

    <section className="hero" id="home"><div className="wrap"><div>
      <h1>{set.heroTitle||'Explore the World Together'}</h1><p>{set.heroText}</p>
      <a className="btn" href="#destinations">Explore destinations →</a></div>
      <div className="stack"><img className="photo a" src="/photo.a.jpg" alt="Santorini, Greece"/><img className="photo b" src="/photo.b.jpg" alt="Banff, Canada"/></div></div></section>

    <main className="wrap">
      <div className="features">{[['✈️','Best price guarantee','The best deals for your dream trip.'],['🛡️','Safe & secure','Your safety is our priority.'],['🎧','24/7 support',"We're always here to help."],['🧭','Expert guides','Local experts for real experiences.']]
        .map(([i,t,s])=><div className="feat" key={t}><i>{i}</i><div><b>{t}</b><small>{s}</small></div></div>)}</div>
      <section className="services" id="services"><div className="services-head"><h2>Our <span>Services</span></h2><div className="bar"/><p>Everything you need for a smooth and memorable journey.</p></div>
        <div className="service-grid">{services.map(({icon,title,description})=><a className="service-card" key={title}
          href={whatsappNumber?whatsappHref(`Hello Shamzi Tours & Travels, I'm interested in ${title}. Please share more details.`):'#plan'}
          target={whatsappNumber?'_blank':undefined} rel={whatsappNumber?'noopener noreferrer':undefined}>
          <div className="service-icon" aria-hidden="true">{icon}</div><h3>{title}</h3><p>{description}</p>
          <span className="service-action">{whatsappNumber?'Click':'Contact us'} <span aria-hidden="true">→</span></span>
        </a>)}</div>
      </section>
      <section className="about" id="about"><div className="img"/><div><h2>About <span>Us</span></h2><div className="bar"/>
        <p>At Shamzi Tours &amp; Travels, we believe travel is more than visiting new places. It's about discovering new perspectives, meeting new people and experiencing the beauty of our world. Our team crafts personalised trips that match your dreams, budget and style.</p>
        <div className="stats"><div><i>🤍</i><b>Trusted</b><small>by travellers</small></div><div><i>👥</i><b>1000+</b><small>Happy clients</small></div><div><i>🌐</i><b>Global</b><small>destinations</small></div></div></div></section>
    </main>

    <section className="plan" id="plan"><div className="wrap"><div className="head"><h2>Plan your <span>trip</span></h2><div className="bar"/>
      <p style={{color:'var(--muted)'}}>Tell us where you want to go. We'll reply with a tailored plan.</p>
      <p className="contact-call">Contact: <a href={`tel:${whatsappNumber}`}>{contactPhone}</a></p></div>
      <form onSubmit={submit}>
        <label>Full name<input value={f.name} onChange={upd('name')} required/></label>
        <label>Phone<input type="tel" value={f.phone} onChange={upd('phone')} required/></label>
        <label>Email<input type="email" value={f.email} onChange={upd('email')} required/></label>
        <label>Destination<select value={f.dest} onChange={upd('dest')}><option value="">Not sure yet</option>{dests.map(d=><option key={d.id}>{d.name}</option>)}</select></label>
        <label>Travel date<input type="date" value={f.date} onChange={upd('date')}/></label>
        <label>Travellers<input type="number" min="1" value={f.pax} onChange={upd('pax')}/></label>
        <label className="full">Notes<textarea rows="3" value={f.notes} onChange={upd('notes')}/></label>
        <button className="btn" type="submit">Send enquiry</button><div id="msg" role="status">{msg}
          {sentEnquiry&&<span className="followup-links">
            {sentEnquiry.whatsappUrl&&<a href={sentEnquiry.whatsappUrl} target="_blank" rel="noopener noreferrer">Open WhatsApp message</a>}
            {sentEnquiry.emailHref&&<a href={sentEnquiry.emailHref}>Open email draft</a>}
          </span>}
        </div></form></div></section>
    <main className="wrap">
      <section className="dest" id="destinations"><h2>Destinations</h2><div className="bar"/>
        <div className="tabs">{regions.map(r=><button key={r} className={r===region?'on':''} onClick={()=>setRegion(r)}>{r}</button>)}</div>
        <div className="grid">{dests.filter(d=>d.region===region).map(d=>
          <a key={d.id} className="d" href="#plan" style={{'--bg':bgOf(d)}} onClick={()=>setF({...f,dest:d.name})}><span>{d.name}</span><span>→</span></a>)}</div></section>
    </main>

    <footer><div className="wrap"><a className="logo" href="#home"><img src="/logo.png" alt="Shamzi"/></a>
      <div className="footer-info">
        <span>© {new Date().getFullYear()} Shamzi Tours &amp; Travels</span>
        <span>Contact no.: <a href="tel:+919633896904">IND +91 96338 96904</a> · <a href="tel:+971569073866">UAE +971569073866</a></span>
        <span>Email: <a href="mailto:infoshamzitours@gmail.com">infoshamzitours@gmail.com</a></span>
      </div></div></footer>
    <a className="whatsapp" href={whatsappNumber?whatsappHref('Hello Shamzi Tours & Travels, I would like to know more about your travel services.'): '#plan'}
      target={whatsappNumber?'_blank':undefined} rel={whatsappNumber?'noopener noreferrer':undefined} aria-label="Chat with Shamzi Tours & Travels on WhatsApp">
      <svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16.04 3C8.88 3 3.06 8.78 3.06 15.9c0 2.27.6 4.49 1.74 6.45L3 29l6.84-1.78a13.1 13.1 0 0 0 6.2 1.56h.01c7.16 0 12.98-5.79 12.98-12.9 0-3.45-1.35-6.69-3.8-9.12A12.9 12.9 0 0 0 16.04 3Zm0 23.58h-.01c-1.9 0-3.77-.51-5.4-1.48l-.39-.23-4.06 1.06 1.08-3.94-.26-.4a10.62 10.62 0 0 1-1.64-5.69c0-5.88 4.82-10.67 10.7-10.67 2.85 0 5.53 1.11 7.54 3.12a10.56 10.56 0 0 1 3.13 7.53c0 5.88-4.81 10.7-10.69 10.7Zm5.87-8.01c-.32-.16-1.9-.94-2.2-1.05-.3-.1-.51-.16-.73.16-.21.32-.84 1.05-1.03 1.26-.19.22-.38.24-.7.08-.32-.16-1.36-.5-2.59-1.59-.96-.85-1.61-1.9-1.8-2.22-.19-.32-.02-.49.14-.65.14-.14.32-.38.48-.57.16-.19.21-.32.32-.54.1-.21.05-.4-.03-.56-.08-.16-.73-1.75-1-2.4-.26-.62-.52-.54-.73-.55h-.62c-.21 0-.56.08-.86.4-.3.32-1.13 1.1-1.13 2.69 0 1.58 1.16 3.11 1.32 3.33.16.21 2.28 3.46 5.52 4.85.77.33 1.37.53 1.84.68.77.24 1.47.21 2.02.13.62-.09 1.9-.78 2.17-1.53.27-.75.27-1.4.19-1.53-.08-.14-.3-.22-.62-.38Z"/></svg>
      <span>WhatsApp</span>
    </a>
  </>);
}

/* ---------------- Admin panel (/admin) ---------------- */
function Admin(){
  const [token,setToken]=useState(localStorage.getItem('tk')||'');
  const [tab,setTab]=useState('enquiries'),[err,setErr]=useState('');
  const [enq,setEnq]=useState([]),[dests,setDests]=useState([]),[services,setServices]=useState(defaultServices),[set,setSet]=useState({}),[nd,setNd]=useState({region:'',name:'',image:''}),[saved,setSaved]=useState('');
  const call=async(p,o)=>{try{setErr('');return await api(p,o,token)}catch(e){setErr(e.message);if(/log in/i.test(e.message))logout()}};
  const load=async()=>{const [a,b,c,v]=await Promise.all([call('/admin/enquiries'),api('/destinations'),api('/settings'),api('/services')]);a&&setEnq(a);setDests(b);setSet(c);setServices(v)};
  const logout=()=>{localStorage.removeItem('tk');setToken('')};
  useEffect(()=>{token&&load()},[token]);

  if(!token)return <Login onOk={t=>{localStorage.setItem('tk',t);setToken(t)}}/>;
  const status=async(id,s)=>{await call(`/admin/enquiries/${id}`,{method:'PATCH',body:{status:s}});load()};
  const delEnq=async id=>{if(confirm('Delete this enquiry?')){await call(`/admin/enquiries/${id}`,{method:'DELETE'});load()}};
  const addD=async e=>{e.preventDefault();if(await call('/admin/destinations',{method:'POST',body:nd})){setNd({region:nd.region,name:'',image:''});load()}};
  const editD=async d=>{const name=prompt('Name',d.name);if(name===null)return;const image=prompt('Image URL (blank for gradient)',d.image);if(image===null)return;
    await call(`/admin/destinations/${d.id}`,{method:'PUT',body:{...d,name,image}});load()};
  const delD=async d=>{if(confirm(`Remove ${d.name}?`)){await call(`/admin/destinations/${d.id}`,{method:'DELETE'});load()}};
  const saveSet=async e=>{e.preventDefault();if(await call('/admin/settings',{method:'PUT',body:set})){setSaved('Saved');setTimeout(()=>setSaved(''),2000)}};
  const saveServices=async e=>{e.preventDefault();if(await call('/admin/services',{method:'PUT',body:services})){setSaved('Services saved');setTimeout(()=>setSaved(''),2000)}};
  const updateService=(index,key,value)=>setServices(services.map((service,i)=>i===index?{...service,[key]:value}:service));
  const sk=k=>e=>setSet({...set,[k]:e.target.value});

  return(<div className="adm">
    <div className="top"><h1>Shamzi admin</h1><div className="row"><a className="sm" href="/">View site</a><button className="sm" onClick={logout}>Log out</button></div></div>
    <div className="tabs">{[['enquiries',`Enquiries (${enq.filter(e=>e.status==='new').length} new)`],['destinations','Destinations'],['services','Services'],['settings','Site settings']]
      .map(([k,l])=><button key={k} className={tab===k?'on':''} onClick={()=>setTab(k)}>{l}</button>)}</div>
    {err&&<div className="err">{err}</div>}

    {tab==='enquiries'&&(
      <div className="box" style={{overflowX:'auto'}}>
        {enq.length ? (
          <table>
            <thead><tr><th>Received</th><th>Customer</th><th>Trip</th><th>Status</th><th/></tr></thead>
            <tbody>{enq.map(e=><tr key={e.id}><td>{new Date(e.createdAt).toLocaleDateString()}</td>
              <td><b>{e.name}</b><br/>{e.phone}<br/>{e.email}</td>
              <td>{e.dest||'Not sure'}<br/>{e.pax} traveller(s){e.date&&` · ${e.date}`}<br/><small>{e.notes}</small></td>
              <td><select value={e.status} onChange={x=>status(e.id,x.target.value)}>{['new','contacted','booked','closed'].map(s=><option key={s}>{s}</option>)}</select></td>
              <td><button className="sm del" onClick={()=>delEnq(e.id)}>Delete</button></td></tr>)}</tbody>
          </table>
        ) : <p>No enquiries yet.</p>}
      </div>
    )}

    {tab==='destinations'&&<div className="box"><form className="row" onSubmit={addD}>
      <label>Region<input value={nd.region} onChange={e=>setNd({...nd,region:e.target.value})} required/></label>
      <label>Name<input value={nd.name} onChange={e=>setNd({...nd,name:e.target.value})} required/></label>
      <label>Image URL<input value={nd.image} onChange={e=>setNd({...nd,image:e.target.value})}/></label>
      <button className="btn" type="submit">Add destination</button></form>
      <div className="admin-list">{dests.map(d=><div className="row" key={d.id}><b>{d.name}</b><span>{d.region}</span>
        <button className="sm" type="button" onClick={()=>editD(d)}>Edit</button><button className="sm del" type="button" onClick={()=>delD(d)}>Delete</button></div>)}</div></div>}

    {tab==='services'&&<form className="box row col" onSubmit={saveServices}>
      {services.map((service,index)=><div className="row service-edit" key={index}>
        <label>Icon<input value={service.icon} onChange={e=>updateService(index,'icon',e.target.value)}/></label>
        <label>Title<input value={service.title} onChange={e=>updateService(index,'title',e.target.value)}/></label>
        <label>Description<input value={service.description} onChange={e=>updateService(index,'description',e.target.value)}/></label>
        <button className="sm del" type="button" onClick={()=>setServices(services.filter((_,i)=>i!==index))}>Remove</button>
      </div>)}
      <div className="row"><button className="sm" type="button" onClick={()=>setServices([...services,{icon:'✨',title:'New service',description:'Add a short description.'}])}>Add service</button>
        <button className="btn" type="submit">Save services</button><span className="ok">{saved}</span></div>
    </form>}

    {tab==='settings'&&<form className="box row col" onSubmit={saveSet}>
      <label>Hero title<input value={set.heroTitle||''} onChange={sk('heroTitle')}/></label>
      <label>Hero text<input value={set.heroText||''} onChange={sk('heroText')}/></label>
      <label>Contact phone<input value={set.phone||''} onChange={sk('phone')}/></label>
      <label>Contact email<input value={set.email||''} onChange={sk('email')}/></label>
      <div className="row"><button className="btn" type="submit">Save changes</button><span className="ok">{saved}</span></div></form>}
  </div>);
}

function Login({onOk}){
  const [u,setU]=useState(''),[p,setP]=useState(''),[err,setErr]=useState('');
  const go=async e=>{e.preventDefault();try{onOk((await api('/login',{method:'POST',body:{username:u,password:p}})).token)}catch(x){setErr(x.message)}};
  return(<div className="adm" style={{maxWidth:380}}><form className="box row col" onSubmit={go}>
    <a className="logo" style={{alignSelf:'flex-start'}} href="/"><img src="/logo.png" alt="Shamzi"/></a><h1>Admin login</h1>
    <input placeholder="Username" value={u} onChange={e=>setU(e.target.value)} autoFocus/>
    <input placeholder="Password" type="password" value={p} onChange={e=>setP(e.target.value)}/>
    {err&&<div className="err">{err}</div>}<button className="btn" type="submit">Log in</button></form></div>);
}
