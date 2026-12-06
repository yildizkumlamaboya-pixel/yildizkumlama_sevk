/* ================= olaylar ================= */
const app=$('#app');
function openEntry(projectId,entry){
 const d=entry?{...entry,items:{...entry.items},photos:[...(entry.photos||[])],finalize:false}:{projectId,painterId:ses.role==='painter'?ses.id:(projOf(projectId)?.painter!=='all'?projOf(projectId).painter:rows('painters')[0]?.id),photos:[],items:{},note:'',stage:defaultStage(projOf(projectId)),scope:'',finalize:false};
 modal={kind:'entry',d,dirty:false};armed=null;render();
}
function finalize(pid){const p=projOf(pid);if(!p||p.status==='bitti')return;p.status='bitti';p.finalBy=ses.role==='painter'?ses.id:'admin';p.finalAt=Date.now();put('projects',p)}
function saveEntry(fin){commitEntry(modal.d,fin)}
function commitEntry(d,fin){
   const items={},prices={};Object.keys(d.items).forEach(k=>{if(+d.items[k]>0){items[k]=+d.items[k];const old=d.id&&byId('entries',d.id);prices[k]=old&&old.prices&&old.prices[k]!=null&&old.items[k]?old.prices[k]:(+matOf(k)?.price||0)}});
 const isNew=!d.id;
 const e={id:d.id||uid(),projectId:d.projectId,painterId:d.painterId,date:d.date||today(),time:d.time||Date.now(),photos:d.photos,drive:Object.fromEntries(Object.entries(d.drive||{}).filter(([k])=>d.photos.includes(k))),items,prices,note:d.note||'',stage:d.stage,scope:d.scope,status:ses.role==='admin'?'onay':'bekliyor'};
 put('entries',e);
 if(fin)finalize(e.projectId);
 const fromModal=!!(modal&&modal.d===d);if(fromModal)modal=null;render();toast(fin?'Kaydedildi ve proje finallendi':isNew?(ses.role==='admin'?'Kayıt eklendi':'Gönderildi, teşekkürler'):'Kayıt güncellendi');if(fromModal)scrollTo(0,0);
}
async function connectCloud(url,key){
 if(!url){toast('Geçerli bir sunucu adresi girin');return}if(key.length<16){toast('Anahtar en az 16 karakter olmalı');return}
 if(S.sample){toast('Önce Ayarlar\'dan örnek verileri temizleyin');return}
 toast('Bağlanılıyor…');
 try{const j=await Sync.claim(url,key);if(url===CONFIG.api){try{localStorage.removeItem(APIKEY)}catch(e){}}else lsSet(APIKEY,url);lsSet(AKEY,key);try{localStorage.removeItem(TOKKEY)}catch(e){}
  COLS.forEach(c=>S[c].forEach(r=>S.dirty[c+'|'+r.id]=1));S.lastPull=0;persist();ensureTokens();await Sync.run();render();
  toast(Sync.info().state==='hata'?'Bağlandı ama eşitleme hatası: '+Sync.info().lastErr:j.claimed?'Bulut kuruldu ve bağlandı':'Bağlandı')}
 catch(e){toast(e.message)}
}
async function exportXlsx(){
 toast('Excel hazırlanıyor…');
 try{
  if(!window.XLSX)await new Promise((res,rej)=>{const sc=document.createElement('script');sc.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';sc.onload=res;sc.onerror=()=>rej(new Error('Excel kütüphanesi yüklenemedi (internet?)'));document.head.appendChild(sc)});
  const pn=id=>id==='admin'?'Yönetici':painterName(id),sc={tam:'Tamamı',tek:'Tek yüz',kismi:'Bir kısmı'};
  const it=e=>Object.keys(e.items||{}).filter(k=>+e.items[k]>0).map(k=>{const m=matOf(k);return QF.format(e.items[k])+' '+(m?.unit||'')+' '+(m?.name||k)}).join(', ');
  const r2=n=>Math.round((+n||0)*100)/100;
  const sheets={
   'Projeler':[['Kod','Tarih','Proje','Müşteri','RAL','Malzemeler','Mikron (µm)','Boyacı','Boya maliyeti ₺','Durum','Finalleyen','Final tarihi','Not'],...rows('projects').sort((a,b)=>b.date.localeCompare(a.date)).map(p=>{const c=projCost(p.id);return[p.code||'',trDate(p.date),p.name,p.customer||'',p.ral,(projMats(p)||[]).map(id=>matOf(id)?.name).filter(Boolean).join(', '),+p.micron>0?+p.micron:'Yok',pn(p.painter),r2(c),p.status==='bitti'?'Finallendi':'Açık',p.finalBy?pn(p.finalBy):'',p.finalAt?trDate(ds(new Date(p.finalAt)))+' '+hm(p.finalAt):'',p.note||'']})],
   'Kayıtlar':[['Tarih','Saat','Proje kodu','Firma','Proje','RAL','Boyacı','Aşama','Kapsam','Malzeme','Maliyet ₺','Foto sayısı','Not'],...rows('entries').sort((a,b)=>b.time-a.time).map(e=>{const p=projOf(e.projectId)||{};return[trDate(e.date),hm(e.time),p.code||'',p.customer||'',p.name||'',p.ral||'',pn(e.painterId),e.stage||'',sc[e.scope]||'',it(e),r2(entryCost(e)),(e.photos||[]).length,e.note||'']})],
   'Boyacılar':[['Ad','Kayıt sayısı','Toplam boya ₺'],...rows('painters').map(p=>{const l=rows('entries').filter(e=>e.painterId===p.id);return[p.name,l.length,r2(l.reduce((s,e)=>s+entryCost(e),0))]})],
   'Malzemeler':[['Malzeme','Birim','Birim fiyat ₺','Eldeki stok','Kritik stok','Boyacı adımı'],...mats().map(m=>[m.name,m.unit,+m.price||0,r2(stockOf(m.id)),+m.min||'',+m.step||''])],
   'Alışlar':[['Tarih','Malzeme','Miktar','Birim fiyat ₺','Tutar ₺','Tedarikçi','Tür','Not'],...rows('purchases').sort((a,b)=>b.date.localeCompare(a.date)).map(b=>{const m=matOf(b.matId);return[trDate(b.date),m?.name||'',+b.qty||0,b.kind==='sayim'?'':+b.price||0,b.kind==='sayim'?'':r2((+b.qty||0)*(+b.price||0)),b.supplier||'',b.kind==='sayim'?'Sayım':'Alış',b.note||'']})]
  };
  const wb=XLSX.utils.book_new();
  Object.entries(sheets).forEach(([n,a])=>{const ws=XLSX.utils.aoa_to_sheet(a);ws['!cols']=a[0].map((h,i)=>({wch:Math.min(40,Math.max(String(h).length,...a.slice(1).map(r=>String(r[i]??'').length))+2)}));XLSX.utils.book_append_sheet(wb,ws,n)});
  XLSX.writeFile(wb,'boya-maliyet-'+today()+'.xlsx');toast('Excel indirildi');
 }catch(e){toast(e.message||'Excel oluşturulamadı')}
}
function closeModal(force){if(modal&&modal.dirty&&!force){armed='close';render();return}modal=null;armed=null;render()}
app.addEventListener('click',async ev=>{
 const b=ev.target.closest('[data-act]');if(!b)return;if(b.dataset.act==='zoom')ev.stopPropagation();
 const act=b.dataset.act,id=b.dataset.id;touchAdmin();
 const keepArm=['delmat','newtoken','delp','dele','delpa','delbuy','clearsample','loadsample','close','unarm','forceclose'];
 if(!keepArm.includes(act)&&armed!=='close')armed=null;
 switch(act){
  case 'lr':loginRole=b.dataset.v;loginPick=null;render();break;
  case 'lp':loginPick=id;render();$('#pin')?.focus();break;
  case 'logout':if(isPainterDevice())break;ses=null;modal=null;try{localStorage.removeItem(ADMKEY)}catch(e){}render();break;
  case 'syncnow':if(Sync.on()){toast('Eşitleniyor…');await Sync.run();toast(Sync.info().state==='hata'?'Eşitleme hatası: '+Sync.info().lastErr:'Eşitlendi');if(!modal)render()}else toast('Bulut bağlı değil — Ayarlar\'dan bağlanın');break;
  case 'tab':tab=b.dataset.v;eProj=null;render();scrollTo(0,0);break;
  case 'period':period=b.dataset.v;render();break;
  case 'pf':pFilter=b.dataset.v;render();break;
  case 'ef':eFilter=b.dataset.v;render();break;
  case 'newentry':openEntry(id);break;
  case 'pickcust':{const i=document.querySelector('#pf input[name=customer]');if(i&&modal&&modal.kind==='project'){i.value=b.dataset.v;modal.d.customer=b.dataset.v;modal.dirty=true;paintCust()}break}
  case 'minelist':modal={kind:'mine',dirty:false};armed=null;render();break;
  case 'pview':if(projOf(id)){modal={kind:'pview',id,dirty:false};armed=null;render()}break;
  case 'adminentry':if(!rows('painters').length){toast('Önce Ayarlar\'dan boyacı ekleyin');break}openEntry(id);break;
  case 'editentry':{const e=byId('entries',id);if(e)openEntry(e.projectId,e);break}
  case 'close':closeModal(false);break;
  case 'forceclose':closeModal(true);break;
  case 'unarm':armed=null;render();break;
  case 'inc':case 'dec':{const k=b.dataset.k,m=matOf(k),stp=+m?.step||0.5;let q=(+modal.d.items[k]||0)+(act==='inc'?stp:-stp);q=Math.max(0,Math.min(999,Math.round(q*100)/100));modal.d.items[k]=q;modal.dirty=true;$('#q-'+CSS.escape(k)).textContent=QF.format(q);$('#st-'+CSS.escape(k)).classList.toggle('has',q>0);break}
  case 'markph':{const L=b.dataset.l,i=+b.dataset.i,d=modal&&modal.d;if(!d||!d[L]||!d[L][i])break;const m0=modal,old=d[L][i];Markup.open(old,(d.drive||{})[old]||'',np=>{if(modal!==m0)return;const a=d[L].slice();const j=a.indexOf(old);if(j<0)return;a[j]=np;d[L]=a;modal.dirty=true;render()});break}
  case 'rmphoto':modal.d.photos.splice(+b.dataset.i,1);modal.dirty=true;render();break;
  case 'setstage':modal.d.stage=b.dataset.v;modal.dirty=true;render();break;
  case 'setscope':modal.d.scope=b.dataset.v;modal.dirty=true;render();break;
  case 'finalproj':confirmBox={pid:id,fromEntry:false};render();break;
  case 'confirmno':confirmBox=null;render();break;
  case 'confirmyes':{const c=confirmBox;confirmBox=null;if(!c)break;if(c.fromEntry){saveEntry(true)}else if(c.quick&&c.d){delete QD[c.pid];commitEntry(c.d,true)}else{if(c.quick)delete QD[c.pid];finalize(c.pid);render();toast('Proje finallendi, listeden kaldırıldı')}break}
  case 'qstage':case 'qscope':{const p=projOf(id);if(!p)break;const q=qdOf(p);q[act==='qstage'?'stage':'scope']=b.dataset.v;render();break}
  case 'qinc':case 'qdec':{const p=projOf(id);if(!p)break;const q=qdOf(p),k=b.dataset.k,m=matOf(k),stp=+m?.step||0.5;let v=(+q.items[k]||0)+(act==='qinc'?stp:-stp);v=Math.max(0,Math.min(999,Math.round(v*100)/100));q.items[k]=v;
   const ce=document.getElementById('qq-'+id+'-'+k);if(ce){ce.textContent=QF.format(v);document.getElementById('qst-'+id+'-'+k).classList.toggle('has',v>0);document.querySelector('#qk-'+CSS.escape(id)+' .qsave')?.classList.toggle('dim',!q.fin&&!Object.values(q.items).some(x=>+x>0))}else render();break}
  case 'qrmph':{const p=projOf(id);if(!p)break;qdOf(p).photos.splice(+b.dataset.i,1);render();break}
  case 'qfin':{const p=projOf(id);if(!p)break;const q=qdOf(p);q.fin=!q.fin;render();break}
  case 'qsave':{const p=projOf(id);if(!p)break;const q=qdOf(p);const has=Object.values(q.items).some(x=>+x>0);
   if(!has&&q.fin){confirmBox={pid:p.id,quick:true};render();break}
   if(!has){toast('Kaç teneke kullandığını + ile gir');break}
   if(!q.stage){toast('Aşamayı seç (Astar / Ara kat / Son kat)');break}
   if(!q.scope){toast('İki yüz mü, tek yüz mü boyadın? Seç');document.querySelector('#qk-'+CSS.escape(id)+' .qseg[data-s]')?.scrollIntoView({behavior:'smooth',block:'center'});break}
   const d={projectId:p.id,painterId:ses.role==='painter'?ses.id:(p.painter!=='all'?p.painter:rows('painters')[0]?.id),photos:q.photos.slice(),items:{...q.items},note:'',stage:q.stage,scope:q.scope};
   if(q.fin){confirmBox={pid:p.id,quick:true,d};render();break}
   delete QD[p.id];commitEntry(d,false);break}
  case 'saveentry':{
   const d=modal.d;
   if(!d.stage){toast('Hangi aşamayı yaptığını seç');break}
   if(!d.scope){toast('Tamamını mı, tek yüzünü mü boyadın? Seç');document.getElementById('stagechips')?.scrollIntoView({behavior:'smooth',block:'center'});break}
   if(!d.photos.length){toast('Önce fotoğraf çek');document.querySelector('label.add')?.scrollIntoView({behavior:'smooth',block:'center'});break}
   if(!Object.keys(d.items).some(k=>+d.items[k]>0)){toast('En az bir malzeme miktarı gir');break}
   if(!d.painterId){toast('Boyacı seçin');break}
   if(d.finalize){confirmBox={pid:d.projectId,fromEntry:true};render();break}
   saveEntry(false);break}
  case 'approve':{const e=byId('entries',id);if(e){e.status='onay';put('entries',e);render();toast('Onaylandı')}break}
  case 'approveall':{rows('entries').filter(e=>e.status!=='onay').forEach(e=>{e.status='onay';put('entries',e)});render();toast('Tümü onaylandı');break}
  case 'dele':if(armed==='e'+id){del('entries',id);armed=null;toast('Kayıt silindi')}else armed='e'+id;render();break;
  case 'newproj':Sync.customers();modal={kind:'project',d:{date:today(),name:'',customer:'',ral:'',type:'',painter:'all',micron:0,micronSel:'yok',micronVal:'',note:'',status:'acik',mats:mats().filter(m=>matRank(m)>=3).map(m=>m.id),refs:[],drive:{},sysA:(mats().find(m=>matRank(m)===0)||{}).id||'',sysB:'',sysC:(mats().find(m=>matRank(m)===2)||{}).id||''},dirty:false};render();break;
  case 'pmat':{const d=modal.d,k=b.dataset.k;d.mats=(d.mats||[]).slice();const i=d.mats.indexOf(k);if(i<0)d.mats.push(k);else d.mats.splice(i,1);d.matsTouched=true;modal.dirty=true;render();break}
  case 'rmref':{const d=modal.d;d.refs=(d.refs||[]).slice();d.refs.splice(+b.dataset.i,1);modal.dirty=true;render();break}
  case 'editproj':{const p=projOf(id);if(p){Sync.customers();const mc=+p.micron||0;modal={kind:'project',d:{...p,...sysInit(p),mats:(p.mats||[]).filter(k=>{const m=matOf(k);return m&&matRank(m)>=3}),refs:(p.refs||[]).slice(),drive:{...(p.drive||{})},matsTouched:true,micronSel:!mc?'yok':MICRONS.includes(mc)?String(mc):'diger',micronVal:mc&&!MICRONS.includes(mc)?String(mc):''},dirty:false};render()}break}
  case 'submitpf':$('#pf').requestSubmit();break;
  case 'submitbuy':$('#buyf').requestSubmit();break;
  case 'submitmat':$('#matf').requestSubmit();break;
  case 'submitpa':$('#paf').requestSubmit();break;
  case 'seeproj':eProj=id;tab='kayit';render();scrollTo(0,0);break;
  case 'clearep':eProj=null;render();break;
  case 'toggleproj':{const p=projOf(id);if(!p)break;if(p.status==='bitti'){p.status='acik';delete p.finalBy;delete p.finalAt;put('projects',p);render();toast('Proje tekrar açıldı, boyacılara görünüyor')}else{confirmBox={pid:id,fromEntry:false};render()}break}
  case 'delp':if(armed==='p'+id){entriesOf(id).forEach(e=>del('entries',e.id));del('projects',id);armed=null;toast('Proje silindi')}else armed='p'+id;render();break;
  case 'newbuy':modal={kind:'purchase',d:{date:today(),matId:mats()[0]?.id,qty:'',price:'',supplier:'',note:'',kind:'alis'},dirty:false};render();break;
  case 'newcount':modal={kind:'purchase',d:{date:today(),matId:mats()[0]?.id,note:'Sayım',kind:'sayim'},dirty:false};render();break;
  case 'delbuy':if(armed==='b'+id){del('purchases',id);armed=null;toast('Hareket silindi')}else armed='b'+id;render();break;
  case 'newmat':modal={kind:'material',d:{name:'',unit:'teneke',step:0.5,price:'',min:''},dirty:false};render();break;
  case 'editmat':{const m=matOf(id);if(m){modal={kind:'material',d:{...m},dirty:false};render()}break}
  case 'newpa':modal={kind:'painter',d:{name:'',pin:''},dirty:false};render();break;
  case 'editpa':{const p=byId('painters',id);if(p){modal={kind:'painter',d:{...p},dirty:false};render()}break}
  case 'copylink':{const p=byId('painters',id);const L=p&&linkFor(p);if(!L)break;const box=document.getElementById('lk-'+id);const fall=()=>{box.innerHTML='<input readonly style="margin-top:8px">';const i=box.firstChild;i.value=L;i.select()};try{navigator.clipboard.writeText(L).then(()=>toast('Link kopyalandı'),fall)}catch(e){fall()}break}
  case 'newtoken':if(armed==='t'+id){const p=byId('painters',id);if(p){p.token=genToken();put('painters',p);toast('Yeni link oluştu, eskisi geçersiz')}armed=null}else armed='t'+id;render();break;
  case 'delmat':if(armed==='m'+id){if(mats().length<2){toast('En az bir malzeme kalmalı');armed=null}else{const m=matOf(id);del('materials',id);armed=null;toast((m?.name||'Malzeme')+' silindi')}}else armed='m'+id;render();break;
  case 'delpa':if(armed==='a'+id){del('painters',id);armed=null;toast('Boyacı silindi')}else armed='a'+id;render();break;
  case 'zoom':{const pid=b.dataset.pid,g=b.dataset.g;const v=await Photos.get(pid)||(g&&Sync.on()?await Sync.fetchPhoto(pid,g):null);if(!v)break;const z=document.createElement('div');z.className='zoom';z.innerHTML='<img alt="Fotoğraf">';z.firstChild.src=v;z.onclick=()=>z.remove();document.body.appendChild(z);break}
  case 'csv':{const t=csvText();const box=$('#csvbox');const fall=()=>{box.innerHTML='<p class="sm mut">Metni seçip kopyalayın:</p><textarea readonly></textarea>';const ta=box.querySelector('textarea');ta.value=t;ta.select()};
   try{navigator.clipboard.writeText(t).then(()=>toast('Kopyalandı — Excel\'e yapıştırın'),fall)}catch(e){fall()}break}
  case 'quickconnect':await connectCloud(apiUrl(),lsGet(AKEY)||keyDraft);break;
  case 'xlsx':exportXlsx();break;
  case 'exitno':exitAsk=false;render();break;
  case 'exityes':doExit();break;
  case 'gsoff':[APIKEY,AKEY,SHEETKEY].forEach(k=>{try{localStorage.removeItem(k)}catch(e){}});render();toast('Bağlantı kaldırıldı — veriler bu telefonda kaldı');break;
  case 'copyadmin':{const L=adminLink();if(!L){toast('Önce Uygulama adresi ve bağlantı gerekli');break}const box=$('#admlink');const fall=()=>{box.innerHTML='<input readonly style="margin-top:8px">';box.firstChild.value=L;box.firstChild.select()};try{navigator.clipboard.writeText(L).then(()=>toast('Yönetici linki kopyalandı — sadece kendi telefonunuzda açın'),fall)}catch(e){fall()}break}
  case 'backup':{const blob=new Blob([JSON.stringify({...S,dirty:{},exported:new Date().toISOString()},null,1)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='boya-maliyet-yedek-'+today()+'.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);toast('Yedek indiriliyor');break}
  case 'clearsample':if(armed==='clear'){const c=cfg();S=emptyState();S.config=[{...c,next:1,updatedAt:Date.now()}];S.materials.forEach(m=>m.updatedAt=Date.now());persist();ses={role:'admin'};armed=null;tab='ayar';render();toast('Temizlendi — şimdi boyacılarınızı ekleyin')}else armed='clear';render();break;
  case 'loadsample':if(armed==='sample'){if(Sync.on()){toast('Bulut bağlıyken örnek veri yüklenemez');armed=null;render();break}S=sampleState();persist();armed=null;render();toast('Örnek veriler yüklendi')}else armed='sample';render();break;
 }
});
app.addEventListener('keydown',ev=>{if((ev.key==='Enter'||ev.key===' ')&&ev.target.matches('.card.tap,label.add')){ev.preventDefault();ev.target.click()}});
app.addEventListener('submit',async ev=>{
 ev.preventDefault();const f=ev.target;const v=Object.fromEntries(new FormData(f));touchAdmin();
 if(f.id==='lf'){
  const pin=$('#pin').value.trim();
  if(loginRole==='admin'){if(pin===String(cfg().adminPin)){ses={role:'admin'};tab='ozet';touchAdmin();ensureTokens();render()}else toast('PIN yanlış')}
  else{if(!loginPick){toast('Önce adını seç');return}const p=byId('painters',loginPick);if(p&&!p.deleted&&p.pin&&pin===String(p.pin)){ses={role:'painter',id:p.id};if($('#remember')?.checked)lsSet(MEKEY,p.id);render()}else toast('PIN yanlış')}
 }
 if(f.id==='pf'){
  const old=modal.d;if(!v.ral.trim()){toast('Renk kodu girin');return}
  const refs=(old.refs||[]).slice(),drive=Object.fromEntries(Object.entries(old.drive||{}).filter(([k])=>refs.includes(k)));
  const p={...old,id:old.id||uid(),code:old.code||nextCode(),date:v.date||today(),name:v.name.trim(),customer:v.customer.trim(),ral:normRal(v.ral),type:old.type||'',painter:v.painter,micron:v.micronSel==='yok'?0:v.micronSel==='diger'?Math.max(0,Math.round(num(v.micronVal))):+v.micronSel,note:v.note.trim(),status:v.status,sys:{'Astar':v.sysA||'','Ara kat':v.sysB||'','Son kat':v.sysC||''},mats:[...new Set([v.sysA,v.sysB,v.sysC,...(old.mats||[]).filter(k=>{const m=matOf(k);return m&&matRank(m)>=3})].filter(k=>k&&matOf(k)))],refs,drive};['matsTouched','micronSel','micronVal','sysA','sysB','sysC'].forEach(k=>delete p[k]);
  if(v.micronSel==='diger'&&!(p.micron>0)){toast('Mikron değerini girin');return}
  put('projects',p);modal=null;render();toast(old.id?'Proje güncellendi':'Proje eklendi: '+p.code);
 }
 if(f.id==='buyf'){
  const d=modal.d,m=matOf(v.matId);if(!m)return;
  if(d.kind==='sayim'){const cur=stockOf(m.id),cnt=num(v.count),diff=Math.round((cnt-cur)*100)/100;if(!diff){toast('Stok zaten doğru');modal=null;render();return}put('purchases',{id:uid(),date:v.date,matId:m.id,qty:diff,price:0,supplier:'',kind:'sayim',note:v.note.trim()||'Sayım'});toast('Sayım farkı işlendi: '+(diff>0?'+':'')+QF.format(diff)+' '+m.unit)}
  else{const q=num(v.qty),pr=num(v.price);if(q<=0){toast('Miktar girin');return}const cur=Math.max(0,stockOf(m.id));m.price=cur>0&&+m.price>0?Math.round((cur*m.price+q*pr)/(cur+q)*100)/100:pr;put('materials',m);put('purchases',{id:uid(),date:v.date,matId:m.id,qty:q,price:pr,supplier:v.supplier.trim(),kind:'alis',note:v.note.trim()});toast('Alış kaydedildi · yeni birim fiyat '+tl2(m.price))}
  modal=null;render();
 }
 if(f.id==='matf'){
  const d=modal.d;if(!v.name.trim())return;
  const m={...d,id:d.id||uid(),name:v.name.trim(),unit:v.unit,step:num(v.step)||0.5,price:num(v.price),min:num(v.min),order:d.order??rows('materials').length};
  put('materials',m);modal=null;render();toast('Malzeme kaydedildi');
 }
 if(f.id==='paf'){
  const d=modal.d;if(!v.name.trim()){toast('Ad girin');return}
  put('painters',{...d,id:d.id||uid(),token:d.token||genToken(),name:v.name.trim()});modal=null;render();toast('Boyacı kaydedildi');
 }
 if(f.id==='gsf'){await connectCloud(apiFrom(v.url||apiUrl()),String(v.key||'').trim())}
 if(f.id==='newlinkf'){
  const name=String(v.name||'').trim();if(!name){toast('İsim girin');return}
  const p={id:uid(),name,token:genToken()};put('painters',p);justMade=p.id;render();
  document.getElementById('pc-'+p.id)?.scrollIntoView({behavior:'smooth',block:'center'});
  toast(linkFor(p)?'Link oluşturuldu — WhatsApp\'la gönderin':'Boyacı eklendi; link için bulut bağlantısı gerekli');
 }
});
app.addEventListener('input',ev=>{
 const t=ev.target;
 if(modal&&t.closest('.modal')){modal.dirty=true;if(t.dataset.f&&modal.kind==='entry')modal.d[t.dataset.f]=t.type==='checkbox'?t.checked:t.value;if(modal.kind==='project'&&t.name&&t.closest('#pf')){modal.d[t.name]=t.value;if(t.name==='customer')paintCust();if(t.name==='type'&&!modal.d.matsTouched){modal.d.mats=suggestMats(t.value);render()}if(t.name==='micronSel'){render();if(t.value==='diger')document.querySelector('#pf input[name=micronVal]')?.focus()}}}
 if(t.id==='psearch'){pSearch=t.value;const q=pSearch.toLocaleLowerCase('tr');let list=rows('projects').filter(p=>pFilter==='tumu'||(pFilter==='bitti'?p.status==='bitti':p.status!=='bitti'));if(q)list=list.filter(p=>[p.name,p.customer,p.ral,p.code,p.type].join(' ').toLocaleLowerCase('tr').includes(q));list.sort((a,b)=>b.date.localeCompare(a.date));$('#plist').innerHTML=projList(list)}
 if(t.id==='carea'||t.id==='cral'){calc[t.id==='carea'?'area':'ral']=t.value;clearTimeout(window.__ct);window.__ct=setTimeout(()=>{render();const el=document.getElementById(t.id);if(el){el.focus();const l=el.value.length;try{el.setSelectionRange(l,l)}catch(e){}}},500)}
});
app.addEventListener('change',async ev=>{
 const t=ev.target;
 if(t.id==='pph'){const d=modal.d;d.refs=(d.refs||[]).slice();const files=[...(t.files||[])].slice(0,4-d.refs.length);for(const f of files){try{const data=await compress(f);const pid=uid();await Photos.put(pid,data);d.refs.push(pid);modal.dirty=true}catch(e){toast('Fotoğraf okunamadı')}}render();return}
 if(t.dataset&&t.dataset.qph){const p=projOf(t.dataset.qph);if(!p)return;const q=qdOf(p);const files=[...(t.files||[])].slice(0,4-q.photos.length);for(const f of files){try{const data=await compress(f);const pid=uid();await Photos.put(pid,data);q.photos.push(pid)}catch(e){toast('Fotoğraf okunamadı')}}t.value='';render();return}
 if(t.id==='ph'){const files=[...(t.files||[])].slice(0,4-modal.d.photos.length);for(const f of files){try{const data=await compress(f);const pid=uid();await Photos.put(pid,data);modal.d.photos.push(pid);modal.dirty=true}catch(e){toast('Fotoğraf okunamadı')}}render();return}
 if(t.dataset.f&&modal?.kind==='entry'){modal.d[t.dataset.f]=t.type==='checkbox'?t.checked:t.value;modal.dirty=true;return}
 if(t.id==='cfrom'){cFrom=t.value;render();return}
 if(t.id==='cto'){cTo=t.value;render();return}
 if(t.id==='ctype'){calc.type=t.value;render();return}
 if(t.dataset.cfg){const c=cfg();if(t.dataset.cfg==='adminPin'&&!/^\d{4,8}$/.test(t.value.trim())){toast('PIN 4–8 rakam olmalı');t.value=c.adminPin;return}c[t.dataset.cfg]=t.value.trim();put('config',c);toast('Kaydedildi');return}
 if(t.id==='restore'){const f=t.files&&t.files[0];if(!f)return;try{const o=JSON.parse(await f.text());if(!o||o.v!==2||!Array.isArray(o.projects))throw 0;COLS.forEach(c=>o[c]=o[c]||[]);o.dirty={};o.photoUp=o.photoUp||{};o.lastPull='';S=o;if(Sync.on())COLS.forEach(c=>S[c].forEach(r=>S.dirty[c+'|'+r.id]=1));persist();Sync.soon();render();toast('Yedek yüklendi')}catch(e){toast('Bu dosya geçerli bir yedek değil')}}
});
/* ---- telefonun geri tuşu ---- */
let exiting=false;
/* Chrome, kullanıcı dokunmadan eklenen geçmiş kaydını geri tuşunda atlayabiliyor; bu yüzden ilk dokunuşta da bir koruma kaydı eklenir */
let hDepth=0,gestTop=false;
function pushGuard(g){try{history.pushState({bm:1,d:hDepth+1},'',location.href);hDepth++;gestTop=!!g}catch(e){}}
const armBack=()=>pushGuard(false);
const onGesture=()=>{if(!gestTop&&!exiting)pushGuard(true)};
addEventListener('pointerdown',onGesture,{capture:true,passive:true});addEventListener('keydown',onGesture,{capture:true,passive:true});
function backStep(){
 if(Markup.isOpen()){Markup.back();return}
 const z=document.querySelector('.zoom');if(z){z.remove();return}
 if(exitAsk){exitAsk=false;render();return}
 if(confirmBox){confirmBox=null;render();return}
 if(modal){if(armed==='close'){armed=null;render()}else closeModal(false);return}
 if(ses&&ses.role==='admin'&&tab!=='ozet'){tab=['stok','hesap','ayar','boyaci'].includes(tab)?'daha':'ozet';eProj=null;armed=null;render();scrollTo(0,0);return}
 exitAsk=true;render();
}
addEventListener('popstate',e=>{if(exiting)return;hDepth=(e.state&&e.state.d)||0;gestTop=false;backStep();armBack()});
function doExit(){
 exiting=true;exitAsk=false;render();
 history.go(-(hDepth+1));
 setTimeout(()=>{if(document.visibilityState==='visible'){exiting=false;armBack();try{window.close()}catch(e){}toast('Çıkmak için telefonun ana ekran tuşunu kullanın')}},700);
}
try{history.replaceState({bm:0,d:0},'',location.href)}catch(e){}armBack();
render();
if(Sync.on())Sync.run();
