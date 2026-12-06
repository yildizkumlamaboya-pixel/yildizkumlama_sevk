/* ================= AYAR: bulut bağlantısı =================
   Sevkiyat programıyla aynı Supabase projesindeki "boya-api" fonksiyonu. */
const CONFIG={api:'https://enrjmcrzjbqxsknnxvkx.supabase.co/functions/v1/boya-api'};
const APIKEY='ykb-bm-api',AKEY='ykb-bm-akey',TOKKEY='ykb-bm-tok',SHEETKEY='ykb-bm-sheet';

/* ================= sabitler ================= */
const VERSION='6.0';
const KEY='ykb-bm-v2', MEKEY='ykb-bm-me', ADMKEY='ykb-bm-adm';
const COLS=['config','materials','painters','projects','entries','purchases'];
const TYPES=['Epoksi','Poliüretan','Astar + son kat','Antipas','Yaş boya'];
const STAGES=['Astar','Antipas','Ara kat','Son kat','Rötuş'];
const EXPECT={'Epoksi':['Astar','Son kat'],'Poliüretan':['Astar','Son kat'],'Astar + son kat':['Astar','Son kat'],'Antipas':['Astar'],'Yaş boya':['Son kat']};
const SCOPES=[['tam','Tamamını'],['tek','Tek yüzünü'],['kismi','Bir kısmını']];
const expOf=p=>EXPECT[p&&p.type]||['Astar','Son kat'];
const PICK_STAGES=['Astar','Ara kat','Son kat'],PICK_SCOPES=['tam','tek'];
const scopeName=k=>({tam:'tamamı',tek:'tek yüz',kismi:'bir kısmı'})[k]||'';
const genToken=()=>{try{return Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>(b%36).toString(36)).join('')}catch(e){return uid()+uid()}};
const RAL={'1013':'#e3d9c6','1015':'#e6d2b5','1021':'#f6b600','1023':'#f0ca00','2004':'#e25303','2009':'#de5307','3000':'#a72920','3003':'#8d1d2c','3020':'#bb1e10','5002':'#00387b','5010':'#13447c','5012':'#0089b6','5015':'#007cb0','6005':'#114232','6011':'#587f40','6018':'#48a43f','6029':'#007243','7001':'#8c969d','7015':'#51565c','7016':'#383e42','7021':'#2e3234','7024':'#45494e','7032':'#b5b0a1','7035':'#c5c7c4','7040':'#9da3a6','7042':'#8f9695','8017':'#442f29','9001':'#e9e0d2','9002':'#d7d5cb','9005':'#0a0a0a','9006':'#a1a1a0','9007':'#878581','9010':'#f1ede1','9016':'#f1f0ea','9011':'#1c1c1c'};
const ICON={
 ozet:'<path d="M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-4H4zM14 7h6V4h-6z"/>',
 proje:'<path d="M5 4h14v16H5z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
 kayit:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.6"/>',
 maliyet:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
 daha:'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
 stok:'<path d="M5 8h14l-1 12H6z"/><path d="M8 8a4 4 0 0 1 8 0"/>',
 hesap:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h2M16 11h0M8 15h2M12 15h2M8 18h2M12 18h4"/>',
 ayar:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
 cam:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="4"/>',
 chev:'<path d="M9 5l7 7-7 7"/>'};
const ic=(k,sw=1.8)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
const LOGO='<svg class="logo" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="8" fill="#f5c400"/><path d="M20 6l3.9 8.6 9.4 1-7 6.3 2 9.2L20 26.4l-8.3 4.7 2-9.2-7-6.3 9.4-1z" fill="#111"/></svg>';

/* ================= yardımcılar ================= */
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const ds=d=>{const x=new Date(d.getTime()-d.getTimezoneOffset()*60000);return x.toISOString().slice(0,10)};
const today=()=>ds(new Date());
const ago=n=>{const d=new Date();d.setDate(d.getDate()-n);return ds(d)};
const NF=new Intl.NumberFormat('tr-TR',{maximumFractionDigits:0});
const QF=new Intl.NumberFormat('tr-TR',{maximumFractionDigits:2});
const tl=n=>NF.format(Math.round(n||0))+' ₺';
const tl2=n=>new Intl.NumberFormat('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2}).format(n||0)+' ₺';
const trDate=s=>{if(!s)return'';const [y,m,d]=s.split('-');return d+'.'+m+'.'+y};
const hm=t=>new Date(t).toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'});
const num=v=>{const n=parseFloat(String(v??'').replace(',','.'));return isFinite(n)?n:0};
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}};
function colorOf(c){const s=String(c||'').trim();if(/^#[0-9a-f]{6}$/i.test(s))return s;const m=s.replace(/\s+/g,'').match(/^(?:RAL)?(\d{4})$/i);return m&&RAL[m[1]]?RAL[m[1]]:null}
function isLight(h){if(!h)return true;const n=parseInt(h.slice(1),16);return((n>>16)*299+((n>>8)&255)*587+(n&255)*114)/1000>150}
const swatch=(c,sz)=>{const h=colorOf(c);const z=sz?`width:${sz}px;height:${sz}px;`:'';return h?`<div class="sw" style="${z}background:${h}"></div>`:`<div class="sw unk" style="${z}"></div>`};
const normRal=s=>{s=String(s||'').trim().toUpperCase();const m=s.replace(/\s+/g,'').match(/^(?:RAL)?(\d{4})$/);return m?'RAL '+m[1]:s};
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2800)}

