/* ===== Lingo Planet Movies · app engine ===== */
(function(){
const CFG=window.LPM_CONFIG||{},OWNER=(CFG.ownerEmail||'').toLowerCase();
const ONLINE=!!(CFG.firebase&&CFG.firebase.apiKey);
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const H=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const app=$('#app');
const FILMS=window.FILMS||[],FD=id=>FILMS.find(f=>f.id===id),DATA=id=>(window.FILM_DATA||{})[id];
const LVC={easy:["Easy","#3ecf8e"],med:["Medium","#ffc85c"],adv:["Advanced","#ff6b81"]};
const DAY=864e5;
let USER=null,PROFILE=null,STAFF=[],SET={phones:[],clips:{},freeFilms:[]},fauth=null,fdb=null;
let film=null,cur=0,tab='words',score=0;

/* ---------- local storage helpers ---------- */
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const arOn=()=>LS.get('lpm-ar',false);
const DEMO=()=>LS.get('lpm-demo',{students:{},pub:{phones:[],clips:{}},staff:[],me:null});
const demoSave=d=>LS.set('lpm-demo',d);

/* ---------- data layer ---------- */
const API={
 async init(cb){
  if(ONLINE){
   firebase.initializeApp(CFG.firebase);fauth=firebase.auth();fdb=firebase.firestore();
   try{await fauth.getRedirectResult();}catch(e){console.warn(e);}
   await API.loadPublic();
   fauth.onAuthStateChanged(async u=>{USER=u;PROFILE=null;STAFF=[];
     if(u){try{const d=await fdb.collection('students').doc(u.uid).get();PROFILE=d.exists?Object.assign({uid:u.uid},d.data()):null;}catch(e){console.warn(e);}
       try{const s=await fdb.collection('config').doc('staff').get();STAFF=s.exists?(s.data().admins||[]):[];}catch(e){}}
     cb();});
  }else{const d=DEMO();SET=Object.assign({phones:[],clips:{},freeFilms:[]},d.pub);STAFF=d.staff||[];
   if(d.me){USER={uid:d.me,email:d.me};PROFILE=d.students[d.me]?Object.assign({uid:d.me},d.students[d.me]):null;}cb();}
 },
 async loadPublic(){if(!ONLINE)return;try{const d=await fdb.collection('config').doc('public').get();if(d.exists)SET=Object.assign({phones:[],clips:{},freeFilms:[]},d.data());}catch(e){console.warn(e);}},
 async google(){
  if(!ONLINE)return demoLogin();
  const p=new firebase.auth.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});
  try{await fauth.signInWithPopup(p);}catch(e){if(/popup|operation-not-supported|web-storage/i.test(e.code||''))await fauth.signInWithRedirect(p);else toast('⚠️ '+(e.message||e));}
 },
 async register(name,phone){
  const doc={name,phone,email:USER.email,status:isOwner()?'approved':'pending',created:Date.now(),prog:{}};
  if(PROFILE){const up={name,phone};if(ONLINE)await fdb.collection('students').doc(USER.uid).set(up,{merge:true});else{const d=DEMO();Object.assign(d.students[USER.uid],up);demoSave(d);}Object.assign(PROFILE,up);return;}
  if(ONLINE)await fdb.collection('students').doc(USER.uid).set(doc);else{const d=DEMO();d.students[USER.uid]=doc;demoSave(d);}
  PROFILE=Object.assign({uid:USER.uid},doc);
 },
 async refresh(){if(!USER)return;if(ONLINE){const d=await fdb.collection('students').doc(USER.uid).get();PROFILE=d.exists?Object.assign({uid:USER.uid},d.data()):null;}else{const d=DEMO();PROFILE=d.students[USER.uid]?Object.assign({uid:USER.uid},d.students[USER.uid]):null;}},
 saveProg(){if(!PROFILE)return;if(ONLINE)fdb.collection('students').doc(USER.uid).set({prog:PROFILE.prog||{},trk:PROFILE.trk||{}},{merge:true}).catch(e=>console.warn(e));else{const d=DEMO();if(d.students[USER.uid]){d.students[USER.uid].prog=PROFILE.prog;d.students[USER.uid].trk=PROFILE.trk;demoSave(d);}}},
 async logout(){if(ONLINE)await fauth.signOut();else{const d=DEMO();d.me=null;demoSave(d);USER=null;PROFILE=null;}},
 async students(){if(ONLINE){const s=await fdb.collection('students').get();return s.docs.map(x=>Object.assign({uid:x.id},x.data()));}const d=DEMO();return Object.keys(d.students).map(k=>Object.assign({uid:k},d.students[k]));},
 async updateStudent(uid,up){if(ONLINE)await fdb.collection('students').doc(uid).set(up,{merge:true});else{const d=DEMO();Object.assign(d.students[uid],up);demoSave(d);}if(PROFILE&&PROFILE.uid===uid)Object.assign(PROFILE,up);},
 async savePublic(){if(ONLINE)await fdb.collection('config').doc('public').set({phones:SET.phones,clips:SET.clips,freeFilms:SET.freeFilms});else{const d=DEMO();d.pub={phones:SET.phones,clips:SET.clips,freeFilms:SET.freeFilms};demoSave(d);}},
 async saveStaff(){if(ONLINE)await fdb.collection('config').doc('staff').set({admins:STAFF});else{const d=DEMO();d.staff=STAFF;demoSave(d);}}
};
function demoLogin(){
 modal(`<h2>Demo sign in</h2><p class="ar mut">وضع التجربة: الداتا بتتحفظ في المتصفح ده بس. بعد ربط Firebase الدخول هيبقى بجوجل.</p>
  <form id="dlf"><label class="fld"><span>Gmail</span><input id="dle" type="email" dir="ltr" required placeholder="name@gmail.com"></label><button class="btn red wide">Sign in</button></form>`);
 $('#dlf').onsubmit=e=>{e.preventDefault();const em=$('#dle').value.trim().toLowerCase();const d=DEMO();d.me=em;demoSave(d);USER={uid:em,email:em};PROFILE=d.students[em]?Object.assign({uid:em},d.students[em]):null;closeModal();render();};
}

