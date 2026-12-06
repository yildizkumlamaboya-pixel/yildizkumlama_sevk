/* ================= WhatsApp ekran görüntüsünden proje ekle =================
   İş takip grubundaki "fotoğraf + başlık" mesajlarının ekran görüntüleri seçilir; yapay zekâ (boya-api aiProjeler)
   firma, renk, boya, mikron ve notu okur, parça fotoğraflarının yerini bildirir; fotoğraflar ekran görüntüsünden
   kırpılıp projeye eklenir. Daha önce eklenmiş işler işaretlenir. */
const WA_MAX = 6;
function waOpen(){
 if(!lsGet(AKEY)||!apiUrl()){toast('Önce Ayarlar\'dan buluta bağlanın');return}
 Sync.customers();
 modal={kind:'wa',d:{step:'pick',files:[],busy:false,err:'',items:[],painter:'all',msg:''},dirty:false};render();
}
const waNorm=s=>String(s||'').toLocaleUpperCase('tr').replace(/[^A-ZÇĞİÖŞÜ0-9]/g,'');
function waLoadImg(url){return new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error('Görsel açılamadı'));i.src=url})}
// yapay zekâya gönderilecek küçültülmüş kopya (en uzun kenar 1600 px)
async function waShrink(f){const img=await waLoadImg(f.url);const k=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));const c=document.createElement('canvas');c.width=Math.round(img.naturalWidth*k);c.height=Math.round(img.naturalHeight*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/jpeg',0.82).split(',')[1]}
// [ymin,xmin,ymax,xmax] (0-1000) kutusunu orijinal ekran görüntüsünden kırpar
async function waCrop(f,box){
 if(!Array.isArray(box)||box.length!==4)return null;
 let [y0,x0,y1,x1]=box.map(v=>Math.max(0,Math.min(1000,+v||0)));if(y1<y0)[y0,y1]=[y1,y0];if(x1<x0)[x0,x1]=[x1,x0];
 if((y1-y0)<40||(x1-x0)<60)return null; // çok küçük kutu: büyük olasılıkla hata
 const img=await waLoadImg(f.url),W=img.naturalWidth,H=img.naturalHeight;
 const pad=4; // kenardaki balon çizgisi girmesin
 const sx=Math.round(x0/1000*W)+pad,sy=Math.round(y0/1000*H)+pad,sw=Math.round((x1-x0)/1000*W)-2*pad,sh=Math.round((y1-y0)/1000*H)-2*pad;
 if(sw<40||sh<40)return null;
 const k=Math.min(1,2048/Math.max(sw,sh));const c=document.createElement('canvas');c.width=Math.round(sw*k);c.height=Math.round(sh*k);
 c.getContext('2d').drawImage(img,sx,sy,sw,sh,0,0,c.width,c.height);return c.toDataURL('image/jpeg',0.9);
}
function waDup(it,others){
 const f=waNorm(it.firma),r=waNorm(it.renk),b=waNorm(it.boya);
 const ex=rows('projects').some(p=>{const pf=waNorm(p.customer);if(!f||!pf||!(pf===f||pf.includes(f)||f.includes(pf)))return false;
  const pr=waNorm(p.ral),pn=waNorm(p.name);const colorOk=r?pr===r:(b&&pn===b);if(!colorOk)return false;
  if(!it.tarih||!p.date)return true;return Math.abs((new Date(it.tarih)-new Date(p.date))/864e5)<=3});
 return ex||(others||[]).some(o=>waNorm(o.firma)===f&&waNorm(o.renk)===r&&waNorm(o.boya)===b&&(o.saat||'')===(it.saat||''));
}
async function waRead(){
 const d=modal&&modal.d;if(!d||d.busy)return;
 if(!d.files.length){d.err='Önce ekran görüntüsü seçin';render();return}
 d.busy=true;d.err='';d.msg='';render();
 try{
  const gorseller=[];for(const f of d.files)gorseller.push(await waShrink(f));
  const firmalar=custAll().slice(0,300);
  let res;try{res=await fetch(apiUrl(),{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({a:'aiProjeler',key:lsGet(AKEY),gorseller,bugun:today(),firmalar})})}
  catch(e){throw new Error('Sunucuya ulaşılamadı (internet)')}
  let j;try{j=await res.json()}catch(e){throw new Error('Sunucu yanıtı okunamadı')}
  if(!j.ok)throw new Error(j.err==='auth'?'Yetki yok — buluta yeniden bağlanın':(j.err||'Okunamadı'));
  const items=[];
  for(const x of j.projeler||[]){
   const f=d.files[+x.gorsel||0]||d.files[0];
   const crops=[];for(const bx of (Array.isArray(x.kutular)?x.kutular:[]).slice(0,4)){try{const c=await waCrop(f,bx);if(c)crops.push(c)}catch(e){}}
   const mk=Math.round(+x.mikron||0);
   const it={tarih:/^\d{4}-\d{2}-\d{2}$/.test(x.tarih||'')&&x.tarih<=today()?x.tarih:today(),saat:String(x.saat||'').slice(0,5),
    firma:String(x.firma||'').trim().toLocaleUpperCase('tr'),renk:normRal(String(x.renk||'').trim()),boya:String(x.boya||'').trim().toLocaleUpperCase('tr'),
    mikron:mk>0&&mk<2000?mk:0,tip:TYPES.includes(x.tip)?x.tip:'',not:String(x.not||'').trim(),crops};
   if(!it.firma&&!it.renk&&!it.boya)continue;
   items.push(it);
  }
  items.forEach((it,i)=>{it.dup=waDup(it,items.slice(0,i));it.sel=!it.dup});
  d.items=items;d.msg=j.mesaj||'';d.step='review';modal.dirty=items.length>0;
  if(!items.length)d.err=j.mesaj||'Ekran görüntülerinde proje bulunamadı. Fotoğraf ve altındaki yazı birlikte görünmeli.';
 }catch(e){d.err=String(e.message||e)}
 d.busy=false;render();
}
async function waSave(){
 const d=modal&&modal.d;if(!d||d.busy)return;
 const list=d.items.filter(x=>x.sel);if(!list.length){toast('Eklenecek proje seçin');return}
 for(const it of list)if(!it.renk&&!it.boya){toast((it.firma||'Bir proje')+': renk kodu veya boya yazın');return}
 d.busy=true;render();let n=0;
 try{
  for(const it of list){
   const refs=[];for(const c of it.crops.slice(0,4)){const pid=uid();await Photos.put(pid,c);refs.push(pid)}
   const type=it.tip||'';
   const p={id:uid(),code:nextCode(),date:it.tarih||today(),name:it.boya,customer:it.firma,ral:it.renk||'',type,painter:d.painter||'all',
    micron:it.mikron||0,note:it.not,status:'acik',refs,drive:{},src:'whatsapp'};
   {const sd=sysDefault();p.sys={'Astar':sd.sysA,'Ara kat':sd.sysB,'Son kat':sd.sysC};p.mats=[...new Set([sd.sysA,sd.sysC,...mats().filter(m=>matRank(m)>=3).map(m=>m.id)].filter(Boolean))]}
   put('projects',p);n++;
  }
 }catch(e){toast('Kaydedilemedi: '+(e.message||e))}
 modal=null;armed=null;tab='proje';render();toast(n+' proje eklendi (WhatsApp)');
}
function waView(){
 const d=modal.d;let body='',foot='';
 const title='WhatsApp\'tan proje ekle';
 if(d.step==='pick'){
  body=`<p class="sm" style="margin-top:0">WhatsApp iş takip grubunda işlerin <b>fotoğrafı ve altındaki yazı</b> görünecek şekilde ekran görüntüsü alın, buradan seçin (en fazla ${WA_MAX}). Firma, renk, boya, mikron ve not okunur; parça fotoğrafları ekran görüntüsünden otomatik kırpılır.</p>
  <div class="photos">${d.files.map((f,i)=>`<div class="ph"><img src="${f.url}" alt="Ekran görüntüsü ${i+1}"><button type="button" data-act="warmf" data-i="${i}">Kaldır</button></div>`).join('')}
  ${d.files.length<WA_MAX?`<label class="add ${d.files.length?'':'big'}" for="wafile" tabindex="0" style="${d.files.length?'':'min-height:150px'}">${ic('cam')}${d.files.length?'Bir ekran görüntüsü daha':'Ekran görüntüsü seç'}</label>`:''}</div>
  <input id="wafile" type="file" accept="image/*" multiple hidden>
  ${d.busy?`<div class="note" style="margin-top:12px">⏳ Okunuyor… ekran görüntüsü başına birkaç saniye sürer, sayfayı kapatmayın.</div>`:''}
  ${d.err?`<p class="sm" style="color:var(--red)">${esc(d.err)}</p>`:''}`;
  foot=`<button class="pri" data-act="waread" ${d.busy?'disabled':''}>${d.busy?'Okunuyor…':'Projeleri oku'}</button>`;
 }else{
  const ns=d.items.filter(x=>x.sel).length;
  body=`${d.err?`<p class="sm" style="color:var(--red)">${esc(d.err)}</p>`:''}
  ${d.items.length?`<p class="sm mut" style="margin-top:0">${d.items.length} iş bulundu. Kontrol edin, gerekirse düzeltin. <b>Zaten var</b> olanlar seçilmedi.</p>
  <label class="f">Boyacı<select data-wp="1"><option value="all">Tüm boyacılar</option>${rows('painters').map(x=>`<option value="${esc(x.id)}" ${d.painter===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>`:''}
  ${d.items.map((it,i)=>`<div class="wa-it ${it.sel?'on':''}">
   <label class="chk" style="margin:0"><input type="checkbox" data-act="wasel" data-i="${i}" ${it.sel?'checked':''}> <b>${esc(it.firma||'Firma okunamadı')}</b>${it.saat?` <span class="mut xs">${esc(it.saat)}</span>`:''}${it.dup?' <span class="tag" style="color:var(--red)">Zaten var</span>':''}</label>
   ${it.crops.length?`<div class="wa-ph">${it.crops.map((c,k)=>`<div class="qt" style="width:132px;height:99px"><img src="${c}" alt="Parça fotoğrafı ${k+1}"><button type="button" class="wa-x" data-act="wacrop" data-i="${i}" data-k="${k}" aria-label="Fotoğrafı çıkar">×</button></div>`).join('')}</div>`:'<p class="xs mut" style="margin:4px 0">Fotoğraf kırpılamadı; projeye sonra ekleyebilirsiniz.</p>'}
   <div class="grid2">
    <label class="f">Firma<input data-wi="${i}" data-wk="firma" value="${esc(it.firma)}" autocapitalize="characters"></label>
    <label class="f">Renk kodu<input data-wi="${i}" data-wk="renk" value="${esc(it.renk)}" list="rals"></label>
    <label class="f">Tarih<input type="date" data-wi="${i}" data-wk="tarih" value="${esc(it.tarih)}"></label>
    <label class="f">Mikron<input inputmode="numeric" data-wi="${i}" data-wk="mikron" value="${it.mikron||''}" placeholder="yok"></label></div>
   <label class="f">Boya / iş<input data-wi="${i}" data-wk="boya" value="${esc(it.boya)}"></label>
   <label class="f">Boyacıya not<input data-wi="${i}" data-wk="not" value="${esc(it.not)}"></label>
  </div>`).join('')}
  <datalist id="rals">${Object.keys(RAL).map(k=>`<option value="RAL ${k}">`).join('')}</datalist>`;
  foot=`<div class="fbtns"><button class="gh" data-act="waback">← Başka görüntü</button><button class="pri" data-act="wasave" ${!ns||d.busy?'disabled':''}>${d.busy?'Kaydediliyor…':ns+' projeyi ekle'}</button></div>`;
 }
 return{title,body,foot};
}
app.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-act]');if(!b)return;const act=b.dataset.act;
 if(act==='waopen'){waOpen();return}
 if(!modal||modal.kind!=='wa')return;const d=modal.d;
 if(act==='warmf'){const f=d.files.splice(+b.dataset.i,1)[0];if(f)URL.revokeObjectURL(f.url);render()}
 else if(act==='waread')waRead();
 else if(act==='wasave')waSave();
 else if(act==='waback'){d.step='pick';d.items=[];d.err='';modal.dirty=false;render()}
 else if(act==='wasel'){const it=d.items[+b.dataset.i];if(it){it.sel=b.checked;render()}}
 else if(act==='wacrop'){const it=d.items[+b.dataset.i];if(it){it.crops.splice(+b.dataset.k,1);render()}}
});
app.addEventListener('input',ev=>{
 const t=ev.target;if(!modal||modal.kind!=='wa')return;
 if(t.dataset.wi!=null){const it=modal.d.items[+t.dataset.wi];if(!it)return;const k=t.dataset.wk;it[k]=k==='mikron'?Math.max(0,Math.round(num(t.value))):k==='firma'||k==='boya'?t.value.toLocaleUpperCase('tr'):t.value;}
 if(t.dataset.wp)modal.d.painter=t.value;
});
app.addEventListener('change',ev=>{
 const t=ev.target;if(!modal||modal.kind!=='wa')return;
 if(t.dataset.wk==='renk'){const it=modal.d.items[+t.dataset.wi];if(it){it.renk=normRal(t.value);t.value=it.renk}}
 if(t.dataset.wp)modal.d.painter=t.value;
 if(t.id==='wafile'){const d=modal.d;for(const f of [...(t.files||[])].slice(0,WA_MAX-d.files.length)){if(/^image\//.test(f.type)||!f.type)d.files.push({url:URL.createObjectURL(f),name:f.name})}d.err='';t.value='';render()}
});