/* ================= fotoğraf deposu (IndexedDB) ================= */
const Photos=(()=>{
 const mem=new Map();let dbp=null;
 function open(){if(dbp)return dbp;dbp=new Promise(res=>{try{const r=indexedDB.open('ykb-bm-foto',1);r.onupgradeneeded=()=>r.result.createObjectStore('p');r.onsuccess=()=>res(r.result);r.onerror=()=>res(null)}catch(e){res(null)}});return dbp}
 async function put(id,data){mem.set(id,data);const db=await open();if(!db)return;await new Promise(r=>{try{const t=db.transaction('p','readwrite');t.objectStore('p').put(data,id);t.oncomplete=r;t.onerror=r}catch(e){r()}})}
 async function get(id){if(mem.has(id))return mem.get(id);const db=await open();if(!db)return null;const v=await new Promise(r=>{try{const q=db.transaction('p').objectStore('p').get(id);q.onsuccess=()=>r(q.result||null);q.onerror=()=>r(null)}catch(e){r(null)}});if(v)mem.set(id,v);return v}
 return{put,get,has:id=>mem.has(id)};
})();
async function hydrate(root=document){
 for(const img of root.querySelectorAll('img[data-pid]:not([src])')){
  const id=img.dataset.pid,g=img.dataset.g;let v=await Photos.get(id);
  if(!v&&g&&Sync.on())v=await Sync.fetchPhoto(id,g);
  if(v)img.src=v;else{img.alt=g?'Fotoğraf yüklenemedi':'Fotoğraf henüz gönderilmedi';img.closest('.ph,.sw')?.classList.add('unk')}
 }
}
function compress(file){return new Promise((res,rej)=>{
 const url=URL.createObjectURL(file);const img=new Image();
 img.onload=()=>{const max=2048,sc=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));const c=document.createElement('canvas');c.width=Math.round(img.naturalWidth*sc);c.height=Math.round(img.naturalHeight*sc);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);res(c.toDataURL('image/jpeg',0.9))};
 img.onerror=()=>{URL.revokeObjectURL(url);rej(new Error('okunamadı'))};img.src=url})}

