import { useEffect, useMemo, useState, useRef } from 'react'
import { supabase, BUCKET, publicUrl } from './supabase'
import webLogo from './assets/walidesign-web-logo.png'
import introLogo from './assets/walidesign-intro.png'
import { Capacitor, registerPlugin } from '@capacitor/core'
import { ArrowDown, ArrowUpRight, Camera, Check, ChevronLeft, ExternalLink, Film, Globe2, ImagePlus, Instagram, Mail, Menu, MessageCircle, Pencil, Phone, Plus, Search, Settings2, Trash2, Upload, X } from 'lucide-react'
const NativeUpdater = registerPlugin('NativeUpdater')

const languages = {
 fr:{flag:'🇫🇷',projects:'Projets',about:'À propos',contact:'Contact',intro:'Le cœur d’un artiste',sub:'Création, matière et imagination.',explore:'Découvrir les projets',all:'Projets sélectionnés',search:'Rechercher un projet, une œuvre ou un tag…',empty:'Les projets seront bientôt présentés ici.',artist:'L’artiste',connect:'Parlons de votre projet',admin:'Administration',save:'Enregistrer',cancel:'Annuler',create:'Créer un projet',edit:'Modifier',delete:'Supprimer',media:'Médias',category:'Catégorie',date:'Date',tags:'Tags',description:'Description',upload:'Ajouter des photos ou vidéos',none:'Aucun média pour le moment'},
 en:{flag:'🇬🇧',projects:'Projects',about:'About',contact:'Contact',intro:'Art takes shape',sub:'Creation, material and imagination.',explore:'Explore the work',all:'Selected projects',search:'Search projects, artwork or tags…',empty:'Projects will appear here soon.',artist:'The artist',connect:'Let’s discuss your project',admin:'Administration',save:'Save',cancel:'Cancel',create:'Create project',edit:'Edit',delete:'Delete',media:'Media',category:'Category',date:'Date',tags:'Tags',description:'Description',upload:'Add photos or videos',none:'No media yet'},
 ar:{flag:'🇹🇳',projects:'الأعمال',about:'نبذة',contact:'اتصل',intro:'الفن يأخذ شكلاً',sub:'إبداع ومادة وخيال.',explore:'اكتشف الأعمال',all:'أعمال مختارة',search:'ابحث عن مشروع أو عمل أو وسم…',empty:'ستظهر الأعمال هنا قريباً.',artist:'الفنان',connect:'لنتحدث عن مشروعك',admin:'الإدارة',save:'حفظ',cancel:'إلغاء',create:'إنشاء مشروع',edit:'تعديل',delete:'حذف',media:'الوسائط',category:'الفئة',date:'التاريخ',tags:'الوسوم',description:'الوصف',upload:'إضافة صور أو فيديوهات',none:'لا توجد وسائط بعد'}
}
const tr=(v,l='fr')=>v&&typeof v==='object'?(v[l]||v.fr||v.en||''):v||''
const formatProjectDate=value=>{if(!value)return '';const raw=String(value).slice(0,10);const match=raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);if(match)return `${match[3]}/${match[2]}/${match[1]}`;const date=new Date(value);return Number.isNaN(date.getTime())?'':new Intl.DateTimeFormat('fr-FR',{day:'2-digit',month:'2-digit',year:'numeric'}).format(date)}
const slug=s=>(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
const adminNav={fr:['Projets','Contacts','Profil & accueil','Catégories'],en:['Projects','Contacts','Profile & homepage','Categories'],ar:['المشاريع','جهات الاتصال','الملف والصفحة الرئيسية','التصنيفات']}
const contactTypes=[{id:'Phone',fr:'Téléphone',en:'Phone',ar:'الهاتف'},{id:'Gmail',fr:'Gmail',en:'Gmail',ar:'Gmail'},{id:'WhatsApp',fr:'WhatsApp',en:'WhatsApp',ar:'واتساب'},{id:'Facebook (perso)',fr:'Facebook personnel',en:'Facebook personal',ar:'فيسبوك الشخصي'},{id:'Facebook (pro)',fr:'Facebook professionnel',en:'Facebook professional',ar:'فيسبوك المهني'},{id:'Instagram',fr:'Instagram',en:'Instagram',ar:'إنستغرام'},{id:'TikTok',fr:'TikTok',en:'TikTok',ar:'تيك توك'}]
const blankProject={title:'',description:'',category_id:'',project_date:'',tags:''}
const blankContact={platform:'Phone',label:'',url:'',enabled:true}
const normalizeContactUrl=(platform,value)=>(value||'').trim()
const contactHref=c=>{const p=(c.platform||'').toLowerCase(),raw=(c.url||'').trim();if(p==='phone')return raw.startsWith('tel:')?raw:'tel:'+raw.replace(/[^0-9+]/g,'');if(p==='gmail'){const email=raw.replace(/^mailto:/i,'');return 'mailto:'+email}if(p==='whatsapp')return /^https?:/i.test(raw)?raw:'https://wa.me/'+raw.replace(/[^0-9]/g,'');if(!/^https?:/i.test(raw)){const host=p.includes('instagram')?'https://instagram.com/':p.includes('tiktok')?'https://tiktok.com/@':'https://facebook.com/';return host+raw.replace(/^@/,'')}return raw}
const contactIcon=p=>{const s=(p||'').toLowerCase();if(s.includes('whatsapp'))return <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="#25D366"/><path fill="#fff" d="M35.8 12.2A16.4 16.4 0 0 0 9.4 31.8L7 41l9.4-2.5a16.4 16.4 0 0 0 19.4-26.3ZM24 37.2c-2.5 0-4.9-.7-7-2l-.5-.3-5.5 1.5 1.5-5.4-.4-.6A13.6 13.6 0 1 1 24 37.2Zm7.5-10.1c-.4-.2-2.3-1.1-2.7-1.2-.4-.1-.6-.2-.9.2-.3.4-1 1.2-1.3 1.5-.2.3-.5.3-.9.1-.4-.2-1.7-.6-3.2-2-1.2-1.1-2-2.4-2.2-2.8-.2-.4 0-.6.2-.8l.6-.7c.2-.2.3-.4.4-.7.1-.3 0-.5 0-.7-.1-.2-.9-2.1-1.2-2.9-.3-.7-.7-.6-.9-.6h-.8c-.3 0-.7.1-1.1.5-.4.4-1.4 1.4-1.4 3.4s1.5 3.9 1.7 4.2c.2.3 2.9 4.4 7 6.2 1 .4 1.8.7 2.4.8 1 .3 1.9.2 2.6.2.8-.1 2.3-.9 2.7-1.9.3-.9.3-1.7.2-1.9-.1-.2-.4-.3-.8-.5Z"/></svg>;if(s==='phone'||s.includes('téléphone'))return <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="#1687F8"/><path fill="#fff" d="M15.2 10.5c1.1-.7 2.5-.4 3.2.7l3.2 4.8c.6.9.5 2.1-.3 2.9l-2.2 2.1c1.5 3.1 4 5.6 7.1 7.1l2.1-2.2c.8-.8 2-.9 2.9-.3l4.8 3.2c1.1.7 1.4 2.1.7 3.2l-1.6 2.4c-.8 1.2-2.2 1.8-3.6 1.5C20.2 33.5 14.5 27.8 12.1 16.7c-.3-1.4.3-2.8 1.5-3.6z"/></svg>;if(s.includes('gmail'))return <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="#fff"/><path fill="#4285F4" d="M10 17v20h5V21z"/><path fill="#34A853" d="M33 21v16h5V17z"/><path fill="#EA4335" d="m10 16 4-3 10 8 10-8 4 3-14 11z"/><path fill="#FBBC04" d="M33 13h.5c2.5 0 4.5 2 4.5 4v1l-5 4z"/></svg>;if(s.includes('instagram'))return <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true"><defs><linearGradient id="wdig-round" x1="0" y1="1" x2="1" y2="0"><stop stopColor="#FFDC80"/><stop offset=".35" stopColor="#F77737"/><stop offset=".68" stopColor="#E1306C"/><stop offset="1" stopColor="#833AB4"/></linearGradient></defs><circle cx="24" cy="24" r="24" fill="url(#wdig-round)"/><rect x="11" y="11" width="26" height="26" rx="8" fill="none" stroke="#fff" strokeWidth="3"/><circle cx="24" cy="24" r="6" fill="none" stroke="#fff" strokeWidth="3"/><circle cx="32" cy="16" r="2" fill="#fff"/></svg>;if(s.includes('facebook'))return <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="#1877F2"/><path fill="#fff" d="M27.5 41V26h5l.8-5.8h-5.8v-3.7c0-1.7.5-2.9 3-2.9h3.1V8.4c-.5-.1-2.4-.2-4.6-.2-4.6 0-7.8 2.8-7.8 8v4H16v5.8h5.2v15z"/></svg>;if(s.includes('tiktok'))return <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="#080808"/><path fill="#25F4EE" d="M27 8h5c.4 4 2.7 6.8 7 8v5.5a18 18 0 0 1-7-2.3v12.2a10.5 10.5 0 1 1-10.5-10.5c.7 0 1.4.1 2 .2v5.8a5.2 5.2 0 1 0 3.5 5V8Z" transform="translate(-2 0)"/><path fill="#FE2C55" d="M26 8h4c.4 4 2.6 6.8 6.5 8v5a17 17 0 0 1-6.5-2.2v12a10 10 0 0 1-10 10c-2.5 0-4.8-.9-6.5-2.5 2 1 4.4 1.2 6.5.2 3-1.3 5-4.2 5-7.7V8Z" opacity=".9"/><path fill="#fff" d="M27 8h4c.4 4 2.6 6.8 6.5 8v4.5a17 17 0 0 1-6.5-2.2v12a10 10 0 1 1-10-10c.7 0 1.3.1 2 .2v5.2a5 5 0 1 0 3.5 4.8V8Z"/></svg>;return <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="#c9a45b"/><path d="M18 12h12v5h-3.5v20h-5V17H18z" fill="#090806"/></svg>}
const contactTag=p=>{const s=(p||'').toLowerCase();if(s.includes('facebook (perso)'))return <span className="contact-verify-tag">Perso <span>✓</span></span>;if(s.includes('facebook (pro)'))return <span className="contact-verify-tag">Pro <span>✓</span></span>;return null}

function IntroSplash(){
 const [show,setShow]=useState(!sessionStorage.getItem('wd-intro'))
 useEffect(()=>{if(!show)return;const t=setTimeout(()=>{setShow(false);sessionStorage.setItem('wd-intro','1')},3000);return()=>clearTimeout(t)},[show])
 if(!show)return null
 return <div className="intro-splash"><img className="intro-logo-image" src={introLogo} alt="WaliDesign"/><div className="intro-rule"/><p>WALIDESIGN · ART & CRÉATION</p></div>
}


function UpdateGate(){
 const [update,setUpdate]=useState(null),[busy,setBusy]=useState(false),[progress,setProgress]=useState(0),[message,setMessage]=useState('');
 const [installing,setInstalling]=useState(false);
 useEffect(()=>{if(!Capacitor.isNativePlatform())return;let alive=true;NativeUpdater.checkForUpdate().then(result=>{if(alive&&result?.available)setUpdate(result)}).catch(error=>console.warn('WaliDesign update check:',error));return()=>{alive=false}},[]);
 useEffect(()=>{
  if(!busy)return;let alive=true,installStarted=false;
  const poll=async()=>{try{
   const status=await NativeUpdater.getDownloadStatus();if(!alive||installStarted)return;
   setProgress(Math.max(0,Math.min(100,Number(status?.progress)||0)));
   if(status?.state==='successful'){
    installStarted=true;setProgress(100);setInstalling(true);setMessage('Téléchargement terminé. Préparation de l’installation…');
    try{await NativeUpdater.installDownloadedUpdate();if(alive){setBusy(false);setUpdate(null);setMessage('')}}catch(error){if(alive){setBusy(false);setInstalling(false);setMessage(error?.message||'Installation impossible. Vous pouvez continuer dans l’application.');setUpdate(null)}}
   }else if(status?.state==='failed'){setBusy(false);setMessage('Le téléchargement a échoué. Vous pouvez réessayer ou annuler.')}
  }catch(error){if(alive)setMessage(error?.message||'Suivi du téléchargement indisponible.')}}
  poll();const timer=setInterval(poll,700);return()=>{alive=false;clearInterval(timer)}
 },[busy]);
 if(!update)return null;
 const download=async()=>{setBusy(true);setProgress(0);setMessage('Préparation du téléchargement…');try{await NativeUpdater.downloadAndInstall({url:update.apkUrl});setMessage('Téléchargement en cours…')}catch(error){setBusy(false);setMessage(error?.message||'Impossible de télécharger la mise à jour.')}}
 const cancel=async()=>{try{if(busy)await NativeUpdater.cancelDownload()}catch(error){console.warn('WaliDesign download cancellation:',error)}try{await NativeUpdater.exitApp()}catch(error){console.warn('WaliDesign app exit:',error)}}
 return <div className="update-gate"><div className="update-gate-card"><div className="update-gate-mark">W</div><p className="eyebrow">WALIDESIGN · MISE À JOUR</p><h2>Une nouvelle version est disponible</h2><p>Installez la mise à jour pour profiter de la dernière version.</p>{message&&<small>{message}</small>}{busy&&<div className="inapp-download-progress"><div className="inapp-download-progress-track"><span style={{width:progress+'%'}}/></div><div className="inapp-download-progress-label"><span>{installing?'Installation':'Téléchargement'}</span><b>{progress}%</b></div></div>}<button className="primary-action" disabled={busy||installing} onClick={download}>{busy?'Téléchargement…':'Mettre à jour'}</button><button className="secondary-action" onClick={cancel}>Annuler</button></div></div>
}

function App(){
 const [lang,setLang]=useState('fr'),[settings,setSettings]=useState({}),[projects,setProjects]=useState([]),[media,setMedia]=useState([]),[categories,setCategories]=useState([]),[contacts,setContacts]=useState([]),[query,setQuery]=useState(''),[category,setCategory]=useState(''),[active,setActive]=useState(null),[lightboxIndex,setLightboxIndex]=useState(null),[loading,setLoading]=useState(true);const projectDetailRef=useRef(null)
 const admin=location.pathname.startsWith('/admin')||new URLSearchParams(location.search).has('admin')||Capacitor.isNativePlatform()
 const t=languages[lang]
 const load=async()=>{
  setLoading(true)
  const results=await Promise.all([
   supabase.from('site_settings').select('*').eq('id',true).maybeSingle(),
   supabase.from('projects').select('*').eq('published',true).order('sort_order').order('created_at',{ascending:false}),
   supabase.from('media').select('*').order('sort_order'),
   supabase.from('categories').select('*').order('sort_order'),
   supabase.from('contact_links').select('*').order('sort_order')
  ])
  const error=results.find(x=>x.error)?.error
  if(error)console.error('WaliDesign data load:',error.message)
  setSettings(results[0].data||{})
  setProjects(results[1].data||[])
  setMedia(results[2].data||[])
  setCategories(results[3].data||[])
  setContacts(results[4].data||[])
  setLoading(false)
 }
 useEffect(()=>{load()},[])
 useEffect(()=>{
  if(admin)return
  const nodes=document.querySelectorAll('.reveal')
  if(!('IntersectionObserver' in window)){nodes.forEach(n=>n.classList.add('visible'));return}
  const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');observer.unobserve(e.target)}}),{threshold:.12})
  nodes.forEach(n=>observer.observe(n))
  return()=>observer.disconnect()
 },[admin,projects,contacts,lang,query,category,media])
 const filtered=useMemo(()=>projects.filter(p=>{
  const norm=s=>(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  const text=norm([p.title,tr(p.description,lang),(p.tags||[]).join(' '),...media.filter(m=>m.project_id===p.id).flatMap(m=>[m.title,tr(m.description,lang),(m.tags||[]).join(' ')])].join(' '))
  return text.includes(norm(query))&&(!category||p.category_id===category)
 }),[projects,media,query,category,lang])
 const matchingMedia=id=>{const q=(query||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();if(!q)return [];return media.filter(m=>m.project_id===id&&[m.title,tr(m.description,lang),...(m.tags||[])].join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(q))}
 const projectMedia=id=>media.filter(m=>m.project_id===id)
 const openProjectGallery=p=>{setActive(p);setLightboxIndex(null);event('project_view',p.id)}
 const activeMedia=active?projectMedia(active.id):[]
 const moveLightbox=step=>setLightboxIndex(i=>i===null?null:(i+step+activeMedia.length)%activeMedia.length)
 useEffect(()=>{if(lightboxIndex===null)return;const panel=projectDetailRef.current;if(panel){panel.scrollTo({top:0,left:0,behavior:'instant'});requestAnimationFrame(()=>panel.scrollTo({top:0,left:0,behavior:'smooth'}))}},[lightboxIndex])
 useEffect(()=>{if(lightboxIndex===null)return;const key=e=>{if(e.key==='Escape')setLightboxIndex(null);if(e.key==='ArrowLeft')moveLightbox(-1);if(e.key==='ArrowRight')moveLightbox(1)};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[lightboxIndex,activeMedia.length])
 const event=(type,pid=null,mid=null)=>supabase.from('analytics_events').insert({event_type:type,project_id:pid,media_id:mid,path:location.pathname})
 const setLanguage=k=>{setLang(k);localStorage.setItem('walidesign-language',k)}
 useEffect(()=>{setLang('fr');localStorage.setItem('walidesign-language','fr')},[])
 if(admin)return <><IntroSplash/><UpdateGate/><Admin {...{projects,media,categories,settings,contacts,load}}/></>
 return <main className="public-site" dir={lang==='ar'?'rtl':'ltr'}>
  <IntroSplash/><UpdateGate/>
  <header className="topbar">
   <a className="brand brand-composition" href="#home"><span className="brand-wordmark">WaliDesign</span><img className="brand-logo-image" src={webLogo} alt="WaliDesign"/><span className="brand-tagline">Le cœur d’un artiste</span></a>
   
   
  </header>
  <section id="home" className="hero">
   <div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/>
   <p className="eyebrow reveal">ART · DESIGN · SAVOIR-FAIRE</p>
   <h1 className="reveal">{settings.artist_name||'Walid Haj Khelil'}<span>.</span></h1>
   <p className="hero-title reveal">{tr(settings.hero_title,lang)||'Le cœur d’un artiste'}</p>
   <p className="hero-bio reveal">{tr(settings.bio,lang)||'Création, matière et imagination.'}</p>
   <a className="outline-button reveal" href="#projects">{t.explore}<ArrowDown size={16}/></a>
   <div className="hero-contact-area reveal"><div className="hero-contact-row">{contactTypes.slice(0,3).map(x=>{const c=contacts.find(c=>c.platform===x.id&&c.enabled);return <a key={x.id} className={'contact-round '+(c?'':'inactive')} href={c?contactHref(c):'#'} onClick={e=>{if(!c)e.preventDefault()}} target={x.id==='Phone'||x.id==='Gmail'?'_self':'_blank'} rel="noreferrer" aria-label={x.fr}>{contactIcon(x.id)}{contactTag(x.id)}</a>})}</div><div className="hero-contact-row">{contactTypes.slice(3).map(x=>{const c=contacts.find(c=>c.platform===x.id&&c.enabled);return <a key={x.id} className={'contact-round '+(c?'':'inactive')} href={c?contactHref(c):'#'} onClick={e=>{if(!c)e.preventDefault()}} target="_blank" rel="noreferrer" aria-label={x.fr}>{contactIcon(x.id)}{contactTag(x.id)}</a>})}</div></div>
   <div className="hero-bottom"><span>PORTFOLIO · 2027</span><span>SCROLL TO DISCOVER ↓</span></div>
  </section>
  <section id="projects" className="projects-section section page-fold">
   <div className="section-kicker reveal">PORTFOLIO</div><div className="section-heading reveal"><div><p className="eyebrow">{lang==='fr'?'SÉLECTION DE TRAVAUX':lang==='ar'?'أعمال مختارة':'SELECTED WORK'}</p><h2>{t.all}</h2></div><label className="search-field"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={t.search}/></label></div>
   <div className="filter-row reveal"><button className={!category?'active':''} onClick={()=>setCategory('')}>{lang==='fr'?'Tout':lang==='ar'?'الكل':'All'}</button>{categories.map(c=><button className={category===c.id?'active':''} key={c.id} onClick={()=>setCategory(c.id)}>{tr(c.name,lang)}</button>)}</div>
   {loading?<p className="empty-state">Chargement…</p>:!filtered.length?<p className="empty-state">{t.empty}</p>:<div className="portfolio-grid">{filtered.map((p,i)=>{const items=projectMedia(p.id),matched=matchingMedia(p.id),imageTagMode=!!query&&matched.length>0,cover=items.find(m=>m.id===p.cover_media_id)||items[0],desc=tr(p.description,lang);return <article className={'portfolio-card reveal '+(imageTagMode?'image-tag-result':'')} key={p.id}>{imageTagMode?<><div className="tag-image-results">{matched.map(m=><button type="button" key={m.id} onClick={()=>openProjectGallery(p)} aria-label={'Ouvrir la galerie de '+p.title}>{m.media_type==='video'?<video src={publicUrl(m.storage_path)} muted/>:<img src={publicUrl(m.storage_path)} alt={m.alt_text||m.title||p.title}/>}</button>)}</div><button type="button" className="tag-result-project-title" onClick={()=>openProjectGallery(p)}>{p.title}</button></>:<><button type="button" className="portfolio-image portfolio-open-trigger" onClick={()=>openProjectGallery(p)} aria-label={'Ouvrir '+p.title}>{cover?<img src={publicUrl(cover.storage_path)} alt={cover.alt_text||p.title}/>:<div className="art-placeholder">W<span>{String(i+1).padStart(2,'0')}</span></div>}<span className="image-open"><ArrowUpRight/></span></button><div className="portfolio-thumbnails">{(p.featured_media_ids||[]).slice(0,4).map(id=>items.find(m=>m.id===id)).filter(Boolean).map(m=><button type="button" key={m.id} onClick={()=>openProjectGallery(p)} aria-label={'Ouvrir '+(m.title||p.title)}>{m.media_type==='video'?<video src={publicUrl(m.storage_path)}/>:<img src={publicUrl(m.storage_path)} alt={m.alt_text||m.title}/>}</button>)}</div>{items.length>5&&<button className="see-all-media" onClick={()=>openProjectGallery(p)}>Voir toutes les photos et vidéos ({items.length}) <ArrowUpRight size={14}/></button>}<div className="portfolio-meta"><div><h3>{p.title}</h3>{p.project_date&&<p className="project-date">{formatProjectDate(p.project_date)}</p>}{desc&&<p>{desc}</p>}{(p.tags||[]).length>0&&<div className="detail-tags">{p.tags.map(tag=><button type="button" key={tag} onClick={()=>{setQuery(tag);setCategory('');document.getElementById('projects')?.scrollIntoView({behavior:'smooth'})}}>{tag}</button>)}</div>}</div></div></>}</article>})}</div>}</section>
  {active&&<div className="project-overlay" role="dialog" aria-modal="true" aria-label={active.title} onClick={()=>{setActive(null);setLightboxIndex(null)}}>
   <section ref={projectDetailRef} className="project-detail" onClick={e=>e.stopPropagation()}>
    <button type="button" className="gallery-close" aria-label="Fermer la galerie" onClick={()=>{setActive(null);setLightboxIndex(null)}}><X size={22}/></button>
    <div className="project-detail-heading"><p className="eyebrow">PORTFOLIO</p><h2>{active.title}</h2>{active.project_date&&<p className="project-date">{formatProjectDate(active.project_date)}</p>}{tr(active.description,lang)&&<p>{tr(active.description,lang)}</p>}{(active.tags||[]).length>0&&<div className="detail-tags">{active.tags.map(tag=><span key={tag}>{tag}</span>)}</div>}</div>
    {activeMedia.length?<div className="detail-gallery">{activeMedia.map((m,i)=><button type="button" key={m.id} onClick={()=>setLightboxIndex(i)} aria-label={'Afficher '+(m.title||'le média')}>{m.media_type==='video'?<video src={publicUrl(m.storage_path)} muted playsInline/>:<img src={publicUrl(m.storage_path)} alt={m.alt_text||m.title||active.title}/>}<span className="gallery-media-caption">{m.title||''}</span></button>)}</div>:<p className="empty-state">{t.none}</p>}
    {lightboxIndex!==null&&activeMedia[lightboxIndex]&&<div className="gallery-viewer" role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()}>
     <button type="button" className="gallery-viewer-close" aria-label="Fermer l’image" onClick={()=>setLightboxIndex(null)}><X size={22}/></button>
     <button type="button" className="gallery-arrow gallery-arrow-left" aria-label="Média précédent" onClick={()=>moveLightbox(-1)}><ChevronLeft size={25}/></button>
     <div className="gallery-viewer-content">{activeMedia[lightboxIndex].media_type==='video'?<video src={publicUrl(activeMedia[lightboxIndex].storage_path)} controls autoPlay playsInline/>:<img src={publicUrl(activeMedia[lightboxIndex].storage_path)} alt={activeMedia[lightboxIndex].alt_text||activeMedia[lightboxIndex].title||active.title}/>}<span>{lightboxIndex+1} / {activeMedia.length}{activeMedia[lightboxIndex].title?' · '+activeMedia[lightboxIndex].title:''}</span></div>
     <button type="button" className="gallery-arrow gallery-arrow-right" aria-label="Média suivant" onClick={()=>moveLightbox(1)}><ChevronLeft size={25}/></button>
    </div>}
   </section>
  </div>}
 </main>
}

function Admin({projects,media,categories,settings,contacts,load}){
 const [tab,setTab]=useState('projects'),[contactDraft,setContactDraft]=useState({}),[selected,setSelected]=useState(null),[editing,setEditing]=useState(false),[selectedFeatured,setSelectedFeatured]=useState([]),[pendingFiles,setPendingFiles]=useState([]),[form,setForm]=useState(blankProject),[contactForm,setContactForm]=useState(blankContact),[contactId,setContactId]=useState(null),[settingsForm,setSettingsForm]=useState(null),[categoryName,setCategoryName]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[progress,setProgress]=useState(0),[mediaEdit,setMediaEdit]=useState(null),[language]=useState('fr')
 const t=languages.fr
 useEffect(()=>{if(settings&&!settingsForm)setSettingsForm({artist_name:settings.artist_name||'Walid Haj Khelil',hero_fr:settings.hero_title?.fr||'',hero_en:settings.hero_title?.en||'',hero_ar:settings.hero_title?.ar||'',bio_fr:settings.bio?.fr||'',bio_en:settings.bio?.en||'',bio_ar:settings.bio?.ar||''})},[settings])
 const notice=s=>setMessage(s)
 const run=async fn=>{setBusy(true);setMessage('');try{await fn()}catch(e){console.error(e);notice(e.message||'Une erreur est survenue')}finally{setBusy(false)}}
 const openProject=p=>{setEditing(true);setSelected(p);setSelectedFeatured((p?.featured_media_ids||[]).slice(0,4));setForm(p?{title:p.title||'',description:tr(p.description,'fr'),category_id:p.category_id||'',project_date:p.project_date||'',tags:(p.tags||[]).join(', ')}:blankProject);setMediaEdit(null);setPendingFiles([]);setTab('projects')}
 const saveProject=()=>run(async()=>{
  if(!form.title.trim())throw Error('Le titre du projet est obligatoire.')
  let projectId=selected?.id
  const row={title:form.title.trim(),description:{fr:form.description,en:form.description,ar:''},category_id:form.category_id||null,project_date:form.project_date||null,tags:form.tags.split(',').map(s=>s.trim()).filter(Boolean),featured_media_ids:selectedFeatured,published:true,updated_at:new Date().toISOString()}
  let result
  if(projectId)result=await supabase.from('projects').update(row).eq('id',projectId).select().single()
  else result=await supabase.from('projects').insert({...row,slug:slug(form.title)+'-'+Date.now().toString().slice(-6)}).select().single()
  if(result.error)throw result.error
  projectId=result.data.id;setSelected(result.data)
  for(let i=0;i<pendingFiles.length;i++){
   const file=pendingFiles[i]
   if(!file.type.startsWith('image/')&&!file.type.startsWith('video/'))throw Error('Format non pris en charge : '+file.name)
   const path=projectId+'/'+Date.now()+'-'+Math.random().toString(36).slice(2,10)+'-'+(slug(file.name)||'media')
   const up=await supabase.storage.from(BUCKET).upload(path,file,{upsert:false,contentType:file.type,cacheControl:'3600'})
   if(up.error)throw Error('Stockage : '+up.error.message)
   const inserted=await supabase.from('media').insert({project_id:projectId,media_type:file.type.startsWith('video/')?'video':'photo',storage_path:path,title:file.name.replace(/\.[^.]+$/,''),description:{fr:'',en:'',ar:''},tags:[],sort_order:media.length+i}).select().single()
   if(inserted.error){await supabase.storage.from(BUCKET).remove([path]);throw Error('Enregistrement du média : '+inserted.error.message)}
   setProgress(Math.round((i+1)/Math.max(pendingFiles.length,1)*100))
  }
  setPendingFiles([]);await load()
  const refreshed=await supabase.from('projects').select('*').eq('id',projectId).single()
  if(refreshed.error)throw refreshed.error
  setSelected(refreshed.data);setSelectedFeatured(refreshed.data.featured_media_ids||[])
  notice('Projet et médias enregistrés.')
 })
 const uploadFiles=async(files)=>{
  if(!files?.length)return
  await run(async()=>{
   let projectId=selected?.id
   if(!projectId){
    if(!form.title.trim())throw Error('Saisissez d’abord le nom du projet pour commencer l’envoi automatique des médias.')
    const row={title:form.title.trim(),slug:slug(form.title)+'-'+Date.now().toString().slice(-6),description:{fr:form.description,en:form.description,ar:''},category_id:form.category_id||null,project_date:form.project_date||null,tags:form.tags.split(',').map(x=>x.trim()).filter(Boolean),featured_media_ids:[],published:false,updated_at:new Date().toISOString()}
    const created=await supabase.from('projects').insert(row).select().single()
    if(created.error)throw created.error
    projectId=created.data.id;setSelected(created.data)
   }
   const chosen=Array.from(files)
   for(let i=0;i<chosen.length;i++){
    const file=chosen[i]
    if(!file.type.startsWith('image/')&&!file.type.startsWith('video/'))throw Error('Format non pris en charge : '+file.name)
    const path=projectId+'/'+Date.now()+'-'+Math.random().toString(36).slice(2,10)+'-'+(slug(file.name)||'media')
    const up=await supabase.storage.from(BUCKET).upload(path,file,{upsert:false,contentType:file.type,cacheControl:'3600'})
    if(up.error)throw Error('Stockage : '+up.error.message)
    const inserted=await supabase.from('media').insert({project_id:projectId,media_type:file.type.startsWith('video/')?'video':'photo',storage_path:path,title:file.name.replace(/\\.[^.]+$/,''),description:{fr:'',en:'',ar:''},tags:[],sort_order:media.length+i}).select().single()
    if(inserted.error){await supabase.storage.from(BUCKET).remove([path]);throw Error('Enregistrement du média : '+inserted.error.message)}
    setProgress(Math.round((i+1)/chosen.length*100))
   }
   const refreshed=await supabase.from('projects').select('*').eq('id',projectId).single()
   if(refreshed.error)throw refreshed.error
   setSelected(refreshed.data);setSelectedFeatured(refreshed.data.featured_media_ids||[]);await load();notice(chosen.length+' média(s) envoyé(s) automatiquement.')
  })
 }
  const deleteMedia=async m=>{if(!confirm('Supprimer définitivement ce média ?'))return;await run(async()=>{const coverReset=await supabase.from('projects').update({cover_media_id:null}).eq('cover_media_id',m.id);if(coverReset.error)throw coverReset.error;if(selected){const featuredReset=await supabase.from('projects').update({featured_media_ids:(selected.featured_media_ids||[]).filter(id=>id!==m.id)}).eq('id',selected.id);if(featuredReset.error)throw featuredReset.error;setSelectedFeatured(old=>old.filter(id=>id!==m.id))}const a=await supabase.storage.from(BUCKET).remove([m.storage_path]);if(a.error)throw a.error;const b=await supabase.from('media').delete().eq('id',m.id);if(b.error)throw b.error;await load();if(selected){const {data}=await supabase.from('projects').select('*').eq('id',selected.id).single();setSelected(data)}})}
 const deleteProject=async p=>{if(!confirm('Supprimer le projet « '+p.title+' » et toutes ses photos/vidéos ?'))return;await run(async()=>{const files=media.filter(m=>m.project_id===p.id).map(m=>m.storage_path);if(files.length){const r=await supabase.storage.from(BUCKET).remove(files);if(r.error)throw r.error}const r=await supabase.from('projects').delete().eq('id',p.id);if(r.error)throw r.error;setSelected(null);setEditing(false);await load();notice('Projet supprimé.')})}
 const updateMedia=()=>run(async()=>{const r=await supabase.from('media').update({project_id:mediaEdit.project_id||null,title:mediaEdit.title,description:{fr:mediaEdit.description,en:mediaEdit.description,ar:''},tags:mediaEdit.tags.split(',').map(s=>s.trim()).filter(Boolean),alt_text:mediaEdit.alt_text||null}).eq('id',mediaEdit.id);if(r.error)throw r.error;setMediaEdit(null);await load();notice('Média mis à jour.')})
 const chooseCover=async m=>run(async()=>{const featured=selectedFeatured.filter(id=>id!==m.id);setSelectedFeatured(featured);if(!selected?.id)return;const r=await supabase.from('projects').update({cover_media_id:m.id,featured_media_ids:featured}).eq('id',selected.id);if(r.error)throw r.error;const {data}=await supabase.from('projects').select('*').eq('id',selected.id).single();setSelected(data);setSelectedFeatured(featured);await load();notice('Image principale synchronisée avec le site public.')})
 const saveSettings=()=>run(async()=>{const row={artist_name:settingsForm.artist_name,hero_title:{fr:settingsForm.hero_fr,en:settingsForm.hero_fr,ar:settingsForm.hero_fr},bio:{fr:settingsForm.bio_fr,en:settingsForm.bio_fr,ar:settingsForm.bio_fr},updated_at:new Date().toISOString()};const r=await supabase.from('site_settings').update(row).eq('id',true);if(r.error)throw r.error;await load();notice('Profil et paramètres du site enregistrés.')})
 const saveContact=()=>run(async()=>{if(!contactForm.platform)throw Error('Choisissez un contact.');if(contactForm.enabled&&!contactForm.url.trim())throw Error('Renseignez le numéro, l’adresse Gmail ou le profil.');const row={platform:contactForm.platform,label:contactForm.platform,url:normalizeContactUrl(contactForm.platform,contactForm.url),enabled:contactForm.enabled,sort_order:contacts.findIndex(c=>c.platform===contactForm.platform)>=0?contacts.findIndex(c=>c.platform===contactForm.platform):contacts.length};const r=(contactId||contacts.some(c=>c.platform===contactForm.platform))?await supabase.from('contact_links').update(row).eq('id',contactId||contacts.find(c=>c.platform===contactForm.platform).id):await supabase.from('contact_links').insert(row);if(r.error)throw r.error;setContactForm(blankContact);setContactId(null);await load();notice('Lien de contact enregistré.')})
 const editContact=c=>{setContactId(c.id);setContactForm({platform:c.platform,label:c.label||'',url:c.url,enabled:c.enabled})}
 const deleteContact=async c=>{if(!confirm('Supprimer ce lien de contact ?'))return;await run(async()=>{const r=await supabase.from('contact_links').delete().eq('id',c.id);if(r.error)throw r.error;await load()})}
 const addCategory=()=>run(async()=>{if(!categoryName.trim())return;const r=await supabase.from('categories').insert({name:{fr:categoryName,en:categoryName,ar:''},slug:slug(categoryName),sort_order:categories.length});if(r.error)throw r.error;setCategoryName('');await load()})
 const deleteCategory=async c=>{if(!confirm('Supprimer cette catégorie ?'))return;await run(async()=>{const r=await supabase.from('categories').delete().eq('id',c.id);if(r.error)throw r.error;await load()})}
 const tabs=[['projects','▦','Projets'],['settings','⚙','Paramètres'],['profile','◉','Profile']];const touchStart=useRef(null);const switchTab=dir=>{const i=tabs.findIndex(x=>x[0]===tab);setTab(tabs[(i+dir+tabs.length)%tabs.length][0]);setSelected(null);setEditing(false);setMessage('')}
 const visibleMedia=selected?media.filter(m=>m.project_id===selected.id):[]
 return <div className="admin-app" onTouchStart={e=>{touchStart.current={x:e.touches[0].clientX,y:e.touches[0].clientY}}} onTouchEnd={e=>{if(!touchStart.current)return;const dx=e.changedTouches[0].clientX-touchStart.current.x,dy=e.changedTouches[0].clientY-touchStart.current.y;if(Math.abs(dx)>75&&Math.abs(dx)>Math.abs(dy)*1.3)switchTab(dx<0?1:-1);touchStart.current=null}}>
  <main className="admin-content"><header className="admin-top"><div><p className="eyebrow">WALIDESIGN / STUDIO</p><h1>{selected?'Gestion du projet':tabs.find(x=>x[0]===tab)?.[2]}</h1></div><div className="admin-top-actions"></div></header>
   {message&&<div className="admin-notice"><Check size={16}/>{message}</div>}{busy&&<div className="busy-line"><span style={{width:progress+'%'}}/></div>}
   {tab==='projects'&&<>{!editing?<><div className="admin-toolbar"><div><h2>Vos projets</h2><p>{projects.length} projet(s) dans votre portfolio</p></div><button className="primary-action" onClick={()=>openProject(null)}><Plus size={17}/> Nouveau projet</button></div><div className="project-admin-list">{projects.map(p=>{const count=media.filter(m=>m.project_id===p.id).length,cover=media.find(m=>m.id===p.cover_media_id)||media.find(m=>m.project_id===p.id);return <article className="project-admin-card" key={p.id}><div className="admin-project-thumb">{cover?<img src={publicUrl(cover.storage_path)}/>:<span>W</span>}</div><div className="admin-project-info"><h3>{p.title}</h3><p>{formatProjectDate(p.project_date)||'Date non définie'} · {count} média(s)</p><div className="tag-list">{(p.tags||[]).map(x=><span key={x}>{x}</span>)}</div></div><div className="project-admin-actions"><button className="project-admin-open" aria-label="Ouvrir et modifier" title="Ouvrir et modifier" onClick={()=>openProject(p)}><Pencil size={17}/></button><button className="project-admin-delete" aria-label="Supprimer" title="Supprimer" onClick={()=>deleteProject(p)}><Trash2 size={17}/></button></div></article>})}</div></>:<><button className="back-link" onClick={()=>{setSelected(null);setEditing(false);setPendingFiles([])}}><ChevronLeft size={17}/> Retour aux projets</button><div className="editor-layout"><section className="editor-main"><div className="admin-panel"><div className="panel-heading"><div><p className="eyebrow">INFORMATIONS DU PROJET</p><h2>{selected?'Modifier le projet':'Nouveau projet'}</h2></div><span className="status-pill">En ligne</span></div><div className="editor-grid"><label className="full-field">Nom du projet<input value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="Ex. Décoration artisanale"/></label><label>Catégorie<select value={form.category_id} onChange={e=>setForm({...form,category_id:e.target.value})}><option value="">Sans catégorie</option>{categories.map(c=><option key={c.id} value={c.id}>{tr(c.name,'fr')}</option>)}</select></label><label>Date de création<input type="date" value={form.project_date} onChange={e=>setForm({...form,project_date:e.target.value})}/></label><label className="full-field">Description<textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Présentez ce projet…"/></label><label className="full-field">Tags du projet<input value={form.tags} onChange={e=>setForm({...form,tags:e.target.value})} placeholder="Peinture, décoration, fait main…"/><small>Les tags du projet aident les visiteurs à trouver toutes ses œuvres.</small></label></div></div>
   <div className="admin-panel"><div className="panel-heading"><div><p className="eyebrow">COLLECTION</p><h2>Photos & vidéos</h2></div><span className="count-pill">{visibleMedia.length} média(s) · aperçu public : 1 + 4</span></div><div className="upload-zone"><Upload size={25}/><b>{t.upload}</b><span>Saisissez le nom du projet, puis choisissez vos photos ou vidéos : leur envoi démarre automatiquement. L’aperçu public affiche 1 photo principale et jusqu’à 4 miniatures.</span><label htmlFor="project-media-picker" className="primary-action upload-picker-label">Choisir des photos ou vidéos</label><input id="project-media-picker" className="real-file-input" type="file" multiple accept="image/*,video/*" onChange={async e=>{const input=e.currentTarget;const files=Array.from(input.files||[]);await uploadFiles(files);input.value=''}}/>{pendingFiles.length>0&&<small>{pendingFiles.length} fichier(s) prêt(s) à être envoyé(s) avec le projet.</small>}</div>{busy&&<div className="upload-progress"><span style={{width:progress+'%'}}/></div>}{pendingFiles.length>0&&<p className="admin-notice">{pendingFiles.length} nouveau(x) fichier(s) en attente d’enregistrement.</p>}{!visibleMedia.length?<p className="empty-state">{t.none}</p>:<div className="media-admin-grid">{visibleMedia.map(m=><article key={m.id} className="media-admin-card"><div className="media-admin-preview">{m.media_type==='video'?<><video src={publicUrl(m.storage_path)}/><span className="video-mark"><Film size={17}/></span></>:<img src={publicUrl(m.storage_path)}/>}</div><div className="media-admin-info"><b>{m.title||'Sans titre'}</b><small>{(m.tags||[]).join(' · ')||'Aucun tag'}</small><div className="media-actions"><label className="media-choice"><input type="checkbox" checked={m.id===selected.cover_media_id} disabled={m.media_type!=='photo'} onChange={()=>chooseCover(m)}/> Principale</label><label className="media-choice"><input type="checkbox" checked={selectedFeatured.includes(m.id)} disabled={m.media_type!=='photo'||m.id===selected.cover_media_id||(!selectedFeatured.includes(m.id)&&selectedFeatured.length>=4)} onChange={async e=>{const next=e.target.checked?[...selectedFeatured,m.id]:selectedFeatured.filter(id=>id!==m.id);setSelectedFeatured(next);const r=await supabase.from('projects').update({featured_media_ids:next}).eq('id',selected.id);if(r.error){notice(r.error.message);return}const {data}=await supabase.from('projects').select('*').eq('id',selected.id).single();setSelected(data);await load()}}/> Secondaire</label><button onClick={()=>setMediaEdit({...m,description:tr(m.description,'fr'),tags:(m.tags||[]).join(', ')})}><Pencil size={14}/> Détails</button><button className="danger-text" onClick={()=>deleteMedia(m)}><Trash2 size={14}/></button></div></div></article>)}</div>}</div><button className="primary-action save-project-final" disabled={busy} onClick={saveProject}><Check size={16}/>{busy?'Enregistrement…':'Enregistrer le projet et tous les médias'}</button></section>
   <aside className="editor-side"><div className="admin-panel"><p className="eyebrow">PUBLICATION</p><h3>Image principale & miniatures</h3><p className="helper-text">Sélectionnez une photo « Principale », puis jusqu’à quatre photos « Secondaire ». Les quatre miniatures apparaîtront sous la grande image sur le site.</p><p className="helper-text">{selectedFeatured.length} miniature(s) sélectionnée(s) pour l’aperçu (maximum 4).</p>{(()=>{const cover=media.find(m=>m.id===selected?.cover_media_id);return cover?<img className="cover-preview" src={publicUrl(cover.storage_path)}/>:<div className="cover-empty">Aucune couverture</div>})()}<p className="helper-text">Les modifications sont synchronisées sur le site public.</p>{selected?.id&&<button className="danger-wide" onClick={()=>deleteProject(selected)}>Supprimer le projet</button>}</div></aside></div></>}</>}
   {tab==='settings'&&<><div className="admin-panel"><h2>Contacts</h2><p className="helper-text">Renseignez chaque contact directement sous son nom. Les liens enregistrés apparaissent automatiquement sur le site public.</p>{contactTypes.map(type=>{const existing=contacts.find(c=>c.platform===type.id);const draft=contactDraft[type.id]??existing?.url??'';return <div className="contact-inline-config" key={type.id}><div className="contact-admin-icon">{contactIcon(type.id)}</div><div className="contact-inline-fields"><b>{type.fr} {contactTag(type.id)}</b><input aria-label={type.fr} value={draft} onChange={e=>setContactDraft(old=>({...old,[type.id]:e.target.value}))} placeholder={type.id==='Phone'||type.id==='WhatsApp'?'+216 …':type.id==='Gmail'?'nom@gmail.com':'https://…'}/><button className="primary-action" disabled={busy} onClick={()=>run(async()=>{const row={platform:type.id,label:type.fr,url:normalizeContactUrl(type.id,draft),enabled:!!draft.trim(),sort_order:contactTypes.findIndex(x=>x.id===type.id)};const r=existing?await supabase.from('contact_links').update(row).eq('id',existing.id):await supabase.from('contact_links').insert(row);if(r.error)throw r.error;await load();notice('Contact enregistré.')})}><Check size={15}/> Enregistrer</button></div></div>})}</div><div className="admin-panel"><h2>Catégories</h2><p className="helper-text">Ajoutez les disciplines proposées dans le portfolio.</p><div className="inline-create"><input value={categoryName} onChange={e=>setCategoryName(e.target.value)} placeholder="Nouvelle catégorie…"/><button className="primary-action" onClick={addCategory}><Plus size={16}/> Ajouter</button></div>{categories.map(c=><div className="contact-admin-row" key={c.id}><div className="contact-admin-icon">◇</div><div><b>{tr(c.name,'fr')}</b><small>{c.slug}</small></div><button className="icon-danger" onClick={()=>deleteCategory(c)}><Trash2 size={16}/></button></div>)}</div></>}
   {tab==='profile'&&settingsForm&&<div className="admin-panel"><p className="eyebrow">HOMEPAGE & BIOGRAPHIE</p><h2>Informations de l’artiste</h2><div className="editor-grid"><label className="full-field">Nom de l’artiste<input value={settingsForm.artist_name} onChange={e=>setSettingsForm({...settingsForm,artist_name:e.target.value})}/></label><label className="full-field">Titre principal — Français<input value={settingsForm.hero_fr} onChange={e=>setSettingsForm({...settingsForm,hero_fr:e.target.value})}/></label><label className="full-field">Biographie — Français<textarea value={settingsForm.bio_fr} onChange={e=>setSettingsForm({...settingsForm,bio_fr:e.target.value})}/></label></div><button className="primary-action" onClick={saveSettings}><Check size={16}/> Enregistrer les informations</button></div>}
   

  </main>
  <nav className="admin-bottom-tabs">{tabs.map(([id,icon,label])=><button key={id} className={tab===id?'active':''} onClick={()=>{setTab(id);setSelected(null);setEditing(false);setMessage('')}}><span>{icon}</span>{label}</button>)}</nav>
  {mediaEdit&&<div className="editor-modal-backdrop" onClick={()=>setMediaEdit(null)}><section className="editor-modal" onClick={e=>e.stopPropagation()}><button className="close-button" onClick={()=>setMediaEdit(null)}><X/></button><p className="eyebrow">MÉTADONNÉES DU MÉDIA</p><h2>Modifier le média</h2><label>Titre<input value={mediaEdit.title||''} onChange={e=>setMediaEdit({...mediaEdit,title:e.target.value})}/></label><label>Description<textarea value={mediaEdit.description||''} onChange={e=>setMediaEdit({...mediaEdit,description:e.target.value})}/></label><label>Tags propres à cette image/vidéo<input value={mediaEdit.tags||''} onChange={e=>setMediaEdit({...mediaEdit,tags:e.target.value})}/></label><label>Texte alternatif<input value={mediaEdit.alt_text||''} onChange={e=>setMediaEdit({...mediaEdit,alt_text:e.target.value})}/></label><label>Associer au projet<select value={mediaEdit.project_id||''} onChange={e=>setMediaEdit({...mediaEdit,project_id:e.target.value||null})}><option value="">Médiathèque générale</option>{projects.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label><button className="primary-action" onClick={updateMedia}><Check size={16}/> Enregistrer</button></section></div>}
 </div>
}
export default App
