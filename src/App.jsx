import { useEffect, useMemo, useState } from 'react'
import { supabase, BUCKET, publicUrl } from './supabase'
import { Capacitor } from '@capacitor/core'
import { ArrowDown, ArrowUpRight, Camera, Check, ChevronLeft, ExternalLink, Film, Globe2, ImagePlus, Instagram, Mail, Menu, MessageCircle, Pencil, Phone, Plus, Search, Settings2, Trash2, Upload, X } from 'lucide-react'

const languages = {
 fr:{flag:'🇫🇷',projects:'Projets',about:'À propos',contact:'Contact',intro:'L’art prend forme',sub:'Création, matière et imagination.',explore:'Découvrir les projets',all:'Projets sélectionnés',search:'Rechercher un projet, une œuvre ou un tag…',empty:'Les projets seront bientôt présentés ici.',artist:'L’artiste',connect:'Parlons de votre projet',admin:'Administration',save:'Enregistrer',cancel:'Annuler',create:'Créer un projet',edit:'Modifier',delete:'Supprimer',media:'Médias',category:'Catégorie',date:'Date',tags:'Tags',description:'Description',upload:'Ajouter des photos ou vidéos',none:'Aucun média pour le moment'},
 en:{flag:'🇬🇧',projects:'Projects',about:'About',contact:'Contact',intro:'Art takes shape',sub:'Creation, material and imagination.',explore:'Explore the work',all:'Selected projects',search:'Search projects, artwork or tags…',empty:'Projects will appear here soon.',artist:'The artist',connect:'Let’s discuss your project',admin:'Administration',save:'Save',cancel:'Cancel',create:'Create project',edit:'Edit',delete:'Delete',media:'Media',category:'Category',date:'Date',tags:'Tags',description:'Description',upload:'Add photos or videos',none:'No media yet'},
 ar:{flag:'🇹🇳',projects:'الأعمال',about:'نبذة',contact:'اتصل',intro:'الفن يأخذ شكلاً',sub:'إبداع ومادة وخيال.',explore:'اكتشف الأعمال',all:'أعمال مختارة',search:'ابحث عن مشروع أو عمل أو وسم…',empty:'ستظهر الأعمال هنا قريباً.',artist:'الفنان',connect:'لنتحدث عن مشروعك',admin:'الإدارة',save:'حفظ',cancel:'إلغاء',create:'إنشاء مشروع',edit:'تعديل',delete:'حذف',media:'الوسائط',category:'الفئة',date:'التاريخ',tags:'الوسوم',description:'الوصف',upload:'إضافة صور أو فيديوهات',none:'لا توجد وسائط بعد'}
}
const tr=(v,l='fr')=>v&&typeof v==='object'?(v[l]||v.fr||v.en||''):v||''
const slug=s=>(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
const adminNav={fr:['Projets','Contacts','Profil & accueil','Catégories','Médiathèque','Apparence'],en:['Projects','Contacts','Profile & homepage','Categories','Media library','Appearance'],ar:['المشاريع','جهات الاتصال','الملف والصفحة الرئيسية','التصنيفات','مكتبة الوسائط','المظهر']}
const blankProject={title:'',description:'',category_id:'',project_date:'',tags:''}
const blankContact={platform:'',label:'',url:'',enabled:true}
const normalizeContactUrl=(platform,value)=>{const p=(platform||'').toLowerCase(),raw=(value||'').trim();if(p.includes('whatsapp')&&!/^(https?:|whatsapp:)/i.test(raw))return 'https://wa.me/'+raw.replace(/[^0-9]/g,'');if((p.includes('phone')||p.includes('téléphone')||p.includes('telephone'))&&!/^(tel:|https?:)/i.test(raw))return 'tel:'+raw.replace(/[^0-9+]/g,'');if((p.includes('gmail')||p.includes('email')||p.includes('mail'))&&raw.includes('@')&&!/^mailto:/i.test(raw))return 'mailto:'+raw;if((p.includes('instagram')||p.includes('tiktok')||p.includes('facebook'))&&!/^https?:/i.test(raw)){const host=p.includes('instagram')?'https://instagram.com/':p.includes('tiktok')?'https://tiktok.com/@':'https://facebook.com/';return host+raw.replace(/^@/,'')}return raw}
const contactIcon=p=>{const s=(p||'').toLowerCase();if(s.includes('whatsapp'))return <MessageCircle size={17}/>;if(s.includes('phone')||s.includes('téléphone')||s.includes('telephone'))return <Phone size={17}/>;if(s.includes('mail')||s.includes('gmail'))return <Mail size={17}/>;if(s.includes('instagram'))return <Instagram size={17}/>;return <ArrowUpRight size={17}/>}

function IntroSplash(){
 const [show,setShow]=useState(!sessionStorage.getItem('wd-intro'))
 useEffect(()=>{if(!show)return;const t=setTimeout(()=>{setShow(false);sessionStorage.setItem('wd-intro','1')},1700);return()=>clearTimeout(t)},[show])
 if(!show)return null
 return <div className="intro-splash"><div className="intro-monogram">W<span>.</span></div><div className="intro-rule"/><p>WALIDESIGN · ART & CRÉATION</p></div>
}

function App(){
 const [lang,setLang]=useState('fr'),[settings,setSettings]=useState({}),[projects,setProjects]=useState([]),[media,setMedia]=useState([]),[categories,setCategories]=useState([]),[contacts,setContacts]=useState([]),[query,setQuery]=useState(''),[category,setCategory]=useState(''),[active,setActive]=useState(null),[lightbox,setLightbox]=useState(null),[loading,setLoading]=useState(true)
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
 },[admin,projects,contacts,lang])
 const filtered=useMemo(()=>projects.filter(p=>{
  const text=[p.title,tr(p.description,lang),(p.tags||[]).join(' '),...media.filter(m=>m.project_id===p.id).flatMap(m=>[m.title,tr(m.description,lang),(m.tags||[]).join(' ')])].join(' ').toLowerCase()
  return text.includes(query.toLowerCase())&&(!category||p.category_id===category)
 }),[projects,media,query,category,lang])
 const projectMedia=id=>media.filter(m=>m.project_id===id)
 const event=(type,pid=null,mid=null)=>supabase.from('analytics_events').insert({event_type:type,project_id:pid,media_id:mid,path:location.pathname})
 const setLanguage=k=>{setLang(k);localStorage.setItem('walidesign-language',k)}
 useEffect(()=>{setLang(localStorage.getItem('walidesign-language')||'fr')},[])
 if(admin)return <><IntroSplash/><Admin {...{projects,media,categories,settings,contacts,load}}/></>
 return <main className="public-site" dir={lang==='ar'?'rtl':'ltr'}>
  <IntroSplash/>
  <header className="topbar">
   <a className="brand" href="#home"><span className="brand-mark">W</span><span>WaliDesign</span></a>
   <nav><a href="#contact">{t.contact}</a><a href="#about">{t.about}</a><a href="#projects">{t.projects}</a></nav>
   <div className="lang-switch">{Object.entries(languages).map(([k,v])=><button className={lang===k?'selected':''} key={k} onClick={()=>setLanguage(k)}>{v.flag}</button>)}</div>
  </header>
  <section id="home" className="hero">
   <div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/>
   <p className="eyebrow reveal">ART · DESIGN · SAVOIR-FAIRE</p>
   <h1 className="reveal">{settings.artist_name||'WaliDesign'}<span>.</span></h1>
   <p className="hero-title reveal">{tr(settings.hero_title,lang)||t.intro}</p>
   <p className="hero-bio reveal">{tr(settings.bio,lang)||t.sub}</p>
   <a className="outline-button reveal" href="#projects">{t.explore}<ArrowDown size={16}/></a>
   <div className="hero-quick-contacts reveal">{contacts.filter(c=>c.enabled).map(c=><a key={c.id} href={c.url} target="_blank" rel="noreferrer" aria-label={c.platform}>{contactIcon(c.platform)}<span>{c.label||c.platform}</span></a>)}</div>
   <div className="hero-bottom"><span>PORTFOLIO · 2027</span><span>SCROLL TO DISCOVER ↓</span></div>
  </section>
  <section id="contact" className="contact-section section reveal">
   <div className="section-kicker">01 / CONTACT & PROFILE</div>
   <div className="contact-layout">
    <div><p className="eyebrow">{t.connect}</p><h2>{settings.artist_name||'WaliDesign'}</h2><p className="body-copy">{tr(settings.bio,lang)||t.sub}</p><a className="text-link" href="#about">{t.about} <ArrowDown size={15}/></a></div>
    <div className="contact-panel"><p className="eyebrow">{lang==='fr'?'RESTONS EN CONTACT':lang==='ar'?'ابقَ على تواصل':'GET IN TOUCH'}</p><div className="contact-links">{contacts.filter(c=>c.enabled).map(c=><a key={c.id} href={c.url} target="_blank" rel="noreferrer">{contactIcon(c.platform)}<span>{c.label||c.platform}</span><ArrowUpRight className="link-arrow" size={14}/></a>)}</div></div>
   </div>
  </section>
  <section id="about" className="about-section section reveal">
   <div className="section-kicker">02 / {t.artist.toUpperCase()}</div><div className="about-inner"><p className="eyebrow">{t.artist}</p><h2>{tr(settings.hero_title,lang)||t.intro}</h2><p>{tr(settings.bio,lang)||t.sub}</p></div>
  </section>
  <section id="projects" className="projects-section section">
   <div className="section-kicker reveal">03 / PORTFOLIO</div><div className="section-heading reveal"><div><p className="eyebrow">{lang==='fr'?'SÉLECTION DE TRAVAUX':lang==='ar'?'أعمال مختارة':'SELECTED WORK'}</p><h2>{t.all}</h2></div><label className="search-field"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={t.search}/></label></div>
   <div className="filter-row reveal"><button className={!category?'active':''} onClick={()=>setCategory('')}>{lang==='fr'?'Tout':lang==='ar'?'الكل':'All'}</button>{categories.map(c=><button className={category===c.id?'active':''} key={c.id} onClick={()=>setCategory(c.id)}>{tr(c.name,lang)}</button>)}</div>
   {loading?<p className="empty-state">Chargement…</p>:!filtered.length?<p className="empty-state">{t.empty}</p>:<div className="portfolio-grid">{filtered.map((p,i)=>{const items=projectMedia(p.id),cover=items.find(m=>m.id===p.cover_media_id)||items[0];return <article className="portfolio-card reveal" key={p.id} onClick={()=>{setActive(p);event('project_view',p.id)}}><div className="portfolio-image">{cover?<img src={publicUrl(cover.storage_path)} alt={cover.alt_text||p.title}/>:<div className="art-placeholder">W<span>{String(i+1).padStart(2,'0')}</span></div>}<span className="image-index">{String(i+1).padStart(2,'0')}</span><span className="image-open"><ArrowUpRight/></span></div><div className="portfolio-meta"><div><h3>{p.title}</h3><p>{tr(p.description,lang)}</p></div><span>{p.project_date?.slice(0,4)||''}</span></div></article>})}</div>}
  </section>
  <footer className="site-footer"><span>© 2027 WALIDESIGN</span><a href="?admin=1">ADMIN ↗</a><span>ART · DESIGN · CRÉATION</span></footer>
  {active&&<div className="project-overlay" onClick={()=>setActive(null)}><section className="project-detail" onClick={e=>e.stopPropagation()}><button className="close-button" onClick={()=>setActive(null)}><X/></button><button className="back-link" onClick={()=>setActive(null)}><ChevronLeft size={16}/> {t.projects}</button><p className="eyebrow">PROJECT / {active.project_date||'PORTFOLIO'}</p><h2>{active.title}</h2><p className="detail-description">{tr(active.description,lang)}</p><div className="detail-tags">{(active.tags||[]).map(tag=><span key={tag}>{tag}</span>)}</div><div className="detail-gallery">{projectMedia(active.id).map(m=><button key={m.id} onClick={()=>{setLightbox(m);event('media_view',active.id,m.id)}}>{m.media_type==='video'?<video src={publicUrl(m.storage_path)} muted/>:<img src={publicUrl(m.storage_path)} alt={m.alt_text||m.title}/>}<span>{m.title}</span></button>)}</div></section></div>}
  {lightbox&&<div className="lightbox" onClick={()=>setLightbox(null)}><button className="close-button"><X/></button>{lightbox.media_type==='video'?<video controls autoPlay src={publicUrl(lightbox.storage_path)}/>:<img src={publicUrl(lightbox.storage_path)}/>}</div>}
 </main>
}