/* ================= fotoğraf işaretleme ================= */
const Markup=(()=>{
 const COLORS=[['#e5202e','Kırmızı'],['#ffd400','Sarı'],['#18b74a','Yeşil'],['#1f6bff','Mavi'],['#ffffff','Beyaz'],['#111111','Siyah']];
 const TOOLS=[['pen','✎ Kalem'],['arrow','➜ Ok'],['circle','◯ Daire'],['text','A Yazı']];
 const SIZES=[['2','İnce'],['4','Orta'],['8','Kalın']];
 let el=null,cv,ctx,base,W,H,U,shapes=[],cur=null,tool='pen',color=COLORS[0][0],size='4',onSave=null,warned=false,raf=0,txtAt=null;
 const isOpen=()=>!!el;
 function close(){if(!el)return;el.remove();el=null;removeEventListener('resize',fit);document.body.style.overflow=''}
 function back(){if(!el)return;if(txtAt){hideText();return}if(shapes.length&&!warned){warned=true;toast('Çizimler kaydedilmedi — çıkmak için tekrar geri bas');return}close()}
 function fit(){if(!el)return;const st=el.querySelector('.mkst');const sw=st.clientWidth-8,sh=st.clientHeight-8;const k=Math.min(sw/W,sh/H);cv.style.width=Math.max(1,Math.floor(W*k))+'px';cv.style.height=Math.max(1,Math.floor(H*k))+'px'}
 function drawShape(s){
  ctx.save();ctx.strokeStyle=s.c;ctx.fillStyle=s.c;ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=s.w;
  const dark=s.c==='#111111',halo=dark?'rgba(255,255,255,.75)':'rgba(0,0,0,.55)';
  if(s.t==='pen'){if(s.p.length===1){ctx.beginPath();ctx.arc(s.p[0][0],s.p[0][1],s.w/2,0,7);ctx.fill()}else{ctx.beginPath();ctx.moveTo(s.p[0][0],s.p[0][1]);for(let i=1;i<s.p.length;i++)ctx.lineTo(s.p[i][0],s.p[i][1]);ctx.stroke()}}
  else if(s.t==='arrow'){const[x1,y1]=s.a,[x2,y2]=s.b,ang=Math.atan2(y2-y1,x2-x1),hl=Math.max(s.w*4,U*14);
   ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2-Math.cos(ang)*hl*.6,y2-Math.sin(ang)*hl*.6);ctx.stroke();
   ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2-hl*Math.cos(ang-.45),y2-hl*Math.sin(ang-.45));ctx.lineTo(x2-hl*Math.cos(ang+.45),y2-hl*Math.sin(ang+.45));ctx.closePath();ctx.fill()}
  else if(s.t==='circle'){const cx=(s.a[0]+s.b[0])/2,cy=(s.a[1]+s.b[1])/2,rx=Math.abs(s.b[0]-s.a[0])/2,ry=Math.abs(s.b[1]-s.a[1])/2;ctx.beginPath();ctx.ellipse(cx,cy,Math.max(rx,1),Math.max(ry,1),0,0,7);ctx.stroke()}
  else if(s.t==='text'){ctx.font=`800 ${s.f}px system-ui,sans-serif`;ctx.textBaseline='middle';ctx.lineWidth=Math.max(2,s.f/7);ctx.strokeStyle=halo;
   s.txt.split('\n').forEach((ln,i)=>{const y=s.y+i*s.f*1.2;ctx.strokeText(ln,s.x,y);ctx.fillText(ln,s.x,y)})}
  ctx.restore();
 }
 function redraw(){raf=0;ctx.drawImage(base,0,0,W,H);shapes.forEach(drawShape);if(cur)drawShape(cur);paintBar()}
 const later=()=>{if(!raf)raf=requestAnimationFrame(redraw)};
 function pt(e){const r=cv.getBoundingClientRect();return[Math.max(0,Math.min(W,(e.clientX-r.left)*W/r.width)),Math.max(0,Math.min(H,(e.clientY-r.top)*H/r.height))]}
 function down(e){if(txtAt)return;e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}const p=pt(e);const w=+size*U;
  if(tool==='text'){showText(p);return}
  cur=tool==='pen'?{t:'pen',c:color,w,p:[p]}:{t:tool,c:color,w,a:p,b:p};later()}
 function move(e){if(!cur)return;e.preventDefault();const p=pt(e);
  if(cur.t==='pen'){const l=cur.p[cur.p.length-1];if(Math.hypot(p[0]-l[0],p[1]-l[1])<U*.8)return;cur.p.push(p);
   ctx.save();ctx.strokeStyle=cur.c;ctx.lineWidth=cur.w;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(l[0],l[1]);ctx.lineTo(p[0],p[1]);ctx.stroke();ctx.restore()}
  else{cur.b=p;later()}}
 function up(){if(!cur)return;const s=cur;cur=null;
  const big=s.t==='pen'||Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1])>U*6;if(big){shapes.push(s);warned=false}later()}
 function showText(p){txtAt=p;const b=el.querySelector('.mktx');b.hidden=false;const i=b.querySelector('input');i.value='';setTimeout(()=>i.focus(),30)}
 function hideText(){txtAt=null;const b=el.querySelector('.mktx');b.hidden=true;b.querySelector('input').blur()}
 function addText(){const v=el.querySelector('.mktx input').value.trim();if(v&&txtAt){const f=Math.round(U*(+size<3?11:+size<6?16:24));shapes.push({t:'text',c:color,f,x:Math.min(txtAt[0],W-f),y:txtAt[1],txt:v});warned=false}hideText();later()}
 function paintBar(){if(!el)return;
  el.querySelectorAll('[data-mt]').forEach(b=>b.classList.toggle('on',b.dataset.mt===tool));
  el.querySelectorAll('[data-mc]').forEach(b=>b.classList.toggle('on',b.dataset.mc===color));
  el.querySelectorAll('[data-ms]').forEach(b=>b.classList.toggle('on',b.dataset.ms===size));
  el.querySelector('[data-mx=undo]').disabled=!shapes.length;el.querySelector('[data-mx=clear]').disabled=!shapes.length;el.querySelector('[data-mx=save]').disabled=!shapes.length}
 async function save(){if(!shapes.length){close();return}const btn=el.querySelector('[data-mx=save]');btn.disabled=true;btn.textContent='Kaydediliyor…';
  cur=null;redraw();let data;try{data=cv.toDataURL('image/jpeg',0.9)}catch(e){toast('Kaydedilemedi');btn.textContent='Kaydet';btn.disabled=false;return}
  const pid=uid();await Photos.put(pid,data);const cb=onSave;close();cb&&cb(pid);toast('İşaretli fotoğraf kaydedildi')}
 async function open(pid,g,cb){
  let src=await Photos.get(pid);if(!src&&g&&Sync.on())src=await Sync.fetchPhoto(pid,g);
  if(!src){toast('Fotoğraf yüklenemedi');return}
  const img=new Image();img.onload=()=>start(img,cb);img.onerror=()=>toast('Fotoğraf açılamadı');img.src=src}
 function start(img,cb){
  close();base=img;W=img.naturalWidth;H=img.naturalHeight;U=Math.max(W,H)/400;shapes=[];cur=null;warned=false;txtAt=null;onSave=cb;
  el=document.createElement('div');el.className='mk';el.setAttribute('role','dialog');el.setAttribute('aria-label','Fotoğrafı işaretle');
  el.innerHTML=`<div class="mkbar"><button data-mx="cancel">Vazgeç</button><b>Fotoğrafı işaretle</b><button class="pri" data-mx="save">Kaydet</button></div>
  <div class="mkst"><canvas></canvas></div>
  <div class="mktx" hidden><input maxlength="60" placeholder="Yazıyı gir (ör. burası tekrar boyanacak)" enterkeyhint="done"><button class="pri" data-mx="txtok">Ekle</button><button data-mx="txtno">İptal</button></div>
  <div class="mktools"><div class="mkrow">${TOOLS.map(([k,n])=>`<button data-mt="${k}">${n}</button>`).join('')}</div>
  <div class="mkrow mkcols">${COLORS.map(([c,n])=>`<button class="mkc" data-mc="${c}" aria-label="${n}" style="background:${c}"></button>`).join('')}</div>
  <div class="mkrow">${SIZES.map(([s,n])=>`<button data-ms="${s}">${n}</button>`).join('')}<span class="mksp"></span><button data-mx="undo">↶ Geri al</button><button data-mx="clear">Temizle</button></div></div>`;
  document.body.appendChild(el);document.body.style.overflow='hidden';
  cv=el.querySelector('canvas');cv.width=W;cv.height=H;ctx=cv.getContext('2d');
  cv.addEventListener('pointerdown',down);cv.addEventListener('pointermove',move);cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();
   if(b.dataset.mt){tool=b.dataset.mt;paintBar();if(tool==='text')toast('Yazı koymak istediğin yere dokun')}
   else if(b.dataset.mc){color=b.dataset.mc;paintBar()}
   else if(b.dataset.ms){size=b.dataset.ms;paintBar()}
   else switch(b.dataset.mx){case 'undo':shapes.pop();later();break;case 'clear':shapes=[];later();break;case 'save':save();break;case 'cancel':back();break;case 'txtok':addText();break;case 'txtno':hideText();break}});
  el.querySelector('.mktx input').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addText()}});
  addEventListener('resize',fit);fit();redraw();
 }
 return{open,back,isOpen,close};
})();