/* ---------- access ---------- */
const email=()=>((USER&&USER.email)||'').toLowerCase();
const isOwner=()=>!!USER&&email()===OWNER;
const isAdmin=()=>isOwner()||(!!USER&&STAFF.map(x=>x.toLowerCase()).includes(email()));
const PACKS=window.PACKS||[],PK=id=>PACKS.find(k=>k.id===id),packOf=f=>f&&PACKS.find(k=>k.films.includes(f.id));
const subOf=(p,pk)=>{const s=((p||{}).subs||{})[pk]||(p||{}).sub||{};const active=!!(p&&p.status==='approved'&&s.on&&(!s.until||s.until>Date.now()));return{active,until:s.until||null,expired:!!(s.on&&s.until&&s.until<=Date.now())};};
const isFree=f=>!!f&&(SET.freeFilms||[]).includes(f.id);
const anyActive=p=>PACKS.some(k=>subOf(p,k.id).active);
const canLearn=f=>{f=f||film;const k=packOf(f);return isAdmin()||(isFree(f)&&!!USER&&(!PROFILE||PROFILE.status!=='blocked'))||(!!k&&subOf(PROFILE,k.id).active);};
const fmtD=t=>t?new Date(t).toLocaleDateString('en-GB'):'—';
const fmtT=s=>{s=Math.max(0,Math.round(s||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};

/* ---------- ui helpers ---------- */
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2400);}
function modal(html,wide){$('#mbody').innerHTML=html;$('#modal').classList.toggle('wide',!!wide);$('#modal').classList.add('on');}
function closeModal(){$('#modal').classList.remove('on');$('#mbody').innerHTML='';}
const FEM=['Microsoft Aria Online (Natural)','Microsoft Jenny Online (Natural)','Microsoft Ava Online (Natural)','Microsoft Emma Online (Natural)','Google US English','Samantha','Ava','Allison','Susan','Microsoft Aria','Microsoft Jenny','Microsoft Zira','Karen','Moira','Tessa','Google UK English Female'];
function femVoice(){const V=speechSynthesis.getVoices();for(const n of FEM){const v=V.find(v=>v.name===n||v.name.startsWith(n));if(v)return v}return V.find(v=>/^en/.test(v.lang)&&/female|woman|aria|jenny|ava|emma|samantha|zira|susan|allison/i.test(v.name))||V.find(v=>/en-US/.test(v.lang))||null}
try{speechSynthesis.getVoices();speechSynthesis.onvoiceschanged=()=>speechSynthesis.getVoices();}catch(e){}
const slug=t=>t.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80);
let AUD=null,AUDIDX=null;fetch('audio/index.json').then(r=>r.ok?r.json():null).then(j=>AUDIDX=j).catch(()=>{});
function sayTTS(t,o){try{const S=speechSynthesis;S.cancel();const go=()=>{const u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=(o&&o.rate)||.95;u.pitch=(o&&o.pitch)||1.05;const v=femVoice();if(v){u.voice=v;u.lang=v.lang}S.resume();S.speak(u);};if(!S.getVoices().length){S.onvoiceschanged=()=>{S.onvoiceschanged=null;go()};setTimeout(go,400);}else setTimeout(go,80);}catch(e){}}
function say(t,o){const k=slug(t);if(AUDIDX&&!AUDIDX[k]){sayTTS(t,o);return;}try{if(AUD)AUD.pause();AUD=new Audio('audio/'+((AUDIDX&&AUDIDX[k])||k+'.mp3'));let done=0;const fb=()=>{if(!done){done=1;sayTTS(t,o)}};AUD.onerror=fb;AUD.play().then(()=>{done=1}).catch(fb);}catch(e){sayTTS(t,o)}}
const ytUrl=(id,s)=>`https://www.youtube.com/watch?v=${id}${s?'&t='+Math.floor(s)+'s':''}`;
const ytEmbed=(id,s,e)=>`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&cc_load_policy=1&cc_lang_pref=en&rel=0&modestbranding=1&playsinline=1${s!=null?'&start='+Math.floor(s):''}${e!=null?'&end='+Math.ceil(e):''}`;
function play(id,s,e,title){$('#pbox').innerHTML=`<iframe src="${ytEmbed(id,s,e)}" title="${H(title||'Scene')}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;$('#player').classList.add('on');}
function closePlayer(){$('#player').classList.remove('on');$('#pbox').innerHTML='';}
function waLink(p,msg){return 'https://wa.me/'+String(p).replace(/\D/g,'').replace(/^00/,'')+'?text='+encodeURIComponent(msg);}
function contactBtns(msg){if(!SET.phones.length)return `<p class="ar mut">تواصل مع Lingo Planet لتفعيل اشتراكك.</p>`;
 return `<div class="wa-list">${SET.phones.map(p=>`<a class="wa" target="_blank" rel="noopener" href="${waLink(p.phone,msg)}"><b>💬 ${H(p.name||'Admin')}</b><small dir="ltr">+${H(String(p.phone).replace(/\D/g,''))}</small></a>`).join('')}</div>`;}

/* ---------- poster art (original, no characters or logos) ---------- */
function art(kind,c,id){const g='g'+id.replace(/\W/g,'');const bg=`<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs><rect width="400" height="600" fill="url(#${g})"/>`;
 const R=(n,f)=>[...Array(n)].map((_,i)=>f(i)).join('');
 const A={
 city:`<circle cx="300" cy="120" r="48" fill="#ffe7a8"/><circle cx="300" cy="120" r="90" fill="#ffd98a" opacity=".1"/><g fill="#241a45"><rect x="20" y="300" width="70" height="300"/><rect x="250" y="260" width="60" height="340"/><rect x="320" y="320" width="80" height="280"/></g><g fill="#130f2a"><rect x="80" y="360" width="90" height="240"/><path d="M170 600V340l45-45 45 45v260Z"/><rect x="260" y="380" width="120" height="220"/></g><g fill="#ffd27a" opacity=".7">${R(18,i=>`<rect x="${92+(i%3)*24}" y="${380+Math.floor(i/3)*34}" width="10" height="14"/>`)}${R(12,i=>`<rect x="${275+(i%4)*24}" y="${400+Math.floor(i/4)*34}" width="10" height="14"/>`)}</g>`,
 london:`<circle cx="90" cy="110" r="40" fill="#fff" opacity=".18"/><g fill="#0b2546"><rect x="250" y="190" width="56" height="410"/><path d="M250 190l28-60 28 60Z"/><rect x="0" y="420" width="400" height="180"/><path d="M40 420q60-70 120 0Z"/></g><circle cx="278" cy="250" r="18" fill="#ffe7a8"/><rect x="60" y="470" width="150" height="70" rx="10" fill="#c8262e"/><g fill="#ffe7a8" opacity=".85">${R(4,i=>`<rect x="${72+i*34}" y="482" width="26" height="20"/>`)}</g><circle cx="90" cy="545" r="12" fill="#111"/><circle cx="180" cy="545" r="12" fill="#111"/>`,
 feelings:[['#ffd23f',120,170],['#3d7bff',270,220],['#ff4040',140,330],['#a34cff',280,380],['#3ecf6e',200,480]].map(([f,x,y])=>`<circle cx="${x}" cy="${y}" r="62" fill="${f}" opacity=".9"/><circle cx="${x-18}" cy="${y-20}" r="16" fill="#fff" opacity=".35"/>`).join(''),
 mountains:`<circle cx="290" cy="140" r="56" fill="#ffd27a"/><path d="M0 600V360l90-120 80 110 70-150 160 220v180Z" fill="#0a2a1e"/><path d="M0 600V440l120-90 110 80 90-60 80 70v160Z" fill="#06201a"/><path d="M160 250h80l-14-20h-52Z M170 250h60v30h-60Z" fill="#8b1d1d"/><g stroke="#3e8a3a" stroke-width="8">${[30,52,74,336,358].map(x=>`<line x1="${x}" y1="600" x2="${x}" y2="380"/>`).join('')}</g>`,
 balloons:`<g opacity=".25" fill="#fff"><ellipse cx="80" cy="460" rx="90" ry="26"/><ellipse cx="320" cy="520" rx="110" ry="30"/></g>${[['#ff4d6d',150,140],['#ffd23f',210,110],['#3d7bff',260,160],['#3ecf6e',190,190],['#a34cff',120,200],['#ff9f1c',240,220],['#ff4d6d',170,250]].map(([f,x,y])=>`<ellipse cx="${x}" cy="${y}" rx="30" ry="36" fill="${f}"/><line x1="${x}" y1="${y+36}" x2="200" y2="380" stroke="#fff" stroke-width="1.5" opacity=".7"/>`).join('')}`,
 snow:`<g fill="#fff">${R(40,i=>`<circle cx="${(i*97)%400}" cy="${(i*53)%560}" r="${1+i%3}" opacity=".8"/>`)}</g><path d="M60 600V360l140-110 140 110v240Z" fill="#2a1a20"/><path d="M40 370l160-130 160 130" stroke="#fff" stroke-width="14" fill="none"/><g fill="#ffd27a">${[[100,400],[250,400],[100,490],[250,490]].map(([x,y])=>`<rect x="${x}" y="${y}" width="50" height="50"/>`).join('')}</g><rect x="0" y="570" width="400" height="30" fill="#e9f1ff"/>`,
 paris:`<circle cx="100" cy="130" r="44" fill="#ffd9a8"/><path d="M200 120l-50 480h30l20-160 20 160h30Z" fill="#1a0d28"/><path d="M170 330h60M160 420h80" stroke="#1a0d28" stroke-width="10"/><g fill="#1a0d28"><rect x="0" y="480" width="140" height="120"/><rect x="270" y="460" width="130" height="140"/></g><g fill="#ffc27a" opacity=".8">${R(8,i=>`<rect x="${12+(i%4)*32}" y="${500+Math.floor(i/4)*40}" width="14" height="18"/>`)}</g>`,
 ocean:`<g fill="#fff" opacity=".2">${R(10,i=>`<circle cx="${40+i*36}" cy="${80+(i%4)*70}" r="${4+i%5}"/>`)}</g><path d="M0 470q50-40 100 0t100 0 100 0 100 0v130H0Z" fill="#04283f"/><g fill="#ff7a1a"><path d="M150 300q50-40 100 0-50 40-100 0Z"/><path d="M150 300l-30-24v48Z"/></g><circle cx="230" cy="296" r="5" fill="#111"/><g fill="#0aa"><path d="M60 600q10-90 30-140 10 60 0 140Z"/><path d="M330 600q-10-110 20-160 0 90-10 160Z"/></g>`,
 marigold:`${R(26,i=>`<circle cx="${(i*71)%400}" cy="${(i*113)%600}" r="${5+i%4}" fill="#ffb020" opacity=".75"/>`)}<path d="M0 600V430h400v170Z" fill="#240a28"/><path d="M60 430V330l40-40 40 40v100M260 430V300l50-50 50 50v130" fill="#3b1240"/><g fill="#ffcf6a">${[[80,360],[110,360],[280,320],[320,320],[280,370],[320,370]].map(([x,y])=>`<rect x="${x}" y="${y}" width="14" height="18"/>`).join('')}</g>`};
 Object.assign(A,{
 space:`${R(50,i=>`<circle cx="${(i*83)%400}" cy="${(i*131)%600}" r="${1+i%2}" fill="#fff" opacity="${.3+(i%5)/10}"/>`)}<circle cx="270" cy="190" r="110" fill="#ff7a59"/><ellipse cx="270" cy="190" rx="190" ry="34" fill="none" stroke="#ffd2a1" stroke-width="10" opacity=".8"/><path d="M110 470l40-120 40 120-40-20Z" fill="#e9edf5"/><circle cx="150" cy="400" r="12" fill="#4c7dff"/><path d="M130 470q20 70 20 90 0-20 20-90" fill="#ffb020"/>`,
 hero:`<g fill="#0b0f22">${R(7,i=>`<rect x="${i*60}" y="${330-(i%3)*60}" width="52" height="${300+(i%3)*60}"/>`)}</g><g fill="#ffd27a" opacity=".6">${R(30,i=>`<rect x="${8+(i%7)*60}" y="${360+Math.floor(i/7)*40}" width="8" height="12"/>`)}</g><path d="M200 90l-60 150h50l-30 120 100-170h-55l45-100Z" fill="#ffe14d"/><path d="M200 240q-60 20-90 90 40-30 90-30 50 0 90 30-30-70-90-90Z" fill="#c8262e" opacity=".85"/>`,
 dino:`<circle cx="320" cy="120" r="60" fill="#ffd27a"/><path d="M0 600V470q100-40 200 0t200 0v130Z" fill="#14321e"/><path d="M60 470q0-80 60-110 30-90 80-110 30 0 30 20-30 10-40 40 20 50 0 90 60 0 100 70Z" fill="#0a1f12"/><g fill="#1e5a2e">${[30,330,360].map(x=>`<path d="M${x} 600q-10-120 30-200-10 120 0 200Z"/>`).join('')}</g>`,
 race:`<path d="M0 600L170 300h60l170 300Z" fill="#1a1a22"/><path d="M200 320v40M200 400v50M200 490v60" stroke="#ffe14d" stroke-width="8"/><g fill="#e23b4e"><path d="M140 470h120l20 40H120Z"/><rect x="150" y="440" width="100" height="34" rx="12"/></g><circle cx="150" cy="512" r="16" fill="#111"/><circle cx="250" cy="512" r="16" fill="#111"/><g stroke="#fff" stroke-width="3" opacity=".5"><line x1="40" y1="420" x2="110" y2="420"/><line x1="20" y1="460" x2="100" y2="460"/></g>`,
 castle:`${R(30,i=>`<circle cx="${(i*97)%400}" cy="${(i*61)%300}" r="1.5" fill="#fff" opacity=".7"/>`)}<circle cx="90" cy="110" r="40" fill="#f5f1d8"/><g fill="#1a1238"><rect x="120" y="330" width="160" height="270"/><rect x="100" y="260" width="50" height="340"/><rect x="250" y="260" width="50" height="340"/><path d="M95 260l30-70 30 70ZM245 260l30-70 30 70ZM170 330l30-90 30 90Z"/></g><g fill="#ffd27a">${[[118,300],[268,300],[190,380]].map(([x,y])=>`<rect x="${x}" y="${y}" width="14" height="22" rx="7"/>`).join('')}</g>`,
 pirate:`<circle cx="300" cy="130" r="50" fill="#ffd9a8"/><path d="M0 600V480q50-25 100 0t100 0 100 0 100 0v120Z" fill="#06283d"/><path d="M90 470h220l-30 50H120Z" fill="#3b2314"/><path d="M200 470V200" stroke="#3b2314" stroke-width="8"/><path d="M200 210q70 50 0 120Z M200 340q60 40 0 110Z" fill="#f1e6cf"/><path d="M200 210q-80 60 0 130Z" fill="#e9dcc0"/><rect x="200" y="180" width="40" height="24" fill="#111"/>`,
 robot:`<g fill="#2a3550"><rect x="130" y="170" width="140" height="110" rx="20"/><rect x="110" y="300" width="180" height="170" rx="24"/></g><circle cx="170" cy="225" r="16" fill="#4cf0ff"/><circle cx="230" cy="225" r="16" fill="#4cf0ff"/><path d="M200 170v-40" stroke="#2a3550" stroke-width="8"/><circle cx="200" cy="124" r="10" fill="#e23b4e"/><rect x="160" y="340" width="80" height="50" rx="10" fill="#4cf0ff" opacity=".5"/>`,
romance:`<circle cx="200" cy="260" r="120" fill="#ff8a6b"/><circle cx="200" cy="260" r="170" fill="#ffb08a" opacity=".2"/><path d="M0 600V470q200-40 400 0v130Z" fill="#2a0f22"/><g fill="#1a0814"><circle cx="175" cy="360" r="16"/><path d="M160 470v-80q0-16 15-16t15 16v80Z"/><circle cx="225" cy="356" r="15"/><path d="M211 470v-78q0-14 14-14t14 14v78Z"/></g><path d="M200 300c-14-20-44-8-30 14l30 26 30-26c14-22-16-34-30-14Z" fill="#ff3d6e"/>`,
 mystery:`<g fill="#fff" opacity=".07">${R(6,i=>`<ellipse cx="${i*80}" cy="${420+(i%2)*40}" rx="140" ry="30"/>`)}</g><path d="M300 600V200" stroke="#0a0a12" stroke-width="10"/><path d="M270 200h60l-10 30h-40Z" fill="#0a0a12"/><circle cx="300" cy="236" r="14" fill="#ffe7a8"/><path d="M300 236L180 600h240Z" fill="#ffe7a8" opacity=".12"/><g fill="#0a0a12"><circle cx="120" cy="380" r="16"/><path d="M95 600V420q0-24 25-24t25 24v180Z"/><path d="M92 372h56l-8-14h-40Z"/></g><circle cx="200" cy="140" r="40" fill="none" stroke="#c9b26b" stroke-width="9"/><path d="M228 168l40 40" stroke="#c9b26b" stroke-width="12" stroke-linecap="round"/>`,
 drama:`<path d="M0 0h400v600H0Z" fill="#000" opacity=".2"/><path d="M200 0L60 600h280Z" fill="#fff4d6" opacity=".14"/><ellipse cx="200" cy="560" rx="150" ry="24" fill="#fff4d6" opacity=".18"/><g fill="#08080c"><circle cx="200" cy="380" r="22"/><path d="M168 560v-130q0-28 32-28t32 28v130Z"/></g><path d="M0 0q80 160 30 600H0Z M400 0q-80 160-30 600h30Z" fill="#7a0f1e"/>`,
 jungle:`<circle cx="200" cy="150" r="70" fill="#ffcf6a"/><g fill="#0d3b1f">${R(9,i=>`<path d="M${i*50-20} 600q${20+i%3*10}-${200+(i%4)*40} ${60} -${260+(i%3)*30}q-10 ${150} ${20} ${260}Z"/>`)}</g><g fill="#17602f">${R(8,i=>`<ellipse cx="${i*55}" cy="${330+(i%3)*30}" rx="50" ry="18" transform="rotate(${-30+i*8} ${i*55} ${330+(i%3)*30})"/>`)}</g>`
 });
 return `<svg viewBox="0 0 400 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${bg}${A[kind]||''}</svg>`;}
/* decorative posters for the background wall: invented films, original art */
const DECOR=[{t:'Starfall',img:'img/decor/d_scifi.jpg'},{t:'Lost Valley',img:'img/decor/d_adv1.jpg'},{t:'Summer in Paris',img:'img/decor/d_rom1.jpg'},{t:'Fog Street',img:'img/decor/d_mys1.jpg'},{t:'Wild Heart',img:'img/decor/d_adv2.jpg'},{t:'The Last Letter',img:'img/decor/d_drama.jpg'},{t:'Two Hearts',img:'img/decor/d_rom2.jpg'},{t:'The Silent Key',img:'img/decor/d_mys2.jpg'}];
const media=(f,k,eager)=>f.img?`<img src="${f.img}" alt="" ${eager?'':'loading="lazy"'} decoding="async">`:art(f.art,f.c,k);
const ready=f=>!!DATA(f.id);
function poster(f,k){const r=ready(f);return `<a class="poster ${r?'':'soon'}" href="#film/${f.id}" data-film="${f.id}">${media(f,f.id+(k||''))}<span class="pk ${r?'':'gray'}">${r?'Now showing':'Coming soon'}</span>${r&&isFree(f)?'<span class="free">FREE</span>':''}<i class="tline">${H(f.tag||'Learn English through movies')}</i><div class="pt"><h3>${H(f.t)}</h3><span>${H(f.lv)} · ${f.y}</span><em class="bill">LINGO PLANET MOVIES PRESENTS · AN ENGLISH ADVENTURE · WORDS · SLANG · GRAMMAR · SPEAKING</em></div></a>`;}
function heroBg(f,k){return `<div class="hbg" style="background:radial-gradient(60% 80% at 78% 30%,${f.c[1]}88,transparent 70%),linear-gradient(180deg,${f.c[0]},#0c0c11)"></div><div class="hposter">${media(f,k,1)}<b>${H(f.t)}</b></div>`;}

/* ---------- cinema background: a slow wall of film posters ---------- */
function posterWall(){
 const ALL=FILMS.concat(DECOR);const cols=[0,1,2,3,4,5,6].map(c=>{const k=(c*3)%ALL.length;const list=ALL.slice(k).concat(ALL.slice(0,k));
  const col=list.concat(list).map((f,i)=>`<div class="wp">${media(f,'w'+c+'_'+i)}<b>${H(f.t)}</b></div>`).join('');
  return `<div class="wcol ${c%2?'up':'down'}" style="--d:${60+c*9}s">${col}</div>`;}).join('');
 return `<div class="wall" aria-hidden="true"><div class="wtrack">${cols}</div></div><div class="wshade" aria-hidden="true"></div>`;
}
function marquee(t){return `<div class="marq"><span class="bulbs"></span><b>${H(t)}</b><span class="bulbs"></span></div>`;}
const seats=`<svg class="seats" viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true">${[...Array(2)].map((_,r)=>[...Array(24)].map((_,i)=>`<path d="M${i*50+(r?25:0)+4} ${120-r*44}v-34q0-12 12-12h18q12 0 12 12v34z" fill="${r?'#120c16':'#1a1020'}"/>`).join('')).join('')}</svg>`;
/* ---------- shell ---------- */
function topBar(){
 const ini=(PROFILE&&PROFILE.name||email()||'?').trim().charAt(0).toUpperCase();
 return `<header class="top"><a class="brand" href="#"><i>▶</i><span>Lingo Planet <em>Movies</em></span></a><span class="sp"></span>
  <button class="tog" id="arTog" aria-pressed="${arOn()}">${arOn()?'عربي ✓':'عربي'}</button>
  ${isAdmin()?`<a class="pill gold" href="#admin" aria-label="Dashboard">⚙<span class="hm">&nbsp;Dashboard</span></a>`:''}
  ${USER?`<button class="avatar" id="meBtn" aria-label="My account">${H(ini)}</button>`:`<button class="pill white" id="signIn">Sign in</button>`}</header>
  ${ONLINE?'':`<div class="demo ar">وضع تجربة: لسه مفيش Firebase متوصل، والداتا بتتحفظ في المتصفح ده بس.</div>`}`;
}
function shell(inner){app.innerHTML=`<div class="mv ${arOn()?'':'noar'}">${topBar()}${inner}<footer class="foot">Lingo Planet Movies · Learn English through movies · Diaa Magdy</footer></div>`;window.scrollTo(0,0);}

/* ---------- pages ---------- */
const TABS=[['words','Words','الكلمات'],['expr','Expressions','التعبيرات'],['slang','Slang','السلانج'],['idioms','Idioms','الإيديمز'],['gram','Grammar','الجرامر'],['speak','Speaking','الكلام'],['quiz','Quiz','الكويز']];
const progOf=(fid,n)=>(PROFILE&&PROFILE.prog||{})[fid+'/'+n];
const lvOpen=k=>isAdmin()||subOf(PROFILE,k.id).active;
let SP=null,spTimer=null,sceneTab='words';
function welcome(){
 if(sessionStorage.getItem('lpm-hi'))return;
 const w=document.createElement('div');w.className='hello';
 w.innerHTML=`<div class="cur l"></div><div class="cur r"></div><div class="hin"><div class="marq"><span class="bulbs"></span><b>NOW SHOWING</b><span class="bulbs"></span></div><div class="hlogo"><i>▶</i>Lingo Planet <em>Movies</em></div><p class="hl">Your favorite movies.<br><b>Your new English.</b></p><p class="ar">اتفرج… افهم… واتكلم زي أبطال الأفلام</p><button class="btn red" id="enter">🎬 Let's watch!</button></div>`;
 document.body.appendChild(w);
 w.querySelector('#enter').onclick=()=>{try{sessionStorage.setItem('lpm-hi','1')}catch(e){}
  try{const A=new (window.AudioContext||window.webkitAudioContext)();[523,659,784,1047].forEach((f,i)=>{const o=A.createOscillator(),g=A.createGain();o.frequency.value=f;o.type='triangle';g.gain.setValueAtTime(0,A.currentTime+i*.12);g.gain.linearRampToValueAtTime(.18,A.currentTime+i*.12+.02);g.gain.exponentialRampToValueAtTime(.001,A.currentTime+i*.12+.6);o.connect(g).connect(A.destination);o.start(A.currentTime+i*.12);o.stop(A.currentTime+i*.12+.7);});}catch(e){}
  setTimeout(()=>say("Hey, welcome to Lingo Planet Movies! Grab your popcorn… because today, your favorite movies are going to make you speak English like a star.",{rate:1,pitch:1.08}),500);
  w.classList.add('open');setTimeout(()=>{w.remove();if(USER)goalAsk();},1600);};
}
function home(){
 shell(`${todayCard()}<section class="lobby"><div class="beams"></div>${marquee('Now showing')}
   <h1>Learn English<br>through <em>movies</em></h1>
   <p class="ar lob-ar">اختار المستوى، وبعدين الفيلم، وبعدين المشهد… واتفرج واتعلم.</p>
   <div class="levels">${PACKS.map((k,i)=>{const n=k.films.length,open=lvOpen(k);return `<a class="lvcard ${n?'':'soon'}" href="${n?'#level/'+k.id:'#'}" data-lv="${k.id}" style="--lc:${k.c}">
     <div class="lvnum">${i+1}</div><div class="lvtx"><b>${H(k.name)}</b><span class="ar">${H(k.ar)}</span><small>${n?n+(n===1?' film':' films'):'Coming soon · قريبًا'}</small></div>
     <span class="lvst">${n?(open?'✅':'🔒'):'⏳'}</span>
     <div class="lvposters">${k.films.slice(0,3).map(FD).filter(Boolean).map(f=>`<div class="mini">${media(f,'m'+f.id)}</div>`).join('')}</div></a>`;}).join('')}</div>${seats}</section>
  ${(SET.freeFilms||[]).length?`<section class="sec"><h2>🎁 Free films · أفلام مجانية</h2><div class="tiles">${FILMS.filter(isFree).map(filmTile).join('')}</div></section>`:''}`);
 welcome();
 if(USER&&sessionStorage.getItem('lpm-hi'))setTimeout(()=>goalAsk(),400);
}
function filmTile(f){const D=DATA(f.id),n=D?D.scenes.length:0,done=D?D.scenes.filter((_,i)=>progOf(f.id,i+1)!=null).length:0;
 return `<a class="ftile ${D?'':'soon'}" href="#film/${f.id}" data-film="${f.id}">${media(f,'t'+f.id)}<div class="ftt"><b>${H(f.t)}</b><span>${n?n+(n===1?' scene':' scenes'):'Coming soon'}</span></div>${isFree(f)?'<span class="free">FREE</span>':''}${n?`<div class="fbar"><i style="width:${Math.round(done/n*100)}%"></i></div>`:''}</a>`;}
function levelPage(id){
 const k=PK(id);if(!k)return home();const i=PACKS.indexOf(k),open=lvOpen(k);
 shell(`<section class="sec phd" style="--lc:${k.c}"><a class="back" href="#">← Levels</a>
   <div class="phrow"><div class="lvnum big">${i+1}</div><div><h1>${H(k.name)}</h1><p class="ar">${H(k.ar)} · ${k.films.length} ${k.films.length===1?'فيلم':'أفلام'}</p></div><span class="lvst">${open?'✅ مشترك':'🔒 الشرح بالاشتراك'}</span></div></section>
  <section class="sec"><div class="tiles">${k.films.map(FD).filter(Boolean).map(filmTile).join('')}</div>
  ${open?'':`<div class="note ar">🎬 المشاهد متاحة للكل. الشرح (الكلمات والتعبيرات والجرامر والكويز) بيتفتح لما تشترك في ${H(k.ar)}.</div>`}</section>`);
}
function filmPage(){
 const D=DATA(film.id),k=packOf(film);
 shell(`<section class="fhero">${media(film,'fh',1)}<div class="fshade"></div><div class="fhtx"><a class="back" href="${k?'#level/'+k.id:'#'}">← ${k?H(k.name):'Levels'}</a><h1 class="ctitle">${H(film.t)}</h1><p>${H(film.blurb||'')}</p><p class="ar arx">${H(film.ar||'')}</p></div></section>
  <section class="sec"><h2>Scenes · المشاهد</h2><div class="stiles">${D.scenes.map((s,i)=>{const b=progOf(film.id,i+1);return `<a class="stile" href="#film/${film.id}/${i+1}"><div class="sth"><img src="https://i.ytimg.com/vi/${s.yt}/hqdefault.jpg" alt="" loading="lazy"><span class="sn">Scene ${i+1}</span>${b!=null?`<span class="sok">✓ ${b}%</span>`:''}<span class="spl">▶</span></div><div class="stt"><b>${H(s.t)}</b><span>${H(s.g)}</span></div></a>`;}).join('')}</div></section>${progPanel()}`);
}
function scenePage(){
 const D=DATA(film.id),s=D.scenes[cur];LS.set('lpm-last',{f:film.id,s:cur});{const t=TRK();t.last={f:film.id,s:cur};trkSave(t);}
 shell(`<section class="scn"><div class="scnhead"><a class="back" href="#film/${film.id}">← ${H(film.t)}</a><h2>Scene ${cur+1} · ${H(s.t)}</h2></div>
   <div class="vwrap"><div class="vbox"><div id="ytp"></div></div>${(s.seg||[]).length?`<div class="shbar"><button class="shbtn" id="shOn">🎤 Shadowing</button><button class="shx" id="shOff" aria-label="Exit">✕</button><span class="shctl"><button id="shRep" title="Repeat">🔁</button><button id="shNext" title="Next line">⏭</button><b id="shN"></b></span><div class="shcue" id="shCue"></div></div>`:''}</div>
   ${!s.watch&&canLearn(film)?`<a class="btn wsbtn" href="#ws/${film.id}/${cur+1}">📄 Worksheet PDF</a>`:''}<p class="ssum">${H(s.sum)}</p><p class="ar arx ssum">${H(s.ar)}</p>
   <div class="tabs stabs">${TABS.map(([k,n,a])=>`<button data-tab="${k}" aria-selected="${k===sceneTab}">${n}<small class="arx ar"> ${a}</small></button>`).join('')}</div>
   <div id="panel"></div>
   <div class="snav">${cur>0?`<a class="btn ghost" href="#film/${film.id}/${cur}">← Scene ${cur}</a>`:'<span></span>'}${cur<D.scenes.length-1?`<a class="btn red" href="#film/${film.id}/${cur+2}">Scene ${cur+2} →</a>`:''}</div></section>`);
 SP=null;const vids=[s.yt].concat(s.alt||[]);let vi=0;loadYT().then(()=>{if(!$('#ytp'))return;SP=new YT.Player('ytp',{host:'https://www.youtube.com',events:{onStateChange:e=>{clearTimeout(SP&&SP._sw);if(e.data===1){const key=film.id+'/'+(cur+1);SP._sw=setTimeout(()=>trkSet('seen',key,1),15000);}},onError:ev=>{if(++vi<vids.length&&SP&&SP.loadVideoById)return SP.loadVideoById({videoId:vids[vi],startSeconds:0});const b=$('.vbox');if(b&&!b.querySelector('.vfail'))b.insertAdjacentHTML('beforeend',`<div class="vfail"><p>⚠️ الفيديو مش راضي يشتغل هنا (كود ${ev&&ev.data})</p><a class="btn red" href="https://www.youtube.com/watch?v=${s.yt}${s.st?'&t='+s.st:''}" target="_blank" rel="noopener">▶ شغّله على يوتيوب</a></div>`);}},videoId:s.yt,playerVars:Object.assign({origin:location.origin,widget_referrer:location.href,enablejsapi:1,cc_load_policy:1,cc_lang_pref:'en',rel:0,playsinline:1,modestbranding:1},s.st?{start:s.st}:{},s.en?{end:s.en}:{})});});
 panel();
}
function clipOf(type,i){const sc=DATA(film.id).scenes[cur]||{};const c=SET.clips[`${film.id}/${cur+1}/${type}/${i}`]||(type==='expr'?SET.clips[`${film.id}/${cur+1}/${i}`]:null)||(sc.cl||{})[`${type}/${i}`];return c&&c[0]!=null&&c[1]!=null?c:null;}

let SH={on:false,i:0,t:null,wait:null};
function shSegs(){return (DATA(film.id).scenes[cur].seg)||[];}
function shUI(){document.body.classList.toggle('shmode',SH.on);const b=$('#shOn');if(!b)return;b.classList.toggle('on',SH.on);b.textContent=SH.on?'🎤 Shadowing: ON':'🎤 Shadowing';$('.shctl').style.display=SH.on?'inline-flex':'none';const n=shSegs().length;$('#shN').textContent=SH.on?`Line ${SH.i+1} / ${n}`:'';}
function shCaps(){try{SP.loadModule('captions');SP.setOption('captions','fontSize',3);SP.setOption('captions','displaySettings',{background:'#000000',backgroundOpacity:0.75,fontFamily:4,textOpacity:1,color:'#ffffff'});}catch(e){}}
function shPlay(i){const S=shSegs(),sc=DATA(film.id).scenes[cur];if(!SP||!SP.seekTo||!S.length)return;SH.i=Math.max(0,Math.min(i,S.length-1));clearTimeout(SH.wait);clearInterval(SH.t);
 const a=S[SH.i],b=SH.i+1<S.length?S[SH.i+1]:(sc.en||a+8);SP.seekTo(Math.max(0,a-0.2),true);SP.playVideo();shCaps();shCue('listen');setTimeout(shCaps,800);shUI();
 SH.t=setInterval(()=>{let t=0;try{t=SP.getCurrentTime()}catch(e){}if(t>=b-0.15){clearInterval(SH.t);SP.pauseVideo();const gap=Math.min(7,Math.max(2.5,(b-a)*1.3));shCue('turn',gap);SH.wait=setTimeout(()=>{if(SH.on&&SH.i+1<S.length)shPlay(SH.i+1);else if(SH.on){SH.on=false;shUI();toast('🎉 Great shadowing!');}},gap*1000);}},150);}
function shCue(k,g){const e=$('#shCue');if(!e)return;clearInterval(shCue.t);if(k==='listen'){e.className='shcue listen';e.innerHTML='🎧 Listen…';return;}let n=Math.ceil(g);e.className='shcue turn';const upd=()=>{e.innerHTML=`🎤 Your turn! <span>${n}</span>`};upd();shCue.t=setInterval(()=>{n--;if(n<=0)clearInterval(shCue.t);else upd()},1000);}
function shToggle(){SH.on=!SH.on;clearTimeout(SH.wait);clearInterval(SH.t);if(SH.on){shCaps();let t=0;try{t=SP.getCurrentTime()}catch(e){}const S=shSegs();let i=0;while(i+1<S.length&&S[i+1]<=t)i++;shPlay(i);toast('🎤 Listen… then repeat the line');}else{try{SP.pauseVideo()}catch(e){}}shUI();}
function hearIt(type,i){SH.on=false;clearTimeout(SH.wait);clearInterval(SH.t);shUI();const c=clipOf(type,i);if(!c||!SP||!SP.seekTo)return toast('Loading the video…');
 clearTimeout(spTimer);SP.seekTo(Math.max(0,c[0]-0.3),true);SP.playVideo();$('.vwrap').scrollIntoView({behavior:'smooth',block:'start'});
 spTimer=setTimeout(()=>{try{SP.pauseVideo()}catch(e){}},(c[1]-c[0]+0.8)*1000);}
function lockCard(f){f=f||film;
 const D=DATA(f.id),s=D.scenes[cur]||D.scenes[0];
 const inside=`<ul class="inside"><li>${s.words.length} key words with pronunciation and meaning</li><li>${(s.expr||[]).length+(s.slang||[]).length+(s.idioms||[]).length} expressions, slang and idioms, with the exact moment they are said</li><li>Grammar, speaking questions and a quiz</li></ul>`;
 if(!USER&&isFree(f)) return `<div class="lock"><div class="lk">🎁</div><h3>This film is FREE</h3><p class="ar">الفيلم ده مجاني! سجّل بالجيميل بس، ويتفتحلك الشرح كله على طول.</p>${inside}<button class="btn red" id="signIn3">Sign in with Google</button></div>`;
 if(!USER) return `<div class="lock"><div class="lk">🔒</div><h3>Sign in to start the lesson</h3><p class="ar">الفيديو متاح للكل. سجّل بالجيميل واشترك عشان يتفتحلك الشرح.</p>${inside}<button class="btn red" id="signIn3">Sign in with Google</button></div>`;
 if(!PROFILE) return `<div class="lock"><div class="lk">✍️</div><h3>Finish your sign-up</h3><button class="btn red" id="toProfile">Complete my info</button></div>`;
 const pk=packOf(f),st=subOf(PROFILE,pk&&pk.id);
 const msg=`السلام عليكم 👋\nعايز أشترك في ${pk?pk.ar:''} في Lingo Planet Movies.\nالاسم: ${PROFILE.name}\nالجيميل: ${PROFILE.email}\nالموبايل: ${PROFILE.phone||''}`;
 return `<div class="lock"><div class="lk">🎟️</div><h3>${PROFILE.status==='blocked'?'Your account is paused':st.expired?'Your subscription ended':(pk?`Subscribe to ${H(pk.name)}`:'Subscribe')}</h3>
  <p class="ar">${PROFILE.status==='blocked'?'حسابك متوقف. كلّم الأدمن.':st.expired?'اشتراكك خلص. جدّده من الأدمن على الواتساب.':`الفيلم ده في ${pk?H(pk.ar):''}. ابعت سكرين الدفع مع الجيميل بتاعك للأدمن على الواتساب، وهيتفتحلك الشرح في كل أفلام المستوى.`}</p>
  ${inside}<div class="mail" dir="ltr">${H(PROFILE.email)}</div>${contactBtns(msg)}<button class="btn ghost" id="refresh">🔄 دفعت؟ اضغط هنا بعد التفعيل</button></div>`;
}
const hearBtn=(type,i)=>clipOf(type,i)?`<button class="hear" data-hear="${type}:${i}">🎬 Hear it in the movie <small>${fmtT(clipOf(type,i)[0])}</small></button>`:'';
function panel(){
 const P=$('#panel');if(!P)return;const s=DATA(film.id).scenes[cur];
 if(s.watch){P.innerHTML=`<div class="lock"><div class="lk">🍿</div><h3>Story scene</h3><p class="ar">المشهد ده للفرجة بس عشان تفهم القصة. اتفرج واستمتع، والدرس بيكمل في المشهد اللي بعده.</p></div>`;const tb=document.querySelector('.stabs');if(tb)tb.style.display='none';return;}
 if(!canLearn(film)){P.innerHTML=lockCard();return;}
 const t=sceneTab;if(['words','expr','slang','idioms','gram'].includes(t))trkSet('study',film.id+'/'+(cur+1),1);
 if(t==='words')P.innerHTML=`<div class="cards">${s.words.map(([w,ipa,l,ar,def,ex],i)=>`<div class="wc" style="--c:${LVC[l][1]}"><button class="say" data-say="${H(w)}" aria-label="Listen to ${H(w)}">🔊</button><div class="ipa">${LVC[l][0]}</div><div class="w">${H(w)}</div><div class="ipa">${H(ipa)}</div><p class="def">${H(def)}</p><p class="ar arx">${H(ar)}</p><p class="ex">${H(ex)}</p>${hearBtn('words',i)}</div>`).join('')}</div>`;
 if(t==='expr'||t==='slang'||t==='idioms'){const L=s[t]||[];P.innerHTML=L.length?`<div class="cards">${L.map(([e,ar,def,use,line],i)=>`<div class="wc ec" style="--c:${t==='slang'?'#ff6b81':t==='idioms'?'#a34cff':'#ffc85c'}"><button class="say" data-say="${H(e)}" aria-label="Listen">🔊</button><div class="w">${H(e)}</div>${line?`<div class="line"><span>🎬 In the scene</span>“${H(line)}”</div>`:''}<p class="def">${H(def)}</p><p class="ar arx">${H(ar)}</p><p class="ex">${H(use)}</p>${hearBtn(t,i)}</div>`).join('')}</div>`:'<p class="mut">Nothing here for this scene.</p>';}
 if(t==='gram')P.innerHTML=`<div class="gg">${s.gram.map(g=>`<div class="gc"><small>${g.lv}</small><h3>${H(g.t)}</h3>${g.ar?`<div class="gsec"><b>🧠 الفكرة ببساطة</b><p class="ar">${H(g.ar)}</p></div>`:''}<div class="gsec"><b>📐 Form · التركيبة</b><div class="gform">${H(g.form||g.d)}</div>${g.form?`<p class="mut">${H(g.d)}</p>`:''}</div><div class="gsec"><b>🎬 From the scene · من المشهد</b>${g.rows.map(r=>`<div class="grow"><span>${H(r[0])}</span><q>${H(r[1])}</q></div>`).join('')}</div>${(g.ex||[]).length?`<div class="gsec"><b>✍️ More examples · أمثلة كمان</b>${g.ex.map(e=>`<div class="gex"><button class="say" data-say="${H(e[0])}" aria-label="Listen">🔊</button><div><div>${H(e[0])}</div><div class="ar">${H(e[1])}</div></div></div>`).join('')}</div>`:''}<div class="tip">💡 ${H(g.tip)}</div></div>`).join('')}</div>`;
 if(t==='speak'){const sp=s.speak;P.innerHTML=`<div class="gg">${[['Easy',sp.easy],['Medium',sp.med],['Advanced',sp.adv]].map(([n,a])=>`<div class="gc"><h3>${n}</h3><ul>${a.map(x=>`<li>${H(x)}</li>`).join('')}</ul></div>`).join('')}${sp.role?`<div class="gc role"><h3>Role-play: ${H(sp.role[0])}</h3><ul>${sp.role.slice(1).map(x=>`<li>${H(x)}</li>`).join('')}</ul></div>`:''}</div>`;}
 if(t==='quiz'){score=0;const best=progOf(film.id,cur+1);P.innerHTML=`<div class="qh"><span id="score">0 / ${s.quiz.length}</span>${best!=null?`<small>Best: ${best}%</small>`:''}<button class="btn blue" id="qReset">Start again</button></div>${s.quiz.map((x,i)=>`<div class="q${x[3]?' gq':''}" data-i="${i}">${x[3]?`<div class="gtag">🕵️ Guess it! · خمّن المعنى <small>اسمعها في المشهد الأول</small></div>${hearBtn('guess',x[3].g)}`:''}<p>${i+1}. ${H(x[0])}</p><div class="opts">${x[1].map((o,j)=>`<button data-j="${j}">${H(o)}</button>`).join('')}</div><div class="fb"></div></div>`).join('')}`;}
}
function answer(btn){
 const card=btn.closest('.q');if(card.dataset.done)return;card.dataset.done=1;
 const qs=DATA(film.id).scenes[cur].quiz,x=qs[+card.dataset.i],j=+btn.dataset.j,bs=card.querySelectorAll('.opts button');
 bs[x[2]].classList.add('ok');if(j===x[2]){score++;card.querySelector('.fb').textContent='Correct!';missFrom(x[0],-1);}else{btn.classList.add('no');missFrom(x[0],1);card.querySelector('.fb').textContent='Answer: '+x[1][x[2]];}
 if(x[3]){const gi=(DATA(film.id).scenes[cur].guess||[])[x[3].g];if(gi)card.querySelector('.fb').insertAdjacentHTML('beforeend',`<div class="gexp"><b>${H(gi[0])}</b> = ${H(gi[2])}<span class="ar arx"> · ${H(gi[1])}</span></div>`);}
 $('#score').textContent=score+' / '+qs.length;
 if($$('.q').every(c=>c.dataset.done)&&PROFILE){const pct=Math.round(score/qs.length*100),k=film.id+'/'+(cur+1);PROFILE.prog=PROFILE.prog||{};dayQuiz();if(PROFILE.prog[k]==null||pct>PROFILE.prog[k]){PROFILE.prog[k]=pct;API.saveProg();}toast(pct>=80?`🎉 ${pct}% — great job!`:`${pct}% — try again to improve`);}
}



/* ---------- progress tracking ---------- */
function TRK(){const l=LS.get('lpm-trk',{seen:{},study:{},miss:{}});const p=(PROFILE&&PROFILE.trk)||{};const m=k=>Object.assign({},l[k]||{},p[k]||{});const days=m('days');Object.keys(p.days||{}).forEach(d=>{const a=(l.days||{})[d],b=p.days[d];if(a&&b)days[d]=a.sec>=b.sec?a:b;});return {seen:m('seen'),study:m('study'),miss:Object.assign({},l.miss||{},p.miss||{}),days,goal:l.goal||p.goal||null,last:l.last||p.last||null};}
function trkSave(t){LS.set('lpm-trk',t);if(PROFILE){PROFILE.trk=t;clearTimeout(trkSet.t);trkSet.t=setTimeout(()=>API.saveProg(),1500);}}
function trkSet(k,key,v){const t=TRK();if((k==='seen'||k==='study')&&v&&!t[k][key])dayLog(t,k,key);if(v==null)delete t[k][key];else t[k][key]=v;LS.set('lpm-trk',t);if(PROFILE){PROFILE.trk=t;clearTimeout(trkSet.t);trkSet.t=setTimeout(()=>API.saveProg(),1500);}}
const lessonScenes=fid=>DATA(fid).scenes.map((s,i)=>[s,i+1]).filter(([s])=>!s.watch);
function filmStats(fid){const D=DATA(fid),t=TRK(),L=lessonScenes(fid),P=(PROFILE&&PROFILE.prog)||{};
 const seen=D.scenes.filter((s,i)=>t.seen[fid+'/'+(i+1)]).length,study=L.filter(([s,n])=>t.study[fid+'/'+n]).length,qd=L.filter(([s,n])=>P[fid+'/'+n]!=null);
 const avg=qd.length?Math.round(qd.reduce((x,[s,n])=>x+P[fid+'/'+n],0)/qd.length):null;return {N:D.scenes.length,L:L.length,seen,study,quiz:qd.length,avg,final:P[fid+'/final']};}
function progPanel(){const fid=film.id,S=filmStats(fid),ok=canLearn(film);const bar=(ic,t,ar,v,m,extra)=>`<div class="pg"><div class="pgh"><span>${ic} ${t} <small class="ar">${ar}</small></span><b>${v} / ${m}${extra||''}</b></div><div class="pgb"><i style="width:${m?Math.round(v/m*100):0}%"></i></div></div>`;
 return `<section class="sec"><h2>📊 My progress · تقدّمي</h2><div class="pgrid2">${bar('🎬','Watched','اتفرجت',S.seen,S.N)}${bar('📖','Studied','ذاكرت',S.study,S.L)}${bar('✅','Scene quizzes','كويزات المشاهد',S.quiz,S.L,S.avg!=null?` · ${S.avg}%`:'')}
  <div class="pg final"><div class="pgh"><span>🏆 Final film test <small class="ar">الامتحان النهائي</small></span><b>${S.final!=null?S.final+'%':'—'}</b></div>${S.final!=null?`<div class="grade">${gradeOf(S.final)}</div>`:''}</div></div>
  <div class="ptools">${ok?`<a class="btn red" href="#fq/${fid}">🏆 Final film test</a><a class="btn ghost" href="#rv/${fid}">📚 Review my words</a><a class="btn ghost" href="#rv/${fid}/miss">🔁 My mistakes</a>`:`<p class="ar mut">🔒 المراجعة والامتحان النهائي للمشتركين.</p>`}</div></section>`;}
function gradeOf(p){return p>=90?'Excellent! ممتاز 🌟':p>=75?'Very good! جيد جدًا 👏':p>=60?'Good · جيد 👍':'Keep practising · كمّل تدريب 💪';}

/* ---------- daily goal, streak, today ---------- */
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function dayOf(t,d){t.days=t.days||{};return t.days[d]=t.days[d]||{sec:0,seen:[],study:[],quiz:0,words:0};}
function dayLog(t,k,key){const D=dayOf(t,today());if(k==='seen'&&!D.seen.includes(key))D.seen.push(key);if(k==='study'&&!D.study.includes(key))D.study.push(key);}
function dayQuiz(){const t=TRK();dayOf(t,today()).quiz++;trkSave(t);}
function streak(t){const g=(t.goal||10)*60;let n=0;const d=new Date();if(!((t.days||{})[today()]&&t.days[today()].sec>=g))d.setDate(d.getDate()-1);for(;;){const k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');const x=(t.days||{})[k];if(x&&x.sec>=g){n++;d.setDate(d.getDate()-1)}else break}return n;}
let lastAct=Date.now();['click','keydown','touchstart','scroll'].forEach(ev=>addEventListener(ev,()=>lastAct=Date.now(),{passive:true}));
setInterval(()=>{if(document.hidden)return;const h=(location.hash||'').slice(1);if(!/^(film\/[\w-]+\/\d+|rv\/|fq\/|ws\/)/.test(h))return;let playing=false;try{playing=SP&&SP.getPlayerState&&SP.getPlayerState()===1}catch(e){}if(!playing&&Date.now()-lastAct>120000)return;
 const t=TRK(),D=dayOf(t,today()),g=(t.goal||0)*60,before=D.sec;D.sec+=15;trkSave(t);if(g&&before<g&&D.sec>=g){toast('🎉 Daily goal done! هدف النهارده خلص 🔥 '+streak(t));}},15000);
function goalAsk(force){const t=TRK();if(t.goal&&!force)return;if(!force&&!(isAdmin()||PACKS.some(k=>subOf(PROFILE,k.id).active)))return;
 modal(`<div class="goalq"><div class="lk">🎯</div><h2>Your daily challenge</h2><p class="ar">عايز تذاكر كام دقيقة في اليوم؟ هنحسبلك وقتك ونقولك كل يوم عملت إيه.</p><div class="gopts">${[10,15,20,30].map(m=>`<button data-goal="${m}"><b>${m}</b><span>min / day</span><small class="ar">${m===10?'خفيف':m===15?'عادي':m===20?'جاد':'بطل'}</small></button>`).join('')}</div></div>`);}
function todayCard(){const t=TRK(),last=t.last||LS.get('lpm-last',null);let cont='';
 if(last&&FD(last.f)&&DATA(last.f)){const f=FD(last.f),s=DATA(last.f).scenes[last.s];if(s)cont=`<a class="cont" href="#film/${last.f}/${last.s+1}">${media(f,'ct'+f.id)}<div><small>▶ Continue where you left · كمّل من حيث وقفت</small><b>${H(f.t)} · Scene ${last.s+1}</b><span>${H(s.t)}</span></div><i>▶</i></a>`;}
 if(!USER||!t.goal)return cont?`<section class="sec tday">${cont}</section>`:'';
 const D=(t.days||{})[today()]||{sec:0,seen:[],study:[],quiz:0},g=t.goal*60,pc=Math.min(100,Math.round(D.sec/g*100)),mins=Math.floor(D.sec/60),st=streak(t);
 return `<section class="sec tday">${cont}<div class="todayc"><div class="ring" style="--p:${pc}"><b>${mins}</b><span>/ ${t.goal} min</span></div><div class="tdx"><h3>Today · النهارده ${pc>=100?'✅':''}</h3><p>🔥 <b>${st}</b> ${st===1?'day':'days'} streak · أيام ورا بعض</p><ul><li>🎬 ${D.seen.length} scenes watched · مشاهد اتفرجت عليها</li><li>📖 ${D.study.length} lessons studied · دروس ذاكرتها</li><li>✅ ${D.quiz} quizzes · كويزات</li></ul><button class="lnk" data-goaledit="1">🎯 Change my goal (${t.goal} min)</button></div></div></section>`;}
/* ---------- final film test ---------- */
let FQ=null;
function finalQuiz(fid){const f=FD(fid);if(!f||!DATA(fid))return home();film=f;if(!canLearn(f)){location.hash='#film/'+fid;return;}
 const pool=[];lessonScenes(fid).forEach(([s,n])=>(s.quiz||[]).forEach(q=>pool.push([n,q])));
 for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
 FQ={fid,qs:pool.slice(0,Math.min(15,pool.length)),score:0,done:0};
 shell(`<section class="sec phd"><a class="back" href="#film/${fid}">← ${H(f.t)}</a><h1>🏆 Final test · ${H(f.t)}</h1><p class="ar">${FQ.qs.length} سؤال من كل مشاهد الفيلم. الدرجة النهائية بتتسجل في لوحة تقدّمك.</p></section>
 <section class="sec"><div class="qh"><span id="fqS">0 / ${FQ.qs.length}</span></div>${FQ.qs.map(([n,x],i)=>`<div class="q fq" data-i="${i}"><p><small class="sn2">Scene ${n}</small> ${i+1}. ${H(x[0])}</p><div class="opts">${x[1].map((o,j)=>`<button data-fj="${j}">${H(o)}</button>`).join('')}</div><div class="fb"></div></div>`).join('')}<div id="fqEnd"></div></section>`);}
function fqAnswer(btn){const card=btn.closest('.fq');if(card.dataset.done)return;card.dataset.done=1;const [n,x]=FQ.qs[+card.dataset.i],j=+btn.dataset.fj,bs=card.querySelectorAll('.opts button');bs[x[2]].classList.add('ok');
 if(j===x[2]){FQ.score++;card.querySelector('.fb').textContent='Correct!';}else{btn.classList.add('no');card.querySelector('.fb').textContent='Answer: '+x[1][x[2]];missFrom(x[0],1);}
 FQ.done++;$('#fqS').textContent=FQ.score+' / '+FQ.qs.length;
 if(FQ.done===FQ.qs.length){dayQuiz();const pct=Math.round(FQ.score/FQ.qs.length*100);PROFILE&&(PROFILE.prog=PROFILE.prog||{});if(PROFILE&&(PROFILE.prog[FQ.fid+'/final']==null||pct>PROFILE.prog[FQ.fid+'/final'])){PROFILE.prog[FQ.fid+'/final']=pct;API.saveProg();}
  $('#fqEnd').innerHTML=`<div class="fqres"><div class="big">${pct}%</div><h3>${gradeOf(pct)}</h3><p>${FQ.score} / ${FQ.qs.length}</p><a class="btn red" href="#fq/${FQ.fid}">Try again</a> <a class="btn ghost" href="#rv/${FQ.fid}/miss">🔁 Review my mistakes</a> <a class="btn ghost" href="#film/${FQ.fid}">← Film</a></div>`;$('#fqEnd').scrollIntoView({behavior:'smooth'});toast('🏆 '+pct+'%');}}
function missFrom(q,d){const m=/"([^"]+)"/.exec(q);if(!m)return;const k=film.id+'|'+m[1];const t=TRK();const v=(t.miss[k]||0)+d;trkSet('miss',k,v>0?v:null);}
/* ---------- review all words ---------- */
let RV={f:'all',flip:false};
function reviewPage(fid,mode){const f=FD(fid);if(!f||!DATA(fid))return home();film=f;if(!canLearn(f)){location.hash='#film/'+fid;return;}
 if(mode==='miss')RV.f='miss';
 const t=TRK(),items=[];lessonScenes(fid).forEach(([s,n])=>{(s.words||[]).forEach((w,i)=>items.push({k:'words',i,n,t:w[0],sub:w[1],def:w[4],ar:w[3],ex:w[5],lv:w[2]}));[['expr','Expression'],['slang','Slang'],['idioms','Idiom']].forEach(([ty,lab])=>(s[ty]||[]).forEach((x,i)=>items.push({k:ty,i,n,t:x[0],sub:lab,def:x[2],ar:x[1],ex:x[4]})));});
 const miss=it=>t.miss[fid+'|'+it.t];
 const F=RV.f==='all'?items:RV.f==='miss'?items.filter(miss):items.filter(it=>it.k===RV.f);
 const tabs=[['all','All','الكل'],['words','Words','الكلمات'],['expr','Expressions','التعبيرات'],['slang','Slang','السلانج'],['idioms','Idioms','الإيديمز'],['miss','My mistakes','أخطائي']];
 shell(`<section class="sec phd"><a class="back" href="#film/${fid}">← ${H(f.t)}</a><h1>📚 Review · ${H(f.t)}</h1><p class="ar">كل كلمات وتعبيرات الفيلم في مكان واحد. دوس 🎬 عشان تسمعها في المشهد.</p></section>
 <section class="sec"><div class="tabs stabs rvt">${tabs.map(([k,n,ar])=>`<button data-rv="${k}" aria-selected="${RV.f===k}">${n} <small class="ar arx">${ar}</small></button>`).join('')}<button data-flip="1" aria-selected="${RV.flip}">🃏 Flashcards</button></div>
 <p class="mut">${F.length} items</p>
 ${F.length?`<div class="cards">${F.map(it=>`<div class="wc rv ${RV.flip?'flip':''}" style="--c:${it.k==='words'?(LVC[it.lv]||LVC.easy)[1]:it.k==='slang'?'#ff6b81':it.k==='idioms'?'#a34cff':'#ffc85c'}"><button class="say" data-say="${H(it.t)}" aria-label="Listen">🔊</button><div class="ipa">${H(it.sub)} · Scene ${it.n}${miss(it)?' · ❗':''}</div><div class="w">${H(it.t)}</div><div class="back2"><p class="def">${H(it.def)}</p><p class="ar arx">${H(it.ar)}</p>${it.ex?`<p class="ex">“${H(it.ex)}”</p>`:''}</div>${RV.flip?'<button class="reveal" data-reveal="1">Show meaning</button>':''}<a class="hear" href="#film/${fid}/${it.n}" data-goh="${it.n}:${it.k}:${it.i}">🎬 Hear it in Scene ${it.n}</a>${miss(it)?`<button class="gotit" data-got="${H(it.t)}">✓ I know it now</button>`:''}</div>`).join('')}</div>`:`<p class="ar">${RV.f==='miss'?'مفيش أخطاء متسجلة. حل الكويزات والامتحان النهائي، والكلمات اللي هتغلط فيها هتظهر هنا.':'مفيش حاجة هنا.'}</p>`}</section>`);}
/* ---------- printable worksheet (PDF) ---------- */
function worksheet(fid,n){
 const f=FD(fid),D=DATA(fid);if(!f||!D)return home();const s=D.scenes[n-1];if(!s||s.watch)return home();film=f;cur=n-1;
 if(!canLearn(f)){location.hash='#film/'+fid+'/'+n;return;}
 const R=(k=>()=>(k=(k*9301+49297)%233280)/233280)(n*77+fid.length);const shuf=x=>x.map(v=>[R(),v]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]);
 const EX=[].concat((s.expr||[]).map(x=>['Expression',x]),(s.slang||[]).map(x=>['Slang',x]),(s.idioms||[]).map(x=>['Idiom',x]));
 const lines=EX.filter(([k,x])=>x[4]&&x[4].split(' ').length>=3).slice(0,6).map(([k,x])=>{const ws=x[4].split(' ');const SW=/^(the|and|you|your|that|this|what|with|have|just|it's|i'm|we'll|you're|there|they|them|been|will|would|could|about|from|into|anything|not)$/i;let i=-1,bl=0;ws.forEach((w,j)=>{const c=w.replace(/[^a-z']/gi,'');if(c.length>=4&&!SW.test(c)&&c.length>bl){bl=c.length;i=j}});if(i<0)return null;const ans=ws[i].replace(/[^a-z'-]/gi,'');return {q:ws.map((w,j)=>j===i?w.replace(ans,'________'):w).join(' '),a:ans}}).filter(Boolean).filter((l,k,A)=>A.findIndex(z=>z.a.toLowerCase()===l.a.toLowerCase())===k);
 const bank=shuf(lines.map(l=>l.a));
 const M=EX.slice(0,6),Ms=shuf(M.map((x,i)=>i));const L='ABCDEF';
 const wordsQ=shuf(s.words.filter(w=>w[4])).slice(0,5);const wOpts=shuf(wordsQ.map(w=>w[0]));
 const ans=[];
 const sec=(t,ar,b)=>`<section class="wsec"><h2>${t} <small>${ar}</small></h2>${b}</section>`;
 const html=`<div class="ws">
 <header class="wsh"><div class="wsb"><i>▶</i><div><b>Lingo Planet <em>Movies</em></b><span>Learn English through movies · Diaa Magdy</span></div></div>
  <div class="wst"><small>${H(f.t)} · Scene ${n}</small><h1>${H(s.t)}</h1><span>${H(s.g)}</span></div></header>
 <div class="wsname"><span>Name: ______________________</span><span>Date: ____________</span><span>Score: ____ / ${wordsQ.length+lines.length+M.length}</span></div>
 <p class="wssum">${H(s.sum)}</p>
 ${sec('1. Key words','الكلمات',`<table class="wtab"><tr><th>Word</th><th>Meaning</th><th>Arabic</th><th>My sentence</th></tr>${s.words.map(w=>`<tr><td><b>${H(w[0])}</b><br><small>${H(w[1])}</small></td><td>${H(w[4])}<br><i>“${H(w[5])}”</i></td><td class="ar">${H(w[3])}</td><td class="wline"></td></tr>`).join('')}</table>`)}
 ${sec('2. Expressions, slang &amp; idioms','التعبيرات والسلانج والإيديمز',`<div class="wex">${EX.map(([k,x])=>`<div class="wec"><span class="wk">${k}</span><b>${H(x[0])}</b><p>${H(x[2])} <span class="ar">— ${H(x[1])}</span></p>${x[4]?`<i>🎬 “${H(x[4])}”</i>`:''}<p class="use">${H(x[3])}</p></div>`).join('')}</div>`)}
 ${sec('3. Practice','تدريبات',`
  ${wordsQ.length?`<h3>A. Write the word. <small>اكتب الكلمة المناسبة للمعنى</small></h3><p class="bank">${wOpts.map(H).join(' · ')}</p><ol>${wordsQ.map(w=>{ans.push('A: '+w[0]);return `<li>${H(w[4])} → <span class="blank"></span></li>`}).join('')}</ol>`:''}
  ${lines.length?`<h3>B. Complete the lines from the scene. <small>كمّل الجملة اللي اتقالت</small></h3><p class="bank">${bank.map(H).join(' · ')}</p><ol>${lines.map(l=>{ans.push('B: '+l.a);return `<li>“${H(l.q)}”</li>`}).join('')}</ol>`:''}
  ${M.length?`<h3>C. Match. <small>وصّل التعبير بمعناه</small></h3><div class="match"><ol>${M.map(([k,x])=>`<li>${H(x[0])} <span class="box"></span></li>`).join('')}</ol><ul>${Ms.map((i,j)=>{return `<li><b>${L[j]}</b> ${H(M[i][1][2])}</li>`}).join('')}</ul></div>`:''}
 `)}
 ${(s.gram||[]).length?sec('4. Grammar','الجرامر',s.gram.map(g=>`<div class="wg"><h3>${H(g.t)} <small>${H(g.lv)}</small></h3><p>${H(g.d)}</p><table>${g.rows.map(r=>`<tr><td>${H(r[0])}</td><td>${H(r[1])}</td></tr>`).join('')}</table><p class="tip">💡 ${H(g.tip)}</p><p>✍️ Write two sentences of your own:</p><div class="wl"></div><div class="wl"></div></div>`).join('')):''}
 ${s.speak?sec('5. Speaking','الكلام',`<p>Answer in writing first, then say it out loud. <span class="ar">اكتب الإجابة الأول وبعدين قولها بصوت عالي.</span></p>${[...(s.speak.easy||[]),...(s.speak.med||[])].slice(0,4).map(q=>`<p class="sq">• ${H(q)}</p><div class="wl"></div>`).join('')}`):''}
 <section class="wkey"><h2>Answer key</h2><p>${ans.map(H).join(' · ')}${M.length?' · C: '+M.map((x,i)=>`${i+1}-${L[Ms.indexOf(i)]}`).join(' '):''}</p></section>
 <footer class="wsf">Lingo Planet Movies · lingoplanet-movies.github.io · Diaa Magdy</footer>
 </div>`;
 app.innerHTML=`<div class="wsbar noprint"><a class="btn ghost" href="#film/${fid}/${n}">← Back</a><button class="btn red" id="wsPrint">📄 Download PDF</button><span class="ar">اختار "Save as PDF" من نافذة الطباعة</span></div>${html}`;
 document.body.classList.add('wsmode');
}
/* ---------- sign-up ---------- */
function profileForm(){
 const P=PROFILE||{};
 shell(`<section class="sec auth"><div class="card"><h2>Welcome to Lingo Planet Movies</h2><p class="ar mut">اكتب اسمك ورقم الموبايل (الواتساب) عشان الأدمن يقبلك ويفتحلك الاشتراك.</p>
  <form id="pf"><label class="fld"><span>Full name · الاسم بالكامل</span><input id="pn" required value="${H(P.name||(USER&&USER.displayName)||'')}" placeholder="Ahmed Ali"></label>
  <label class="fld"><span>WhatsApp number · رقم الموبايل</span><input id="pp" type="tel" dir="ltr" required value="${H(P.phone||'')}" placeholder="01xxxxxxxxx"></label>
  <label class="fld"><span>Gmail</span><input value="${H(email())}" dir="ltr" disabled></label><div class="err" id="perr"></div>
  <button class="btn red wide">Save · احفظ</button></form>
  <button class="btn ghost wide" id="logout2" style="margin-top:10px">حساب تاني</button></div></section>`);
 $('#pf').onsubmit=async e=>{e.preventDefault();const n=$('#pn').value.trim(),ph=$('#pp').value.replace(/[^\d+]/g,'');
  if(n.length<3){$('#perr').textContent='اكتب اسمك كامل';return;}if(ph.replace(/\D/g,'').length<10){$('#perr').textContent='اكتب رقم موبايل صحيح';return;}
  try{await API.register(n,ph);LS.set('lpm-newreg',1);if(location.hash!=='#account')location.hash='#account';else render();}catch(err){console.warn(err);$('#perr').textContent='حصلت مشكلة، جرّب تاني';}};
}
function account(){
 if(!USER)return home();if(!PROFILE)return profileForm();
 const act=anyActive(PROFILE);const prog=PROFILE.prog||{};
 const msg=`السلام عليكم 👋\nسجّلت في Lingo Planet Movies وعايز أفعّل اشتراكي.\nالاسم: ${PROFILE.name}\nالجيميل: ${PROFILE.email}\nالموبايل: ${PROFILE.phone||''}`;
 shell(`<section class="sec auth"><div class="card">
  ${LS.get('lpm-newreg',0)?`<h2>✅ تم التسجيل!</h2><p class="ar mut">خد سكرين شوت للصفحة دي وابعتها للأدمن على الواتساب مع سكرين الدفع، وهيتفتحلك الاشتراك.</p>`:`<h2>My account</h2>`}
  <div class="idbox"><div>👤 <b>${H(PROFILE.name)}</b></div><div dir="ltr">📧 ${H(PROFILE.email)}</div><div dir="ltr">📱 ${H(PROFILE.phone||'')}</div>
   ${PROFILE.status==='blocked'?'<div>🎟️ <b class="noc">Paused</b></div>':PACKS.map(k=>{const st=subOf(PROFILE,k.id);return `<div>🎟️ ${H(k.name)}: ${st.active?`<b class="okc">Active</b> until ${fmtD(st.until)}`:st.expired?'<b class="noc">Ended</b> '+fmtD(st.until):'<b class="wc2">Not subscribed</b>'}</div>`;}).join('')}</div>
  ${act?'':contactBtns(msg)}
  ${Object.keys(prog).length?`<h3 style="margin-top:18px">My progress</h3><div class="prog">${Object.keys(prog).map(k=>{const [f,n]=k.split('/');const D=DATA(f);return D&&D.scenes[n-1]?`<div><span>${H(FD(f).t)} · ${H(D.scenes[n-1].t)}</span><b>${prog[k]}%</b></div>`:'';}).join('')}</div>`:''}
  <div class="btns" style="margin-top:16px"><a class="btn white" href="#">🎬 Go to films</a><button class="btn ghost" id="refresh">🔄 Check again</button><button class="btn ghost" id="pEdit">✏️ Edit</button><button class="btn ghost" id="logout2">Log out</button></div></div></section>`);
 LS.set('lpm-newreg',0);
}

/* ---------- admin dashboard ---------- */
let ADM={pk:{},tab:'students',filter:'pending',q:'',list:[],ceFilm:'zootopia',ceScene:1};
async function admin(){
 if(!isAdmin())return home();
 shell(`<section class="sec adm"><div class="ahead"><h2>Dashboard</h2><div class="tabs">${[['students','Students · الطلاب'],['films','Films · الأفلام'],['clips','Clips · اللقطات'],['settings','Settings · الإعدادات']].map(([k,n])=>`<button data-atab="${k}" aria-selected="${ADM.tab===k}">${n}</button>`).join('')}</div></div><div id="apanel"><p class="mut">Loading…</p></div></section>`);
 if(ADM.tab==='students'){try{ADM.list=await API.students();}catch(e){$('#apanel').innerHTML=`<p class="noc">Couldn't load students: ${H(e.message)}</p>`;return;}studentsPanel();}
 if(ADM.tab==='clips')clipsPanel();
 if(ADM.tab==='settings')settingsPanel();
 if(ADM.tab==='films')filmsPanel();
}
function grp(s){return s.status==='blocked'?'blocked':anyActive(s)?'active':PACKS.some(k=>subOf(s,k.id).expired)?'expired':'pending';}
function studentsPanel(){
 const L=ADM.list.slice().sort((a,b)=>(b.created||0)-(a.created||0));
 const cnt=k=>L.filter(s=>k==='all'||grp(s)===k).length;
 const q=ADM.q.toLowerCase();
 const rows=L.filter(s=>(ADM.filter==='all'||grp(s)===ADM.filter)&&(!q||[s.name,s.email,s.phone].join(' ').toLowerCase().includes(q)));
 $('#apanel').innerHTML=`<div class="stats">${[['pending','Waiting','مستنيين'],['active','Active','مشتركين'],['expired','Ended','خلص'],['blocked','Paused','متوقف'],['all','All','الكل']].map(([k,n,a])=>`<button class="stat ${ADM.filter===k?'on':''}" data-filter="${k}"><b>${cnt(k)}</b><span>${n} · ${a}</span></button>`).join('')}</div>
  <input class="search" id="aq" placeholder="Search name, Gmail or phone · ابحث" value="${H(ADM.q)}">
  <div class="slist">${rows.map(s=>{const g=grp(s),sel=ADM.pk[s.uid]||PACKS[0].id,st=subOf(s,sel);return `<div class="srow" data-uid="${H(s.uid)}">
   <div class="sinfo"><b>${H(s.name||'—')}</b><span dir="ltr">${H(s.email)}</span><span dir="ltr">📱 ${H(s.phone||'—')} ${s.phone?`<a href="${waLink(s.phone,'')}" target="_blank" rel="noopener">WhatsApp</a>`:''}</span><small>Joined ${fmtD(s.created)}</small><div class="pkst">${PACKS.map(k=>{const t=subOf(s,k.id);return `<span class="${t.active?'on':t.expired?'ex':''}">${H(k.name)} ${t.active?'✅ '+fmtD(t.until):t.expired?'⌛':'—'}</span>`;}).join('')}</div></div>
   <div class="sact"><span class="tag ${g}">${{pending:'⏳ Waiting',active:'✅ Active',expired:'⌛ Ended',blocked:'⛔ Paused'}[g]}</span>
    <div class="abtns"><button class="acc" data-access>🔑 Open levels · افتح مستويات</button>${g==='blocked'?`<button data-unblock>Unpause</button>`:`<button class="warn" data-block>Pause</button>`}</div></div></div>`;}).join('')||'<p class="mut">No students here yet.</p>'}</div>`;
}

/* ---------- level access editor ---------- */
const DUR=[[7,'1 week','أسبوع'],[30,'1 month','شهر'],[60,'2 months','شهرين'],[90,'3 months','٣ شهور'],[180,'6 months','٦ شهور'],[365,'1 year','سنة']];
let ACC=null;
function accessModal(uid){const s=ADM.list.find(x=>x.uid===uid);ACC={uid,sel:PACKS.map(k=>!subOf(s,k.id).active?false:false),dur:30,date:'',mode:'extend'};accessDraw();}
function accessDraw(){const s=ADM.list.find(x=>x.uid===ACC.uid);
 modal(`<div class="accm"><h2>🔑 ${H(s.name||s.email)}</h2><p class="mut" dir="ltr">${H(s.email)}</p>
 <h3>1. Which levels? · أنهي مستويات؟</h3><div class="acclv">${PACKS.map((k,i)=>{const t=subOf(s,k.id);return `<label class="acck ${ACC.sel[i]?'on':''}" style="--lc:${k.c}"><input type="checkbox" data-accsel="${i}" ${ACC.sel[i]?'checked':''}><b>${H(k.name)}</b><span class="ar">${H(k.ar)}</span><small>${t.active?'✅ open until '+fmtD(t.until):t.expired?'⌛ ended '+fmtD(t.until):'— closed · مقفول'}</small>${t.active?`<button class="lnkx" data-accstop="${k.id}">Stop · اقفل</button>`:''}</label>`}).join('')}</div>
 <button class="lnkx" data-accall>✔ Select all 3 levels · اختار الكل</button>
 <h3>2. For how long? · لمدة قد إيه؟</h3><div class="accd">${DUR.map(([d,n,ar])=>`<button data-accdur="${d}" class="${ACC.dur===d&&!ACC.date?'on':''}"><b>${n}</b><span class="ar">${ar}</span></button>`).join('')}</div>
 <label class="accdate">or until a date · أو لحد تاريخ: <input type="date" id="accDate" value="${ACC.date}"></label>
 <div class="accmode"><label><input type="radio" name="accm" value="extend" ${ACC.mode==='extend'?'checked':''}> Add to current time · زوّد على المدة الحالية</label><label><input type="radio" name="accm" value="today" ${ACC.mode==='today'?'checked':''}> Start from today · من النهارده</label></div>
 <div class="accsum" id="accSum">${accSummary()}</div>
 <div class="accbtn"><button class="btn red" data-accsave>Save · احفظ</button><button class="btn ghost" data-accclose>Cancel</button></div></div>`);}
function accUntil(pk){const s=ADM.list.find(x=>x.uid===ACC.uid);if(ACC.date)return new Date(ACC.date+'T23:59:00').getTime();const t=subOf(s,pk);const base=ACC.mode==='extend'&&t.active&&t.until?t.until:Date.now();return base+ACC.dur*DAY;}
function accSummary(){const L=PACKS.filter((k,i)=>ACC.sel[i]);if(!L.length)return '<span class="mut">Choose at least one level · اختار مستوى</span>';return L.map(k=>`✅ <b>${H(k.name)}</b> → until <b>${fmtD(accUntil(k.id))}</b>`).join('<br>');}
async function accSave(){const s=ADM.list.find(x=>x.uid===ACC.uid);const L=PACKS.filter((k,i)=>ACC.sel[i]);if(!L.length)return toast('اختار مستوى الأول');const subs=Object.assign({},s.subs||{});L.forEach(k=>subs[k.id]={on:true,until:accUntil(k.id),by:email(),at:Date.now()});const up={status:'approved',subs};await API.updateStudent(ACC.uid,up);Object.assign(s,up);closeModal();toast(`✅ ${s.name||s.email}: ${L.map(k=>k.name).join(' + ')}`);studentsPanel();}
async function accStop(pk){const s=ADM.list.find(x=>x.uid===ACC.uid);if(!confirm('Close '+PK(pk).name+'?'))return;const subs=Object.assign({},s.subs||{});subs[pk]=Object.assign({},subs[pk],{on:false});await API.updateStudent(ACC.uid,{subs});s.subs=subs;accessDraw();studentsPanel();}
async function giveSub(uid,until){const s=ADM.list.find(x=>x.uid===uid),pk=ADM.pk[uid]||PACKS[0].id;const subs=Object.assign({},s.subs||{},{[pk]:{on:true,until,by:email(),at:Date.now()}});const up={status:'approved',subs};await API.updateStudent(uid,up);Object.assign(s,up);toast(`✅ ${s.name||s.email} · ${PK(pk).name} open until ${fmtD(until)}`);studentsPanel();}
function filmsPanel(){
 $('#apanel').innerHTML=`<p class="mut ar">اختار الأفلام المجانية: شرحها بيتفتح لأي طالب سجّل بالجيميل من غير اشتراك (مناسب لسيشن الجمعة). الباقي بالاشتراك.</p>
  <div class="flist">${FILMS.map(f=>{const r=ready(f),fr=isFree(f);return `<div class="frow"><div class="fth">${media(f,'a'+f.id)}</div><div class="finfo"><b>${H(f.t)}</b><span>${H(f.lv)} · ${r?DATA(f.id).scenes.length+' scenes':'Coming soon'}</span></div>
   <button class="ftog ${fr?'on':''}" data-free="${f.id}" ${r?'':'disabled'}>${fr?'🎁 Free · مجاني':'🎟️ Paid · بالاشتراك'}</button></div>`;}).join('')}</div>`;
}
function settingsPanel(){
 $('#apanel').innerHTML=`<div class="gg"><div class="gc"><h3>WhatsApp numbers · أرقام الأدمنز</h3><p class="mut ar">الأرقام دي بتظهر للطالب عشان يبعت سكرين الدفع.</p>
   <div id="phl">${SET.phones.map((p,i)=>`<div class="setrow"><b>${H(p.name)}</b><span dir="ltr">${H(p.phone)}</span><button data-delph="${i}">✖</button></div>`).join('')||'<p class="mut">No numbers yet.</p>'}</div>
   <form id="phf" class="inline"><input id="phn" placeholder="Name" required><input id="php" placeholder="2010xxxxxxxx" dir="ltr" required><button class="btn red">Add</button></form></div>
  ${isOwner()?`<div class="gc"><h3>Assistant admins · الأدمنز المساعدين</h3><p class="mut ar">الجيميلات دي تقدر تدخل الداشبورد وتفتح للطلاب. (المالك بس اللي يضيف أو يشيل.)</p>
   <div>${STAFF.map((m,i)=>`<div class="setrow"><span dir="ltr">${H(m)}</span><button data-delst="${i}">✖</button></div>`).join('')||'<p class="mut">No assistants yet.</p>'}</div>
   <form id="stf" class="inline"><input id="ste" type="email" placeholder="assistant@gmail.com" dir="ltr" required><button class="btn red">Add</button></form></div>`:''}</div>`;
 $('#phf').onsubmit=async e=>{e.preventDefault();SET.phones.push({name:$('#phn').value.trim(),phone:$('#php').value.replace(/[^\d]/g,'')});await API.savePublic();toast('✅ Saved');settingsPanel();};
 const sf=$('#stf');if(sf)sf.onsubmit=async e=>{e.preventDefault();const m=$('#ste').value.trim().toLowerCase();if(!STAFF.includes(m))STAFF.push(m);await API.saveStaff();toast('✅ Saved');settingsPanel();};
}

/* clip editor: mark where each expression is said, using the YouTube player */
let YTP=null,ytReady=null;
function loadYT(){if(ytReady)return ytReady;ytReady=new Promise(r=>{if(window.YT&&YT.Player)return r();window.onYouTubeIframeAPIReady=r;const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';document.head.appendChild(s);});return ytReady;}
function clipsPanel(){
 const films=FILMS.filter(ready);const D=DATA(ADM.ceFilm),n=ADM.ceScene,s=D.scenes[n-1];
 $('#apanel').innerHTML=`<p class="mut ar">شغّل المشهد، ولما التعبير يتقال دوس <b>Start</b>، ولما يخلص دوس <b>End</b>. بعدها الطالب هيشوف زرار "Hear it in the movie" يشغّله اللحظة دي بس. وفي الآخر اضغط <b>Save</b>.</p>
  <div class="cehead"><select id="ceF">${films.map(f=>`<option value="${f.id}" ${f.id===ADM.ceFilm?'selected':''}>${H(f.t)}</option>`).join('')}</select>
   <select id="ceS">${D.scenes.map((x,i)=>`<option value="${i+1}" ${i+1===n?'selected':''}>Scene ${i+1} · ${H(x.t)}</option>`).join('')}</select><button class="btn red" id="ceSave">💾 Save</button></div>
  <div class="cegrid"><div class="ceplayer"><div id="cePlayer"></div><div class="cenow">Now: <b id="ceNow">0:00</b></div></div>
  <div class="celist">${[['words','Words'],['expr','Expressions'],['slang','Slang'],['idioms','Idioms']].map(([ty,nm])=>(s[ty]||[]).length?`<h4 class="cesec">${nm}</h4>`+s[ty].map((x,i)=>{const line=ty==='words'?'':x[4];const c=SET.clips[`${ADM.ceFilm}/${n}/${ty}/${i}`]||(ty==='expr'?SET.clips[`${ADM.ceFilm}/${n}/${i}`]:null)||[];return `<div class="cerow" data-ci="${ty}/${i}"><b>${H(x[0])}</b>${line?`<small>“${H(line)}”</small>`:''}
   <div class="cebtns"><button data-cs>⏱ Start <span>${c[0]!=null?fmtT(c[0]):'—'}</span></button><button data-ce>⏱ End <span>${c[1]!=null?fmtT(c[1]):'—'}</span></button><button data-ct>▶ Test</button><button data-cx>✖</button></div></div>`;}).join(''):'').join('')}</div></div>`;
 loadYT().then(()=>{if(YTP){try{YTP.destroy()}catch(e){}}YTP=new YT.Player('cePlayer',{videoId:s.yt,playerVars:{cc_load_policy:1,cc_lang_pref:'en',rel:0,playsinline:1}});});
 clearInterval(clipsPanel.t);clipsPanel.t=setInterval(()=>{const e=$('#ceNow');if(!e){clearInterval(clipsPanel.t);return;}try{e.textContent=fmtT(YTP.getCurrentTime());}catch(x){}},400);
}
function clipAct(btn){
 const row=btn.closest('.cerow'),i=row.dataset.ci,k=`${ADM.ceFilm}/${ADM.ceScene}/${i}`;let c=(SET.clips[k]||[null,null]).slice();
 let t=0;try{t=Math.round(YTP.getCurrentTime()*10)/10;}catch(e){}
 if(btn.hasAttribute('data-cs')){c[0]=t;if(c[1]!=null&&c[1]<=t)c[1]=null;}
 if(btn.hasAttribute('data-ce')){c[1]=t;}
 if(btn.hasAttribute('data-cx')){delete SET.clips[k];return clipsPanelRefresh();}
 if(btn.hasAttribute('data-ct')){if(c[0]==null)return toast('Set Start first');try{YTP.seekTo(c[0],true);YTP.playVideo();if(c[1]!=null){clearTimeout(clipAct.t);clipAct.t=setTimeout(()=>{try{YTP.pauseVideo()}catch(e){}},(c[1]-c[0])*1000);}}catch(e){}return;}
 SET.clips[k]=c;
 row.querySelector('[data-cs] span').textContent=c[0]!=null?fmtT(c[0]):'—';row.querySelector('[data-ce] span').textContent=c[1]!=null?fmtT(c[1]):'—';
}
function clipsPanelRefresh(){$$('.cerow').forEach(r=>{const c=SET.clips[`${ADM.ceFilm}/${ADM.ceScene}/${r.dataset.ci}`]||[];r.querySelector('[data-cs] span').textContent=c[0]!=null?fmtT(c[0]):'—';r.querySelector('[data-ce] span').textContent=c[1]!=null?fmtT(c[1]):'—';});}

/* ---------- router ---------- */
function render(){
 closePlayer();const h=(location.hash||'').slice(1);
 if(USER&&!PROFILE&&!isAdmin()) return profileForm();
 if(h==='admin')return admin();
 if(h==='account')return account();
 const lv=/^level\/(\w+)$/.exec(h);if(lv)return levelPage(lv[1]);
 document.body.classList.remove('wsmode');const fqm=/^fq\/([\w-]+)$/.exec(h);if(fqm)return finalQuiz(fqm[1]);const rvm=/^rv\/([\w-]+)(?:\/(miss))?$/.exec(h);if(rvm)return reviewPage(rvm[1],rvm[2]);const wsm=/^ws\/([\w-]+)\/(\d+)$/.exec(h);if(wsm)return worksheet(wsm[1],+wsm[2]);
 const m=/^film\/([\w-]+)(?:\/(\d+))?$/.exec(h);
 if(m){const f=FD(m[1]);if(!f)return home();if(!ready(f)){home();return toast(`🎬 ${f.t} — coming soon · قريب جدًا`);}
  film=f;const L=DATA(f.id).scenes.length;if(!m[2])return filmPage();const n=+m[2];cur=n>=1&&n<=L?n-1:0;return scenePage();}
 return home();
}

/* ---------- events ---------- */
document.addEventListener('click',async e=>{
 const t=e.target,c=s=>t.closest(s);
 if(c('#signIn,#signIn2,#signIn3')){e.preventDefault();return API.google();}
 if(c('#meBtn')){location.hash='#account';return;}
 if(c('#arTog')){const on=!arOn();LS.set('lpm-ar',on);const r=$('.mv');r&&r.classList.toggle('noar',!on);const b=$('#arTog');b.setAttribute('aria-pressed',on);b.textContent=on?'عربي ✓':'عربي';return;}
 if(c('#logout2')){await API.logout();location.hash='';return render();}
 if(c('#refresh')){await API.refresh();toast(canLearn()?'✅ Open!':'Not active yet · لسه متفعّلش');return render();}
 if(c('#pEdit')||c('#toProfile'))return profileForm();
 if(c('#px')||t.id==='player')return closePlayer();
 if(c('#mx')||t.id==='modal')return closeModal();
 const sf=c('[data-film]');if(sf&&!ready(FD(sf.dataset.film))){e.preventDefault();return toast(`🎬 ${FD(sf.dataset.film).t} — coming soon · قريب جدًا`);}
 const sy=c('[data-say]');if(sy)return say(sy.dataset.say);
 const tb=c('[data-tab]');if(tb){sceneTab=tb.dataset.tab;$$('[data-tab]').forEach(x=>x.setAttribute('aria-selected',x===tb));return panel();}
 if(c('#wsPrint'))return window.print();
 const gl=c('[data-goal]');if(gl){const t=TRK();t.goal=+gl.dataset.goal;trkSave(t);closeModal();toast('🎯 '+t.goal+' min a day. Let\'s go!');return render();}
 if(c('[data-goaledit]'))return goalAsk(true);
 const fj=c('[data-fj]');if(fj)return fqAnswer(fj);
 const rv=c('[data-rv]');if(rv){RV.f=rv.dataset.rv;return reviewPage(film.id);}
 if(c('[data-flip]')){RV.flip=!RV.flip;return reviewPage(film.id);}
 const rvl=c('[data-reveal]');if(rvl){rvl.closest('.rv').classList.remove('flip');rvl.remove();return;}
 const got=c('[data-got]');if(got){trkSet('miss',film.id+'|'+got.dataset.got,null);toast('✓');return reviewPage(film.id);}
 const goh=c('[data-goh]');if(goh){e.preventDefault();const [n,k,i]=goh.dataset.goh.split(':');sceneTab=k;location.hash='#film/'+film.id+'/'+n;const go=()=>{if(SP&&SP.seekTo)hearIt(k,+i);else setTimeout(go,500)};setTimeout(go,1500);return;}
 if(c('#shOn')||c('#shOff'))return shToggle();if(c('#shRep'))return shPlay(SH.i);if(c('#shNext'))return shPlay(SH.i+1);
 const hr=c('[data-hear]');if(hr){const [ty,i]=hr.dataset.hear.split(':');return hearIt(ty,+i);}
 if(c('#qReset'))return panel();
 const ob=c('.q .opts button');if(ob)return answer(ob);
 /* admin */
 const at=c('[data-atab]');if(at){ADM.tab=at.dataset.atab;return admin();}
 const fl=c('[data-filter]');if(fl){ADM.filter=fl.dataset.filter;return studentsPanel();}
 const row=c('.srow');if(row&&c('button')){const uid=row.dataset.uid,s=ADM.list.find(x=>x.uid===uid);
  if(c('[data-access]'))return accessModal(uid);
  const g=c('[data-give]');if(g){const st=subOf(s,ADM.pk[uid]||PACKS[0].id);const base=st.active&&st.until?st.until:Date.now();return giveSub(uid,base+(+g.dataset.give)*DAY);}
  if(c('[data-stop]')){const pk=ADM.pk[uid]||PACKS[0].id;const subs=Object.assign({},s.subs||{});subs[pk]=Object.assign({},subs[pk],{on:false});const up={subs};await API.updateStudent(uid,up);Object.assign(s,up);toast('Stopped');return studentsPanel();}
  if(c('[data-block]')){if(!confirm('Pause this account?'))return;await API.updateStudent(uid,{status:'blocked'});s.status='blocked';return studentsPanel();}
  if(c('[data-unblock]')){const up={status:anyActive(Object.assign({},s,{status:'approved'}))?'approved':'pending'};await API.updateStudent(uid,up);Object.assign(s,up);return studentsPanel();}}
 if(c('[data-accsave]'))return accSave();if(c('[data-accclose]'))return closeModal();
 const as=c('[data-accstop]');if(as){e.preventDefault();return accStop(as.dataset.accstop);}
 if(c('[data-accall]')){ACC.sel=PACKS.map(()=>true);return accessDraw();}
 const ad=c('[data-accdur]');if(ad){ACC.dur=+ad.dataset.accdur;ACC.date='';return accessDraw();}
 const fv=c('[data-free]');if(fv){const id=fv.dataset.free;const L=SET.freeFilms=SET.freeFilms||[];const i=L.indexOf(id);if(i<0)L.push(id);else L.splice(i,1);await API.savePublic();toast(i<0?'🎁 Free now':'🎟️ Paid now');return filmsPanel();}
 const dp=c('[data-delph]');if(dp){SET.phones.splice(+dp.dataset.delph,1);await API.savePublic();return settingsPanel();}
 const ds=c('[data-delst]');if(ds){STAFF.splice(+ds.dataset.delst,1);await API.saveStaff();return settingsPanel();}
 if(c('#ceSave')){await API.savePublic();return toast('✅ Clips saved');}
 const cb=c('.cerow button');if(cb)return clipAct(cb);
});
document.addEventListener('input',e=>{if(e.target.id==='aq'){ADM.q=e.target.value;const p=e.target.selectionStart;studentsPanel();const n=$('#aq');n.focus();n.setSelectionRange(p,p);}});
document.addEventListener('change',e=>{
 if(e.target.matches('[data-until]')&&e.target.value){const uid=e.target.closest('.srow').dataset.uid;const d=new Date(e.target.value+'T23:59:00');giveSub(uid,d.getTime());}
 if(e.target.matches('[data-accsel]')){ACC.sel[+e.target.dataset.accsel]=e.target.checked;return accessDraw();}
 if(e.target.id==='accDate'){ACC.date=e.target.value;return accessDraw();}
 if(e.target.name==='accm'){ACC.mode=e.target.value;return accessDraw();}
 if(e.target.id==='ceF'){ADM.ceFilm=e.target.value;ADM.ceScene=1;clipsPanel();}
 if(e.target.id==='ceS'){ADM.ceScene=+e.target.value;clipsPanel();}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closePlayer();closeModal();}});
window.addEventListener('hashchange',()=>{clearTimeout(spTimer);SH.on=false;clearTimeout(SH.wait);clearInterval(SH.t);render();});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
API.init(render);
window.LPM={render,API};
})();