function Admin({projects,media,categories,settings,contacts,load}){
 const [tab,setTab]=useState('projects'),[selected,setSelected]=useState(null),[form,setForm]=useState(blankProject),[contactForm,setContactForm]=useState(blankContact),[contactId,setContactId]=useState(null),[settingsForm,setSettingsForm]=useState(null),[categoryName,setCategoryName]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[progress,setProgress]=useState(0),[mediaEdit,setMediaEdit]=useState(null),[language,setLanguage]=useState(localStorage.getItem('walidesign-language')||'fr'),[theme,setTheme]=useState(localStorage.getItem('wd-theme')||'dark')
 const t=languages[language]
 useEffect(()=>{document.documentElement.dataset.theme=theme;localStorage.setItem('wd-theme',theme)},[theme])
 useEffect(()=>{if(settings&&!settingsForm)setSettingsForm({artist_name:settings.artist_name||'WaliDesign',hero_fr:settings.hero_title?.fr||'',hero_en:settings.hero_title?.en||'',hero_ar:settings.hero_title?.ar||'',bio_fr:settings.bio?.fr||'',bio_en:settings.bio?.en||'',bio_ar:settings.bio?.ar||'',seo_title:settings.seo?.title||'',seo_description:settings.seo?.description||''})},[settings])
 const notice=s=>setMessage(s)
 const run=async fn=>{setBusy(true);setMessage('');try{await fn()}catch(e){console.error(e);notice(e.message||'Une erreur est survenue')}finally{setBusy(false)}}
 const openProject=p=>{setSelected(p);setForm(p?{title:p.title||'',description:tr(p.description,'fr'),category_id:p.category_id||'',project_date:p.project_date||'',tags:(p.tags||[]).join(', ')}:blankProject);setMediaEdit(null);setTab('projects')}
 const saveProject=()=>run(async()=>{
  if(!form.title.trim())throw Error('Le titre du projet est obligatoire.')
  const row={title:form.title.trim(),description:{fr:form.description,en:form.description,ar:''},category_id:form.category_id||null,project_date:form.project_date||null,tags:form.tags.split(',').map(s=>s.trim()).filter(Boolean),published:true,updated_at:new Date().toISOString()}
  let result
  if(selected)result=await supabase.from('projects').update(row).eq('id',selected.id).select().single()
  else result=await supabase.from('projects').insert({...row,slug:slug(form.title)+'-'+Date.now().toString().slice(-6)}).select().single()
  if(result.error)throw result.error
  setSelected(result.data);await load();notice('Projet enregistré. Vous pouvez maintenant gérer ses médias.')
 })
 const uploadFiles=async(files,projectId)=>{
  if(!files?.length)return
  setBusy(true);setMessage('');setProgress(0)
  const total=files.length
  try{
   for(let i=0;i<total;i++){
    const file=files[i]
    if(!file.type.startsWith('image/')&&!file.type.startsWith('video/'))throw Error('Format non pris en charge : '+file.name)
    const path=(projectId||'library')+'/'+Date.now()+'-'+Math.random().toString(36).slice(2,8)+'-'+slug(file.name)
    const up=await supabase.storage.from(BUCKET).upload(path,file,{upsert:false,contentType:file.type})
    if(up.error)throw up.error
    const inserted=await supabase.from('media').insert({project_id:projectId||null,media_type:file.type.startsWith('video/')?'video':'photo',storage_path:path,title:file.name.replace(/\.[^.]+$/,''),description:{fr:'',en:'',ar:''},tags:[],sort_order:media.length+i}).select().single()
    if(inserted.error){await supabase.storage.from(BUCKET).remove([path]);throw inserted.error}
    setProgress(Math.round((i+1)/total*100))
   }
   await load();if(projectId){const {data}=await supabase.from('projects').select('*').eq('id',projectId).single();if(data)setSelected(data)}
   notice(total+' fichier(s) envoyé(s) et enregistrés dans le cloud.')
  }finally{setBusy(false)}
 }
 const deleteMedia=async m=>{if(!confirm('Supprimer définitivement ce média ?'))return;await run(async()=>{const coverReset=await supabase.from('projects').update({cover_media_id:null}).eq('cover_media_id',m.id);if(coverReset.error)throw coverReset.error;const a=await supabase.storage.from(BUCKET).remove([m.storage_path]);if(a.error)throw a.error;const b=await supabase.from('media').delete().eq('id',m.id);if(b.error)throw b.error;await load();if(selected){const {data}=await supabase.from('projects').select('*').eq('id',selected.id).single();setSelected(data)}})}
 const deleteProject=async p=>{if(!confirm('Supprimer le projet « '+p.title+' » et toutes ses photos/vidéos ?'))return;await run(async()=>{const files=media.filter(m=>m.project_id===p.id).map(m=>m.storage_path);if(files.length){const r=await supabase.storage.from(BUCKET).remove(files);if(r.error)throw r.error}const r=await supabase.from('projects').delete().eq('id',p.id);if(r.error)throw r.error;setSelected(null);await load();notice('Projet supprimé.')})}
 const updateMedia=()=>run(async()=>{const r=await supabase.from('media').update({project_id:mediaEdit.project_id||null,title:mediaEdit.title,description:{fr:mediaEdit.description,en:mediaEdit.description,ar:''},tags:mediaEdit.tags.split(',').map(s=>s.trim()).filter(Boolean),alt_text:mediaEdit.alt_text||null}).eq('id',mediaEdit.id);if(r.error)throw r.error;setMediaEdit(null);await load();notice('Média mis à jour.')})
 const chooseCover=async m=>run(async()=>{const r=await supabase.from('projects').update({cover_media_id:m.id}).eq('id',selected.id);if(r.error)throw r.error;const {data}=await supabase.from('projects').select('*').eq('id',selected.id).single();setSelected(data);await load();notice('Image de couverture mise à jour.')})
 const saveSettings=()=>run(async()=>{const row={artist_name:settingsForm.artist_name,hero_title:{fr:settingsForm.hero_fr,en:settingsForm.hero_en,ar:settingsForm.hero_ar},bio:{fr:settingsForm.bio_fr,en:settingsForm.bio_en,ar:settingsForm.bio_ar},seo:{title:settingsForm.seo_title,description:settingsForm.seo_description},updated_at:new Date().toISOString()};const r=await supabase.from('site_settings').update(row).eq('id',true);if(r.error)throw r.error;await load();notice('Profil et paramètres du site enregistrés.')})
 const saveContact=()=>run(async()=>{if(!contactForm.platform.trim()||!contactForm.url.trim())throw Error('La plateforme et le lien sont obligatoires.');const row={...contactForm,url:normalizeContactUrl(contactForm.platform,contactForm.url),sort_order:contacts.length};const r=contactId?await supabase.from('contact_links').update(row).eq('id',contactId):await supabase.from('contact_links').insert(row);if(r.error)throw r.error;setContactForm(blankContact);setContactId(null);await load();notice('Lien de contact enregistré.')})
 const editContact=c=>{setContactId(c.id);setContactForm({platform:c.platform,label:c.label||'',url:c.url,enabled:c.enabled})}
 const deleteContact=async c=>{if(!confirm('Supprimer ce lien de contact ?'))return;await run(async()=>{const r=await supabase.from('contact_links').delete().eq('id',c.id);if(r.error)throw r.error;await load()})}
 const addCategory=()=>run(async()=>{if(!categoryName.trim())return;const r=await supabase.from('categories').insert({name:{fr:categoryName,en:categoryName,ar:''},slug:slug(categoryName),sort_order:categories.length});if(r.error)throw r.error;setCategoryName('');await load()})
 const deleteCategory=async c=>{if(!confirm('Supprimer cette catégorie ?'))return;await run(async()=>{const r=await supabase.from('categories').delete().eq('id',c.id);if(r.error)throw r.error;await load()})}
 const labels=adminNav[language];const tabs=[['projects','▦',labels[0]],['contacts','↗',labels[1]],['profile','◉',labels[2]],['categories','◇',labels[3]],['library','▧',labels[4]],['appearance','✧',labels[5]]]
 const visibleMedia=selected?media.filter(m=>m.project_id===selected.id):media
 return <div className="admin-app">
  <aside className="admin-sidebar"><a className="admin-brand" href="?admin=1"><span>W</span><b>WaliDesign</b></a><p className="sidebar-caption">ESPACE DE CRÉATION</p>{tabs.map(([id,icon,label])=><button key={id} className={tab===id?'active':''} onClick={()=>{setTab(id);setSelected(null);setMessage('')}}><span>{icon}</span>{label}</button>)}<div className="sidebar-bottom"><button onClick={()=>location.href=location.pathname}>↗ Voir le site</button><span>WALIDESIGN · 2027</span></div></aside>
  <main className="admin-content"><header className="admin-top"><div><p className="eyebrow">WALIDESIGN / STUDIO</p><h1>{selected?'Gestion du projet':tabs.find(x=>x[0]===tab)?.[2]}</h1></div><div className="admin-top-actions"><span className="cloud-status"><i/> Cloud synchronisé</span><button className="theme-switch" onClick={()=>setTheme(theme==='dark'?'light':'dark')}>{theme==='dark'?'☼':'☾'}</button><div className="admin-language">{Object.entries(languages).map(([k,v])=><button className={language===k?'active':''} key={k} onClick={()=>{setLanguage(k);localStorage.setItem('walidesign-language',k)}}>{v.flag}</button>)}</div></div></header>
   {message&&<div className="admin-notice"><Check size={16}/>{message}</div>}{busy&&<div className="busy-line"><span style={{width:progress+'%'}}/></div>}
   {tab==='projects'&&<>{!selected?<><div className="admin-toolbar"><div><h2>Vos projets</h2><p>{projects.length} projet(s) dans votre portfolio</p></div><button className="primary-action" onClick={()=>openProject(null)}><Plus size={17}/> Nouveau projet</button></div><div className="project-admin-list">{projects.map(p=>{const count=media.filter(m=>m.project_id===p.id).length,cover=media.find(m=>m.id===p.cover_media_id)||media.find(m=>m.project_id===p.id);return <article className="project-admin-card" key={p.id}><div className="admin-project-thumb">{cover?<img src={publicUrl(cover.storage_path)}/>:<span>W</span>}</div><div className="admin-project-info"><h3>{p.title}</h3><p>{p.project_date||'Date non définie'} · {count} média(s)</p><div className="tag-list">{(p.tags||[]).map(x=><span key={x}>{x}</span>)}</div></div><button className="secondary-action" onClick={()=>openProject(p)}><Pencil size={15}/> Ouvrir & modifier</button><button className="icon-danger" onClick={()=>deleteProject(p)}><Trash2 size={17}/></button></article>})}</div></>:<><button className="back-link" onClick={()=>setSelected(null)}><ChevronLeft size={17}/> Retour aux projets</button><div className="editor-layout"><section className="editor-main"><div className="admin-panel"><div className="panel-heading"><div><p className="eyebrow">INFORMATIONS DU PROJET</p><h2>{selected?'Modifier le projet':'Nouveau projet'}</h2></div><span className="status-pill">En ligne</span></div><div className="editor-grid"><label className="full-field">Nom du projet<input value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="Ex. Décoration artisanale"/></label><label>Catégorie<select value={form.category_id} onChange={e=>setForm({...form,category_id:e.target.value})}><option value="">Sans catégorie</option>{categories.map(c=><option key={c.id} value={c.id}>{tr(c.name,'fr')}</option>)}</select></label><label>Date de création<input type="date" value={form.project_date} onChange={e=>setForm({...form,project_date:e.target.value})}/></label><label className="full-field">Description<textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Présentez ce projet…"/></label><label className="full-field">Tags du projet<input value={form.tags} onChange={e=>setForm({...form,tags:e.target.value})} placeholder="Peinture, décoration, fait main…"/><small>Les tags du projet aident les visiteurs à trouver toutes ses œuvres.</small></label></div><button className="primary-action" disabled={busy} onClick={saveProject}><Check size={16}/>{busy?'Enregistrement…':'Enregistrer le projet'}</button></div>
   <div className="admin-panel"><div className="panel-heading"><div><p className="eyebrow">COLLECTION</p><h2>Photos & vidéos</h2></div><span className="count-pill">{visibleMedia.length} fichier(s)</span></div><label className="upload-zone"><Upload size={25}/><b>{t.upload}</b><span>Choisissez plusieurs fichiers depuis votre téléphone. Ils seront envoyés dans le stockage cloud WaliDesign.</span><input type="file" multiple accept="image/*,video/*" disabled={!selected.id||busy} onChange={e=>uploadFiles(Array.from(e.target.files||[]),selected.id)}/></label>{busy&&<div className="upload-progress"><span style={{width:progress+'%'}}/></div>}{!visibleMedia.length?<p className="empty-state">{t.none}</p>:<div className="media-admin-grid">{visibleMedia.map(m=><article key={m.id} className="media-admin-card"><div className="media-admin-preview">{m.media_type==='video'?<><video src={publicUrl(m.storage_path)}/><span className="video-mark"><Film size={17}/></span></>:<img src={publicUrl(m.storage_path)}/>}</div><div className="media-admin-info"><b>{m.title||'Sans titre'}</b><small>{(m.tags||[]).join(' · ')||'Aucun tag'}</small><div className="media-actions"><button onClick={()=>setMediaEdit({...m,description:tr(m.description,'fr'),tags:(m.tags||[]).join(', ')})}><Pencil size={14}/> Détails</button>{m.media_type==='photo'&&<button onClick={()=>chooseCover(m)}>★ Couverture</button>}<button className="danger-text" onClick={()=>deleteMedia(m)}><Trash2 size={14}/></button></div></div></article>)}</div>}</div></section>
   <aside className="editor-side"><div className="admin-panel"><p className="eyebrow">PUBLICATION</p><h3>Image principale</h3><p className="helper-text">Choisissez une photo de la collection pour représenter le projet.</p>{(()=>{const cover=media.find(m=>m.id===selected.cover_media_id);return cover?<img className="cover-preview" src={publicUrl(cover.storage_path)}/>:<div className="cover-empty">Aucune couverture</div>})()}<p className="helper-text">Les modifications sont synchronisées sur le site public.</p><button className="danger-wide" onClick={()=>deleteProject(selected)}>Supprimer le projet</button></div></aside></div></>}</>}
   {tab==='library'&&<><div className="admin-toolbar"><div><h2>Médiathèque</h2><p>Photos et vidéos de tous les projets</p></div><label className="primary-action file-action"><Upload size={16}/> Ajouter des médias<input type="file" multiple accept="image/*,video/*" onChange={e=>uploadFiles(Array.from(e.target.files||[]),null)}/></label></div><div className="media-admin-grid">{media.map(m=><article className="media-admin-card" key={m.id}><div className="media-admin-preview">{m.media_type==='video'?<video src={publicUrl(m.storage_path)}/>:<img src={publicUrl(m.storage_path)}/>}</div><div className="media-admin-info"><b>{m.title||'Sans titre'}</b><small>{projects.find(p=>p.id===m.project_id)?.title||'Non associé à un projet'}</small><div className="media-actions"><button onClick={()=>setMediaEdit({...m,description:tr(m.description,'fr'),tags:(m.tags||[]).join(', ')})}><Pencil size={14}/> Détails</button><button className="danger-text" onClick={()=>deleteMedia(m)}><Trash2 size={14}/></button></div></div></article>)}</div></>}
   {tab==='contacts'&&<><div className="admin-toolbar"><div><h2>Vos coordonnées et réseaux</h2><p>Ces liens apparaissent sur la première page du site.</p></div></div><div className="admin-panel"><h2>{contactId?'Modifier le lien':'Ajouter un lien de contact'}</h2><div className="editor-grid"><label>Plateforme<input value={contactForm.platform} onChange={e=>setContactForm({...contactForm,platform:e.target.value})} placeholder="WhatsApp, Téléphone, Gmail…"/></label><label>Nom affiché<input value={contactForm.label} onChange={e=>setContactForm({...contactForm,label:e.target.value})} placeholder="Écrivez-moi sur WhatsApp"/></label><label className="full-field">Lien ou numéro<input value={contactForm.url} onChange={e=>setContactForm({...contactForm,url:e.target.value})} placeholder="https://wa.me/… ou tel:+216…"/></label><label className="check-field"><input type="checkbox" checked={contactForm.enabled} onChange={e=>setContactForm({...contactForm,enabled:e.target.checked})}/> Afficher sur le site</label></div><button className="primary-action" onClick={saveContact}><Check size={16}/>{contactId?'Mettre à jour':'Ajouter le contact'}</button>{contactId&&<button className="secondary-action" onClick={()=>{setContactId(null);setContactForm(blankContact)}}>Annuler</button>}</div><div className="admin-panel"><h2>Liens affichés sur le site</h2>{contacts.map(c=><div className="contact-admin-row" key={c.id}><div className="contact-admin-icon">{contactIcon(c.platform)}</div><div><b>{c.label||c.platform}</b><small>{c.platform} · {c.url}</small></div><button onClick={()=>editContact(c)}><Pencil size={15}/></button><button className="icon-danger" onClick={()=>deleteContact(c)}><Trash2 size={16}/></button></div>)}</div></>}
   {tab==='profile'&&settingsForm&&<div className="admin-panel"><p className="eyebrow">HOMEPAGE & BIOGRAPHIE</p><h2>Informations de l’artiste</h2><div className="editor-grid"><label className="full-field">Nom de l’artiste<input value={settingsForm.artist_name} onChange={e=>setSettingsForm({...settingsForm,artist_name:e.target.value})}/></label><label className="full-field">Titre principal — Français<input value={settingsForm.hero_fr} onChange={e=>setSettingsForm({...settingsForm,hero_fr:e.target.value})}/></label><label className="full-field">Titre principal — English<input value={settingsForm.hero_en} onChange={e=>setSettingsForm({...settingsForm,hero_en:e.target.value})}/></label><label className="full-field">العنوان الرئيسي<input dir="rtl" value={settingsForm.hero_ar} onChange={e=>setSettingsForm({...settingsForm,hero_ar:e.target.value})}/></label><label className="full-field">Biographie — Français<textarea value={settingsForm.bio_fr} onChange={e=>setSettingsForm({...settingsForm,bio_fr:e.target.value})}/></label><label className="full-field">Biography — English<textarea value={settingsForm.bio_en} onChange={e=>setSettingsForm({...settingsForm,bio_en:e.target.value})}/></label><label className="full-field">السيرة الذاتية — العربية<textarea dir="rtl" value={settingsForm.bio_ar} onChange={e=>setSettingsForm({...settingsForm,bio_ar:e.target.value})}/></label><label>SEO — Titre<input value={settingsForm.seo_title} onChange={e=>setSettingsForm({...settingsForm,seo_title:e.target.value})}/></label><label>SEO — Description<input value={settingsForm.seo_description} onChange={e=>setSettingsForm({...settingsForm,seo_description:e.target.value})}/></label></div><button className="primary-action" onClick={saveSettings}><Check size={16}/> Enregistrer les informations</button></div>}
   {tab==='categories'&&<><div className="admin-panel"><h2>Catégories de création</h2><p className="helper-text">Ajoutez les disciplines que vous souhaitez proposer sur votre portfolio.</p><div className="inline-create"><input value={categoryName} onChange={e=>setCategoryName(e.target.value)} placeholder="Nouvelle catégorie…"/><button className="primary-action" onClick={addCategory}><Plus size={16}/> Ajouter</button></div>{categories.map(c=><div className="contact-admin-row" key={c.id}><div className="contact-admin-icon">◇</div><div><b>{tr(c.name,'fr')}</b><small>{c.slug}</small></div><button className="icon-danger" onClick={()=>deleteCategory(c)}><Trash2 size={16}/></button></div>)}</div></>}
   {tab==='appearance'&&<div className="admin-panel"><p className="eyebrow">IDENTITÉ VISUELLE</p><h2>Apparence de l’administration</h2><p className="helper-text">Choisissez le thème de confort de l’application. Le site public conserve la direction artistique sombre et éditoriale.</p><div className="theme-choices"><button className={theme==='dark'?'chosen':''} onClick={()=>setTheme('dark')}>◐ Sombre</button><button className={theme==='light'?'chosen':''} onClick={()=>setTheme('light')}>☼ Clair</button></div><p className="helper-text">La couleur d’accent est un bronze doux, moins saturé, avec des surfaces charbon et ivoire pour améliorer le contraste.</p></div>}
  </main>
  {mediaEdit&&<div className="editor-modal-backdrop" onClick={()=>setMediaEdit(null)}><section className="editor-modal" onClick={e=>e.stopPropagation()}><button className="close-button" onClick={()=>setMediaEdit(null)}><X/></button><p className="eyebrow">MÉTADONNÉES DU MÉDIA</p><h2>Modifier le média</h2><label>Titre<input value={mediaEdit.title||''} onChange={e=>setMediaEdit({...mediaEdit,title:e.target.value})}/></label><label>Description<textarea value={mediaEdit.description||''} onChange={e=>setMediaEdit({...mediaEdit,description:e.target.value})}/></label><label>Tags propres à cette image/vidéo<input value={mediaEdit.tags||''} onChange={e=>setMediaEdit({...mediaEdit,tags:e.target.value})}/></label><label>Texte alternatif<input value={mediaEdit.alt_text||''} onChange={e=>setMediaEdit({...mediaEdit,alt_text:e.target.value})}/></label><label>Associer au projet<select value={mediaEdit.project_id||''} onChange={e=>setMediaEdit({...mediaEdit,project_id:e.target.value||null})}><option value="">Médiathèque générale</option>{projects.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label><button className="primary-action" onClick={updateMedia}><Check size={16}/> Enregistrer</button></section></div>}
 </div>
}
export default App