/* ================= veri ================= */
function seedMaterials(){return[
 ['astar','Astar','teneke',0.5,1850,4],['sonkat','Son kat','teneke',0.5,2400,4],['epoksi','Epoksi','teneke',0.5,3200,4],['pu','Poliüretan','teneke',0.5,3600,3],
 ['antipas','Antipas','teneke',0.5,2100,2],['tiner','Tiner','teneke',0.5,750,6],['sert','Sertleştirici','kutu',0.5,900,4]].map(([id,name,unit,step,price,min],i)=>({id,name,unit,step,price,min,order:i,updatedAt:1}))}
function emptyState(withMats=true){return{v:2,config:[{id:'main',adminPin:'1234',company:'Yıldız Kumlama Boya',next:1,updatedAt:1}],materials:withMats?seedMaterials():[],painters:[],projects:[],entries:[],purchases:[],dirty:{},lastPull:0,sample:false}}
function sampleState(){
 const s=emptyState();s.sample=true;const now=Date.now();
 s.painters=['Ahmet','Mehmet','Hasan','Mustafa','Ali'].map((n,i)=>({id:'b'+(i+1),name:n,pin:'1111',token:'demo'+(i+1),updatedAt:1}));
 const P=(id,d,name,customer,ral,type,painter,area,price,note,status,code)=>({id,code,date:d,name,customer,ral,type,painter,area,qty:0,kg:0,price,note,status,updatedAt:1});
 s.projects=[P('p1',today(),'Çelik konstrüksiyon kirişleri','Hipermak','RAL 7016','Epoksi','all',180,42000,'2 kat, kenarlar özenli','acik','BM-001'),
  P('p2',today(),'Makine şasesi','Acar Metal','RAL 5010','Poliüretan','b2',42,13500,'','acik','BM-002'),
  P('p3',today(),'Korkuluk profilleri','Delta Boya','RAL 9005','Astar + son kat','all',65,0,'Mat siyah','acik','BM-003'),
  P('p4',ago(1),'Depo tankı dış yüzey','Minimar','RAL 9010','Epoksi','b1',120,24000,'','bitti','BM-004'),
  P('p5',ago(3),'Forklift ataşmanları','Hipermak','RAL 1023','Poliüretan','all',30,9000,'','bitti','BM-005')];
 const pr=Object.fromEntries(s.materials.map(m=>[m.id,m.price]));
 const E=(id,pj,pa,d,h,items,note,status,stage,scope)=>({id,projectId:pj,painterId:pa,date:d,time:now-h*3600e3,photos:[],items,prices:pr,note,status,stage,scope,updatedAt:1});
 s.entries=[E('e1','p1','b1',today(),2,{astar:2,tiner:1},'','bekliyor','Astar','tam'),E('e1b','p1','b2',today(),1,{epoksi:2,tiner:0.5,sert:1},'Ön yüz bitti','bekliyor','Son kat','tek'),
  E('e2','p4','b1',ago(1),26,{astar:2,tiner:1},'','onay','Astar','tam'),E('e2b','p4','b1',ago(1),25,{epoksi:2,tiner:0.5,sert:1},'Rüzgar vardı, fire fazla','onay','Son kat','tam'),
  E('e3','p5','b3',ago(3),74,{astar:1,tiner:0.5},'','onay','Astar','tam'),E('e4','p5','b4',ago(3),73,{pu:1.5,tiner:0.5},'','onay','Son kat','tam')];
 s.purchases=[{id:'a1',date:ago(10),matId:'epoksi',qty:12,price:3200,supplier:'Delta Boya',kind:'alis',note:'',updatedAt:1},{id:'a2',date:ago(10),matId:'astar',qty:10,price:1850,supplier:'Delta Boya',kind:'alis',note:'',updatedAt:1},
  {id:'a3',date:ago(9),matId:'tiner',qty:12,price:750,supplier:'Minimar',kind:'alis',note:'',updatedAt:1},{id:'a4',date:ago(9),matId:'pu',qty:4,price:3600,supplier:'Minimar',kind:'alis',note:'',updatedAt:1},{id:'a5',date:ago(9),matId:'sert',qty:6,price:900,supplier:'Minimar',kind:'alis',note:'',updatedAt:1}];
 s.config[0].next=6;return s;
}
const apiUrl=()=>lsGet(APIKEY)||CONFIG.api||'';
function apiFrom(x){x=String(x||'').trim();if(/^https:\/\/\S+$/.test(x)||/^http:\/\/(localhost|127\.0\.0\.1)[:/]\S*$/.test(x))return x;if(/^[\w-]{20,}$/.test(x))return 'https://script.google.com/macros/s/'+x+'/exec';return''}
function apiShort(u){const m=String(u).match(/script\.google\.com\/macros\/s\/([\w-]+)\/exec/);return m?m[1]:u}
const isDemoHost=/claude/.test(location.hostname)||location.protocol==='file:';
const HASH=(()=>{const o={};String(location.hash||'').replace(/^#/,'').split('&').forEach(kv=>{const i=kv.indexOf('=');if(i>0)try{o[kv.slice(0,i)]=decodeURIComponent(kv.slice(i+1))}catch(e){}});return o})();
let linkNote='';
(function applyHash(){
 const rm=k=>{try{localStorage.removeItem(k)}catch(e){}};
 if(HASH.t){
  if(lsGet(AKEY))linkNote='Bu telefon yönetici telefonu olarak bağlı; boyacı linki burada açılmaz.';
  else{if(lsGet(TOKKEY)!==HASH.t)rm(KEY);lsSet(TOKKEY,HASH.t);const a=apiFrom(HASH.s);if(a)lsSet(APIKEY,a)}
 }
 if(HASH.a){if(lsGet(TOKKEY)){rm(KEY);rm(TOKKEY)}lsSet(AKEY,HASH.a);const a=apiFrom(HASH.s);if(a)lsSet(APIKEY,a);linkNote='Yönetici bağlantısı kuruldu. Yönetici PIN\'inizle giriş yapın.'}
 if(HASH.t||HASH.a){try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}}
})();
function load(){const r=lsGet(KEY);if(r){try{const o=JSON.parse(r);if(o&&o.v===2){COLS.forEach(c=>o[c]=o[c]||[]);o.dirty=o.dirty||{};o.lastPull=+o.lastPull||0;return o}}catch(e){}}if(lsGet(TOKKEY)&&!lsGet(AKEY))return emptyState(false);return isDemoHost&&!lsGet(AKEY)?sampleState():emptyState()}
let S=load();
function persist(){if(!lsSet(KEY,JSON.stringify(S)))toast('Telefon hafızası doldu!')}
const rows=c=>S[c].filter(r=>!r.deleted);
const byId=(c,id)=>S[c].find(r=>r.id===id);
const cfg=()=>byId('config','main')||S.config[0];
function put(col,row){row.updatedAt=Date.now();const a=S[col];const i=a.findIndex(r=>r.id===row.id);if(i<0)a.push(row);else a[i]=row;S.dirty[col+'|'+row.id]=1;persist();Sync.soon()}
function del(col,id){const r=byId(col,id);if(r){r.deleted=true;put(col,r)}}
function nextCode(){const c=cfg();const n=c.next||1;c.next=n+1;put('config',c);return 'BM-'+String(n).padStart(3,'0')}

/* ================= bulut senkronu (boya-api) ================= */
const Sync=(()=>{
 let timer=null,busy=false,again=false,state='yerel',lastErr='',lastOk=0,authFail=false,pulledOnce=false;
 const CUSTKEY='ykb-bm-cust';
 const cred=()=>{const k=lsGet(AKEY);if(k)return{key:k};const t=lsGet(TOKKEY);if(t)return{tok:t};return null};
 const on=()=>!!(apiUrl()&&cred());
 async function call(body,url){
  let res;
  try{res=await fetch(url||apiUrl(),{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body),redirect:'follow'})}
  catch(e){throw new Error('Sunucuya ulaşılamadı (internet veya adres)')}
  if(!res.ok)throw new Error('Sunucu hatası '+res.status);
  let j;try{j=await res.json()}catch(e){throw new Error('Sunucu yanıtı okunamadı')}
  if(!j.ok){if(j.err==='auth'){authFail=true;throw new Error('Yetki yok — link iptal edilmiş olabilir')}throw new Error(j.err||'Hata')}
  return j;
 }
 function soon(){if(!on())return;clearTimeout(timer);timer=setTimeout(run,800)}
 const pending=()=>Object.keys(S.dirty).length;
 async function run(){
  const c=cred();if(!c||!apiUrl())return;if(busy){again=true;return}
  if(navigator.onLine===false){state='çevrimdışı';paint();return}
  busy=true;state='eşitleniyor';paint();
  try{
   for(const k of Object.keys(S.dirty)){
    const [col,id]=k.split('|');if(col!=='entries'&&col!=='projects')continue;const e=byId(col,id);if(!e||e.deleted)continue;
    for(const pid of (col==='entries'?e.photos:e.refs)||[]){
     if(e.drive&&e.drive[pid])continue;const data=await Photos.get(pid);if(!data)continue;
     const p=col==='entries'?(projOf(e.projectId)||{}):e;
     const r=await call({a:'photo',...c,name:[p.code||'',col==='entries'?painterName(e.painterId):'parca',e.date||'',pid].join('_'),data:data.split(',')[1]});
     e.drive={...(e.drive||{}),[pid]:r.id};persist();
    }
   }
   const keys=Object.keys(S.dirty);let rejected=0;
   if(keys.length){
    const snap={},list=[];
    keys.forEach(k=>{const [col,id]=k.split('|');const r=byId(col,id);if(!r){delete S.dirty[k];return}snap[k]=r.updatedAt;list.push({col,id,data:r})});
    for(let i=0;i<list.length;i+=100){const res=await call({a:'push',...c,rows:list.slice(i,i+100)});rejected+=(res.rejected||[]).length}
    keys.forEach(k=>{const [col,id]=k.split('|');const r=byId(col,id);if(!r||r.updatedAt===snap[k])delete S.dirty[k]});persist();
   }
   const res=await call({a:'pull',...c,since:rejected?0:Math.max(0,(+S.lastPull||0)-5000)});
   let changed=false;
   for(const r of res.rows||[]){
    if(!COLS.includes(r.col)||!r.data)continue;
    const k=r.col+'|'+r.id,loc=byId(r.col,r.id);
    if(S.dirty[k]&&loc&&(+loc.updatedAt||0)>(+r.data.updatedAt||0))continue;
    if(!loc||rejected||(+r.data.updatedAt||0)>=(+loc.updatedAt||0)){
     if(loc&&JSON.stringify(loc)===JSON.stringify(r.data))continue;
     const a=S[r.col],i=a.findIndex(x=>x.id===r.id);if(i<0)a.push(r.data);else a[i]=r.data;delete S.dirty[k];changed=true;
    }
   }
   S.lastPull=+res.now||Date.now();persist();
   pulledOnce=true;authFail=false;if(cred()?.key)customers();state=pending()?'bekliyor':'tamam';lastErr='';lastOk=Date.now();
   const typing=(()=>{const x=document.activeElement;return !!x&&/^(INPUT|TEXTAREA|SELECT)$/.test(x.tagName)})();
   if(afterPull()||(changed&&ses&&!modal&&!confirmBox&&!typing))render();
  }catch(e){state='hata';lastErr=String(e.message||e);if(authFail&&lsGet(TOKKEY)&&!lsGet(AKEY))render()}
  busy=false;paint();
  if(again){again=false;setTimeout(run,300)}
 }
 async function fetchPhoto(pid,g){const c=cred();if(!c||!apiUrl()||!g)return null;try{const j=await call({a:'photoGet',...c,id:g});const d='data:image/jpeg;base64,'+j.data;await Photos.put(pid,d);return d}catch(e){return null}}
 async function claim(url,key){return call({a:'claim',key},url)}
 function paint(){const el=document.getElementById('syncdot');if(!el)return;const p=pending();
  const cls=!on()?'':state==='hata'?'err':p||state==='eşitleniyor'?'wait':'ok';
  el.className='sync '+cls;el.lastElementChild.textContent=!on()?'Yerel':state==='hata'?(p?p+' gönderilemedi':'Bağlantı hatası'):state==='çevrimdışı'?'Çevrimdışı':p?p+' bekliyor':'Bulut';}
 setInterval(()=>{if(on()&&document.visibilityState==='visible')run()},30000);
 addEventListener('online',()=>run());document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')run()});
 async function customers(force){const c=cred();if(!c||!c.key||!apiUrl())return;let o=null;try{o=JSON.parse(lsGet(CUSTKEY)||'null')}catch(e){}
  if(!force&&o&&Date.now()-o.t<10*60e3)return;try{const j=await call({a:'customers',...c});if(Array.isArray(j.list)){lsSet(CUSTKEY,JSON.stringify({t:Date.now(),list:j.list}));if(modal&&modal.kind==='project')paintCust()}}catch(e){}}
 return{on,soon,run,fetchPhoto,claim,paint,pending,customers,info:()=>({state,lastErr,lastOk,authFail,pulledOnce})};
})();

/* ================= hesaplar ================= */
const mats=()=>rows('materials').sort((a,b)=>(a.order??99)-(b.order??99));
const matOf=id=>byId('materials',id);
const pTitle=p=>(p&&(p.customer||p.name||((p.code?p.code+' · ':'')+(p.ral||''))))||'Proje';
const pSub=p=>p&&p.customer&&p.name?p.name:'';
const painterName=id=>id==='all'?'Tüm boyacılar':(byId('painters',id)?.name||'Silinmiş boyacı');
const projOf=id=>byId('projects',id);
const priceIn=(e,k)=>e.prices&&e.prices[k]!=null?+e.prices[k]:(+matOf(k)?.price||0);
const entryCost=e=>Object.keys(e.items||{}).reduce((s,k)=>s+(+e.items[k]||0)*priceIn(e,k),0);
const itemsText=it=>Object.keys(it||{}).filter(k=>+it[k]>0).map(k=>{const m=matOf(k);return `${QF.format(it[k])} ${m?.unit||''} ${m?.name||'?'}`}).join(' · ')||'—';
const entriesOf=pid=>rows('entries').filter(e=>e.projectId===pid);
const projCost=pid=>entriesOf(pid).reduce((s,e)=>s+entryCost(e),0);
function stockOf(k){let q=0;rows('purchases').forEach(p=>{if(p.matId===k)q+=+p.qty||0});rows('entries').forEach(e=>q-=+(e.items||{})[k]||0);return q}
const isLow=m=>+m.min>0&&rows('purchases').some(p=>p.matId===m.id)&&stockOf(m.id)<=+m.min;
function stageState(pid,draft){const o={};const add=e=>{if(!e.stage)return;const x=o[e.stage]=o[e.stage]||{tam:false,tek:0,n:0};x.n++;if(e.scope==='tam')x.tam=true;if(e.scope==='tek')x.tek++};entriesOf(pid).filter(e=>!draft||e.id!==draft.id).forEach(add);if(draft)add(draft);Object.values(o).forEach(x=>x.done=x.tam||x.tek>=2);return o}
/* iş başı kullanım özeti: toplam malzeme + aşama başına kaç yüz boyandı */
function projItems(pid){const o={};entriesOf(pid).forEach(e=>Object.keys(e.items||{}).forEach(k=>{const q=+e.items[k]||0;if(q>0)o[k]=(o[k]||0)+q}));return o}
const sideTxt=x=>!x?'':x.tam||x.tek>=2?'iki yüz':x.tek===1?'tek yüz':'kısmi';
const stageKey=s=>s==='Antipas'?'Astar':STG_RANK[s]!=null?s:'Son kat';
const qtyTxt=o=>{const ks=Object.keys(o).filter(u=>o[u]>0);return ks.length?ks.map(u=>`${QF.format(o[u])} ${esc(u)}`).join(' + '):''};
/* standart kullanım tablosu: Astar / Ara kat / Son kat + Tiner (ve varsa diğerleri) */
function useBlock(p){
 const en=entriesOf(p.id),st=stageState(p.id),row={},tin={},oth={};
 SYS.forEach(([k])=>row[k]={});
 en.forEach(e=>Object.keys(e.items||{}).forEach(id=>{const q=+e.items[id]||0;if(!(q>0))return;const m=matOf(id),u=m?.unit||'';const r=m?matRank(m):2;
  if(r===4)tin[u]=(tin[u]||0)+q;else if(r===3){const n=m?.name||'?';oth[n]=oth[n]||{};oth[n][u]=(oth[n][u]||0)+q}else{const k=stageKey(e.stage);(row[k]=row[k]||{})[u]=(row[k][u]||0)+q}}));
 const sys=p.sys||{};
 return `<div class="use tbl">${SYS.map(([k])=>{const q=qtyTxt(row[k]),sd=sideTxt(st[k]),pn=sys[k]&&matOf(sys[k])?matOf(sys[k]).name:'';const off=p.sys&&!sys[k]&&!q;
  return `<div class="ur ${q?'':'z'} ${off?'off':''}"><span class="sk">${k}${pn&&pn.toLocaleLowerCase('tr')!==k.toLocaleLowerCase('tr')?`<small>${esc(pn)}</small>`:''}</span><b>${q||(off?'yok':'—')}</b><i>${sd?`<span class="tag ${st[k]?.done?'ok':'y'}">${sd}</span>`:''}</i></div>`}).join('')}
 <div class="ur ${qtyTxt(tin)?'':'z'}"><span class="sk">Tiner</span><b>${qtyTxt(tin)||'—'}</b><i></i></div>
 ${Object.keys(oth).map(n=>`<div class="ur"><span class="sk">${esc(n)}</span><b>${qtyTxt(oth[n])}</b><i></i></div>`).join('')}</div>`;
}
function jobCard(p,opt){const en=entriesOf(p.id),c=en.reduce((s,e)=>s+entryCost(e),0),t=today();
 const noToday=opt&&opt.today&&p.status!=='bitti'&&!en.some(e=>e.date===t);
 return `<div class="card job ${p.status==='bitti'?'done':''}" data-act="pview" data-id="${esc(p.id)}" role="button" tabindex="0">${swatch(p.ral)}<div><div class="row between"><div class="ttl">${esc(pTitle(p))}</div>${c?`<span class="cost">${tl(c)}</span>`:''}</div>
  <div class="meta"><span class="tag k">${esc(p.ral)}</span>${micronTxt(p)?`<span class="tag y">${micronTxt(p)}</span>`:''}${p.status==='bitti'?`<span class="tag ok">Finallendi</span>`:''}${noToday?`<span class="tag red">Bugün kayıt yok</span>`:''}</div>
  ${refStrip(p)}
  ${useBlock(p)}
  <div class="mut xs" style="margin-top:6px">${[p.code,trDate(p.date),p.painter!=='all'?painterName(p.painter):'',pSub(p)].filter(Boolean).map(esc).join(' · ')} <span class="more">Detay ›</span></div>
  ${opt&&opt.acts?opt.acts:''}</div></div>`}
function stageList(p){const st=stageState(p.id);return[...new Set([...expOf(p),...Object.keys(st)])].sort((a,b)=>STAGES.indexOf(a)-STAGES.indexOf(b)).map(k=>({k,s:st[k]}))}
const stageTags=p=>stageList(p).map(({k,s})=>s?(s.done?`<span class="tag ok">✓ ${k}</span>`:`<span class="tag y">${k}${s.tek?' · tek yüz bitti':' · devam ediyor'}</span>`):`<span class="tag">○ ${k}</span>`).join('');
function missingStages(p,draft){const st=stageState(p.id,draft);return expOf(p).filter(k=>!st[k]?.done)}
function defaultStage(p){if(!p)return'';const st=stageState(p.id);return expOf(p).find(k=>!st[k]?.done)||expOf(p).slice(-1)[0]}
const pendingCount=()=>rows('entries').filter(e=>e.status!=='onay').length;
function inRange(d){const r=range();return d>=r[0]&&d<=r[1]}
function range(){const t=today();if(period==='bugun')return[t,t];if(period==='hafta')return[ago(6),t];if(period==='ay')return[t.slice(0,8)+'01',t];if(period==='gecenay'){const d=new Date();d.setDate(1);d.setDate(0);const e=ds(d);return[e.slice(0,8)+'01',e]}if(period==='ozel')return[cFrom||'0000',cTo||'9999'];return['0000','9999']}

/* ================= durum ================= */
let exitAsk=false,confirmBox=null,ses=null,justMade=null,keyDraft=genToken()+genToken(),loginRole='admin',loginPick=null,tab='ozet',period='hafta',cFrom='',cTo='',modal=null,armed=null,pFilter='acik',pSearch='',eFilter='donem',eProj=null,calc={type:'Epoksi',area:'',ral:''};
function ensureTokens(){rows('painters').forEach(p=>{if(!p.token){p.token=genToken();put('painters',p)}})}
function appBase(){let base=(cfg().appUrl||'').trim();if(!base&&!isDemoHost&&location.protocol.startsWith('http'))base=location.origin+location.pathname;return base.replace(/#.*$/,'')}
function linkFor(p){const b=appBase(),api=apiUrl();return b&&api&&p.token?b+'#t='+p.token+(api===CONFIG.api?'':'&s='+encodeURIComponent(apiShort(api))):''}
function adminLink(){const b=appBase(),api=apiUrl(),k=lsGet(AKEY);return b&&api&&k?b+'#a='+encodeURIComponent(k)+(api===CONFIG.api?'':'&s='+encodeURIComponent(apiShort(api))):''}
const isPainterDevice=()=>!!lsGet(TOKKEY)&&!lsGet(AKEY);
function myPainter(){const t=lsGet(TOKKEY);return t?rows('painters').find(p=>p.token===t):null}
function afterPull(){if(isPainterDevice()){const p=myPainter();if(p&&(!ses||ses.id!==p.id)){ses={role:'painter',id:p.id};return true}}return false}
(function restore(){
 if(isPainterDevice()){const p=myPainter();ses={role:'painter',id:p?p.id:null};return}
 if(isDemoHost){const m=location.hash.match(/^#b-(\w+)$/);const p=m&&rows('painters').find(x=>x.token===m[1]);if(p){ses={role:'painter',id:p.id};return}}
 const a=+lsGet(ADMKEY)||0;if(a>Date.now()){ses={role:'admin'};ensureTokens()}
})();
const touchAdmin=()=>{if(ses?.role==='admin')lsSet(ADMKEY,String(Date.now()+30*60e3))};

