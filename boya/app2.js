/* ================= çizim ================= */
let lastModalRef=null;
function render(){
 const a=$('#app');
 /* yeniden çizimde kaydırma yeri korunsun (malzeme seçince en üste atmasın) */
 const om=a.querySelector('.modal'),mTop=om&&modal&&modal===lastModalRef?om.scrollTop:null,wY=scrollY;
 const hs=[...a.querySelectorAll('.scroll')].map(x=>x.scrollLeft);
 if(!ses)a.innerHTML=loginView();
 else if(ses.role==='admin')a.innerHTML=adminView();
 else a.innerHTML=painterView();
 if(modal)a.insertAdjacentHTML('beforeend',modalView());
 if(confirmBox)a.insertAdjacentHTML('beforeend',confirmView());
 if(exitAsk)a.insertAdjacentHTML('beforeend',`<div class="cover" role="alertdialog" aria-label="Çıkış onayı"><div class="cbox"><h2 style="margin:4px 0 6px">Çıkmak istediğine emin misin?</h2><p class="mut" style="margin:0 0 14px">Girdiğin bilgiler kayıtlı; tekrar açınca kaldığın yerden devam edersin.</p><button class="pri w100" data-act="exitno">Hayır, devam et</button><button class="gh w100" style="margin-top:8px" data-act="exityes">Evet, çık</button></div></div>`);
 Sync.paint();hydrate(a);
 const nm=a.querySelector('.modal');if(nm&&mTop!=null)nm.scrollTop=mTop;
 lastModalRef=modal;
 if(scrollY!==wY)scrollTo(0,wY);
 a.querySelectorAll('.scroll').forEach((x,i)=>{if(hs[i])x.scrollLeft=hs[i]});
}
const syncBtn=()=>`<button class="sync" id="syncdot" data-act="syncnow" title="Eşitle"><i></i><span></span></button>`;
function topBar(title,sub,out=true){return `<header class="top"><div class="in">${LOGO}<div><b>${esc(title)}</b><small>${esc(sub||cfg().company)}</small></div><div class="sp"></div>${syncBtn()}${out?'<button data-act="logout">Çıkış</button>':''}</div></header>`}

function loginView(){
 return `<div class="login">${LOGO.replace('class="logo"','class="logo" style="width:64px;height:64px;margin-bottom:18px"')}
 <h1>Boya maliyet takibi</h1><div class="mut">${esc(cfg().company)}</div>
 ${linkNote?`<div class="note">${esc(linkNote)}</div>`:''}
 <form id="lf" style="margin-top:18px"><label class="f">Yönetici PIN<input id="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="8"></label>
 <button class="pri w100" style="margin-top:12px">Giriş yap</button></form>
 <p class="mut sm" style="margin-top:16px">Boyacıysan, yöneticinin WhatsApp'tan gönderdiği <b>kişisel linke</b> dokun; şifre gerekmez.</p>
 ${S.sample?'<p class="mut sm">Deneme sürümü — yönetici PIN: 1234</p>':''}
 <p class="mut xs">Sürüm ${VERSION} · ${Sync.on()?'Bulut bağlı':'Sadece bu telefonda'}</p></div>`;
}

/* ---------- BOYACI ---------- */
/* boyacı ekranında malzeme sırası: astar üstte, ara kat, son kat, diğerleri, tiner en altta */
function matRank(m){const n=((m.name||'')+' '+(m.id||'')).toLocaleLowerCase('tr');
 if(/tiner|thinner|inceltici/.test(n))return 4;if(/astar|antipas|primer/.test(n))return 0;if(/ara ?kat/.test(n))return 1;
 if(/son ?kat|epoksi|poli[üu]retan|\bpu\b|boya|vernik/.test(n))return 2;return 3}
const SYS=[['Astar','sysA'],['Ara kat','sysB'],['Son kat','sysC']],STG_RANK={'Astar':0,'Ara kat':1,'Son kat':2};
/* kat için seçilebilecek boyalar: o kata uygun olanlar önce, tiner/ek malzemeler hariç */
function paintMats(stage){const r=STG_RANK[stage];return mats().filter(x=>matRank(x)<=2).sort((a,b)=>(matRank(a)===r?0:1)-(matRank(b)===r?0:1)||matSort(a,b))}
function sysDefault(){return{sysA:(mats().find(m=>matRank(m)===0)||{}).id||'',sysB:'',sysC:(mats().find(m=>matRank(m)===2)||{}).id||''}}
function sysInit(p){const o={},ms=(p.mats||[]).map(matOf).filter(Boolean),sys=p.sys||null;
 SYS.forEach(([k,f])=>{o[f]=sys?(sys[k]&&matOf(sys[k])?sys[k]:''):((ms.find(m=>matRank(m)===STG_RANK[k])||{}).id||'')});return o}
const matSort=(a,b)=>matRank(a)-matRank(b)||mats().indexOf(a)-mats().indexOf(b);
/* boyacı: detaya girmeden hızlı kayıt */
const QD={};
function qdOf(p){return QD[p.id]=QD[p.id]||{stage:defaultStage(p),scope:'',items:{},photos:[]}}
/* hızlı kayıt satırları: her işte Astar, Ara kat, Son kat, Tiner */
const QROWS=[['A','Astar'],['B','Ara kat'],['C','Son kat'],['T','Tiner']];
function rowMat(p,k){const sys=p.sys||{},pm=(p.mats||[]).map(matOf).filter(Boolean),all=mats();
 const byR=(r,l)=>l.find(m=>matRank(m)===r);
 if(k==='A')return matOf(sys['Astar'])||byR(0,pm)||byR(0,all)||null;
 if(k==='C')return matOf(sys['Son kat'])||byR(2,pm)||byR(2,all)||null;
 if(k==='B')return matOf(sys['Ara kat'])||byR(1,pm)||byR(1,all)||rowMat(p,'A');
 return byR(4,pm)||byR(4,all)||null}
function quickEntries(p,q){const base={projectId:p.id,painterId:ses.role==='painter'?ses.id:(p.painter!=='all'?p.painter:rows('painters')[0]?.id),note:'',scope:q.scope};
 const out=[];[['A','Astar'],['B','Ara kat'],['C','Son kat']].forEach(([k,st])=>{const v=+q.items[k]||0,m=rowMat(p,k);if(v>0&&m)out.push({...base,stage:st,items:{[m.id]:v},photos:[]})});
 const t=+q.items.T||0,tm=rowMat(p,'T');
 if(t>0&&tm){if(out.length)out[0].items[tm.id]=(out[0].items[tm.id]||0)+t;else out.push({...base,stage:defaultStage(p),items:{[tm.id]:t},photos:[]})}
 if(out.length)out[0].photos=q.photos.slice();return out}
function quickCard(p,mine){
 const q=qdOf(p);
 const any=Object.values(q.items).some(v=>+v>0),pid=esc(p.id);
 return `<div class="card qk" id="qk-${pid}">${swatch(p.ral)}<div>
  <div class="row between"><div class="ttl">${esc(pTitle(p))}</div><button class="gh sm qdet" data-act="newentry" data-id="${pid}">Detay ›</button></div>
  <div class="meta"><span class="tag k">${esc(p.ral)}</span>${micronTxt(p)?`<span class="tag y">${micronTxt(p)}</span>`:''}${pSub(p)?`<span class="tag">${esc(pSub(p))}</span>`:''}${p.date<today()?`<span class="tag">${trDate(p.date)}'den beri</span>`:''}</div>
  ${refStrip(p)}
  ${p.note?`<div class="sm" style="margin-top:6px">${esc(p.note)}</div>`:''}
  </div>
  <div class="qbody">
  <div class="qseg" data-s="1">${SCOPES.filter(([k])=>PICK_SCOPES.includes(k)).map(([k,n])=>`<button data-act="qscope" data-id="${pid}" data-v="${k}" class="${q.scope===k?'on':''}">${k==='tam'?'İki yüz / tamamı':'Tek yüz'}</button>`).join('')}</div>
  ${QROWS.map(([k,n])=>{const m=rowMat(p,k);if(!m)return '';const v=+q.items[k]||0,pn=m.name.toLocaleLowerCase('tr')===n.toLocaleLowerCase('tr')?'':m.name;return `<div class="step qs ${v?'has':''}" id="qst-${pid}-${k}"><div><b>${n}</b><small>${esc(m.unit)}</small></div>
   <button data-act="qdec" data-id="${pid}" data-k="${k}" aria-label="${n} azalt">−</button><div class="q" id="qq-${pid}-${k}">${QF.format(v)}</div><button data-act="qinc" data-id="${pid}" data-k="${k}" aria-label="${n} artır">+</button></div>`}).join('')}
  <div class="qph">${q.photos.map((ph,i)=>`<div class="qt"><img data-pid="${esc(ph)}" alt="Fotoğraf ${i+1}"><button data-act="qrmph" data-id="${pid}" data-i="${i}" aria-label="Fotoğrafı kaldır">×</button></div>`).join('')}
   ${q.photos.length<4?`<label class="qadd" for="qph-${pid}">${ic('cam')} ${q.photos.length?'+':'Foto (isteğe bağlı)'}</label><input id="qph-${pid}" data-qph="${pid}" type="file" accept="image/*" capture="environment" hidden>`:''}</div>
  <div class="qfoot2"><button type="button" class="qfin ${q.fin?'on':''}" data-act="qfin" data-id="${pid}" role="checkbox" aria-checked="${q.fin?'true':'false'}" aria-label="Boyası finallendi: iş tamamen bitti, listeden kalksın"><span class="bx">${q.fin?'✓':''}</span><span>Boyası finallendi</span></button>
  <button class="pri qsave ${any||q.fin?'':'dim'}" data-act="qsave" data-id="${pid}">Kaydet</button></div>
  </div></div>`;
}
function painterView(){
 const inf=Sync.info();
 if(inf.authFail||!ses.id)return topBar('Boya kayıt','',false)+`<div class="wrap"><div class="empty" style="margin-top:24px;font-size:17px">${inf.authFail?'<b style="color:var(--red)">Bu link geçersiz veya iptal edilmiş.</b><br>Yöneticinden yeni link iste.':!Sync.on()?'Bağlantı bilgisi eksik.<br>WhatsApp\'taki linke tekrar dokun.':inf.state==='hata'?`Bağlanılamadı: ${esc(inf.lastErr)}<br><button class="pri" data-act="syncnow" style="margin-top:14px">Tekrar dene</button>`:inf.pulledOnce?'<b>Bu link geçersiz.</b><br>Yöneticinden yeni link iste.':'Bilgilerin yükleniyor…'}</div></div>`;
 const me=ses.id,t=today();
 const list=rows('projects').filter(p=>(p.painter==='all'||p.painter===me)&&p.date<=t&&p.status!=='bitti').sort((a,b)=>b.date.localeCompare(a.date));
 const mineToday=rows('entries').filter(e=>e.painterId===me&&e.date===t).sort((a,b)=>b.time-a.time);
 return topBar('Merhaba, '+painterName(me),'',!isPainterDevice())+`<div class="wrap"><div class="row between" style="margin:12px 0 4px"><h2 style="margin:0">İşlerin · ${trDate(t)}</h2><button class="gh mineb" data-act="minelist">Gönderdiklerim${mineToday.length?` <span class="badge">${mineToday.length}</span>`:''}</button></div>
 ${list.map(p=>{const mine=entriesOf(p.id).filter(e=>e.painterId===me&&e.date===t);
  return quickCard(p,mine);}).join('')||'<div class="empty">Sana atanmış açık iş yok.<br>Yönetici proje girince burada görünecek.</div>'}
 <p class="mut sm">İki yüz mü tek yüz mü boyadığını seç → astar, ara kat, son kat ve tinerden kaç teneke kullandığını + / − ile gir → Kaydet. Fotoğraf isteğe bağlı.</p></div>`;
}

function entryCard(e,mode){
 const p=projOf(e.projectId)||{};const ph=(e.photos||[])[0];
 const canEdit=mode==='admin'||(e.status!=='onay'&&e.date===today());
 return `<div class="card">${ph?`<div class="sw" data-act="zoom" data-pid="${esc(ph)}" data-g="${esc((e.drive||{})[ph]||'')}" style="cursor:zoom-in"><img data-pid="${esc(ph)}" data-g="${esc((e.drive||{})[ph]||'')}" alt="Fotoğraf"></div>`:swatch(p.ral)}
 <div><div class="row between"><div class="ttl">${esc(p.id?pTitle(p):'Silinmiş proje')}</div>${mode==='admin'?`<span class="cost">${tl(entryCost(e))}</span>`:''}</div>
 <div class="meta"><span class="tag k">${esc(p.ral||'')}</span>${mode==='admin'?`<span class="tag">${esc(painterName(e.painterId))}</span>`:''}<span class="tag">${trDate(e.date)} ${hm(e.time)}</span>${(e.photos||[]).length>1?`<span class="tag">${e.photos.length} foto</span>`:''}</div>
 ${e.stage?`<div class="meta"><span class="tag y">${esc(e.stage)}${e.scope?' · '+scopeName(e.scope):''}</span></div>`:''}
 <div style="margin-top:6px">${esc(itemsText(e.items))}</div>${e.note?`<div class="sm mut">Not: ${esc(e.note)}</div>`:''}
 <div class="acts">${canEdit?`<button class="gh" data-act="editentry" data-id="${esc(e.id)}">Düzelt</button><button class="dng" data-act="dele" data-id="${esc(e.id)}">${armed==='e'+e.id?'Silmek için tekrar dokun':'Sil'}</button>`:''}</div></div></div>`;
}

/* ---------- MODALLAR ---------- */
function modalView(){
 const m=modal;let title='',body='',foot='';
 if(m.kind==='entry'){
  const d=m.d,p=projOf(d.projectId);if(!p)return'';const h=colorOf(p.ral);
  const allow=projMats(p);const order=mats().filter(x=>!allow||allow.includes(x.id)||+d.items[x.id]>0).sort(matSort);
  title=pTitle(p);
  body=`<div class="hero ${isLight(h)?'lt':''}" style="background:${h||'#888'}"><span class="sm">${esc(p.code||'')}${pSub(p)?' · '+esc(pSub(p)):''}</span><b>${esc(p.ral)}${micronTxt(p)?' · '+micronTxt(p):''}</b></div>
  ${p.note?`<div class="note">${esc(p.note)}</div>`:''}
  ${(p.refs||[]).length?`<div class="refs ${p.refs.length===1?'one':''}">${p.refs.map((r,i)=>`<div class="ph" data-act="zoom" data-pid="${esc(r)}" data-g="${esc((p.drive||{})[r]||'')}"><img data-pid="${esc(r)}" data-g="${esc((p.drive||{})[r]||'')}" alt="Boyanacak parça ${i+1}"></div>`).join('')}</div><p class="mut xs" style="margin-top:-4px">Boyanacak parça — büyütmek için dokun</p>`:''}
  ${ses.role==='admin'?`<label class="f">Boyacı<select data-f="painterId">${rows('painters').map(x=>`<option value="${esc(x.id)}" ${x.id===d.painterId?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>`:''}
  <div class="meta" style="margin-bottom:4px"><span class="mut sm" style="align-self:center">Durum:</span>${stageTags(p)}</div>
  <h3>1. Hangi aşamayı yaptın?</h3>
  <div class="chips" id="stagechips">${STAGES.filter(x=>PICK_STAGES.includes(x)||x===d.stage).map(x=>`<button data-act="setstage" data-v="${x}" class="${d.stage===x?'on':''}">${x}</button>`).join('')}</div>
  <div class="chips">${SCOPES.filter(([k])=>PICK_SCOPES.includes(k)||k===d.scope).map(([k,n])=>`<button data-act="setscope" data-v="${k}" class="${d.scope===k?'on':''}">${n} boyadım</button>`).join('')}</div>
  <h3>2. Fotoğraf ${d.photos.length?`(${d.photos.length}/4)`:''}</h3>
  <div class="photos">${d.photos.map((pid,i)=>`<div class="ph"><img data-pid="${esc(pid)}" data-g="${esc((d.drive||{})[pid]||'')}" alt="Fotoğraf ${i+1}"><button data-act="rmphoto" data-i="${i}">Kaldır</button><button type="button" class="mkb" data-act="markph" data-l="photos" data-i="${i}">✎ İşaretle</button></div>`).join('')}
  ${d.photos.length<4?`<label class="add ${d.photos.length?'':'big'}" for="ph" tabindex="0">${ic('cam')}${d.photos.length?'Bir foto daha':'Fotoğraf çekmek için dokun'}</label>`:''}</div>
  <input id="ph" type="file" accept="image/*" capture="environment" hidden>
  <h3>3. Kullanılan malzeme</h3>${allow?'<p class="mut sm" style="margin:-4px 0 0">Yöneticinin bu iş için seçtiği malzemeler</p>':''}
  ${order.map(x=>{const q=+d.items[x.id]||0;return `<div class="step ${q?'has':''}" id="st-${esc(x.id)}"><div><b>${esc(x.name)}</b><small>${esc(x.unit)} · adım ${QF.format(x.step||0.5)}</small></div>
   <button data-act="dec" data-k="${esc(x.id)}" aria-label="${esc(x.name)} azalt">−</button><div class="q" id="q-${esc(x.id)}">${QF.format(q)}</div><button data-act="inc" data-k="${esc(x.id)}" aria-label="${esc(x.name)} artır">+</button></div>`}).join('')}
  <label class="f">Not (isteğe bağlı)<input data-f="note" value="${esc(d.note)}" placeholder="Fire, rötuş, kat sayısı…"></label>
  ${p.status!=='bitti'?`<label class="chk finalbox"><input type="checkbox" data-f="finalize" ${d.finalize?'checked':''}> <span>Boyası finallendi<br><span class="sm mut" style="font-weight:400">İş tamamen bitti, proje listeden kalksın</span></span></label>`:''}`;
  foot=`<button class="pri" data-act="saveentry">${d.id?'Kaydet':'Gönder'}</button>`;
 }
 if(m.kind==='project'){
  const p=m.d;title=p.id?'Projeyi düzenle':'Yeni proje';
  body=`<form id="pf"><div class="grid2">
  <label class="f">Tarih<input type="date" name="date" value="${esc(p.date)}" required></label>
  <label class="f">Boyacı<select name="painter"><option value="all">Tüm boyacılar</option>${rows('painters').map(x=>`<option value="${esc(x.id)}" ${p.painter===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label></div>
  <label class="f">Proje / iş adı <span class="mut sm">(isteğe bağlı)</span><input name="name" value="${esc(p.name)}" placeholder="ör. Çelik kiriş — 12 adet"></label>
  <label class="f">Firma / müşteri <span class="mut sm">(isteğe bağlı)</span><input name="customer" value="${esc(p.customer)}" autocomplete="off" autocapitalize="characters" placeholder="Yazmaya başla, öneriden seç"></label>
  <div class="csug" id="csug">${custSugHtml(p.customer)}</div>
  <div class="grid2">  <label class="f">Renk kodu *<input name="ral" required list="rals" value="${esc(p.ral)}" placeholder="RAL 7016"></label>

  <label class="f">Boya kalınlığı (mikron)<select name="micronSel"><option value="yok" ${p.micronSel==='yok'?'selected':''}>Mikron yok</option>${MICRONS.map(x=>`<option value="${x}" ${String(p.micronSel)===String(x)?'selected':''}>${x} µm</option>`).join('')}<option value="diger" ${p.micronSel==='diger'?'selected':''}>Diğer…</option></select></label>
  ${p.micronSel==='diger'?`<label class="f">Mikron değeri<input name="micronVal" inputmode="numeric" value="${esc(p.micronVal||'')}" placeholder="ör. 180"></label>`:''}
  <label class="f">Durum<select name="status"><option value="acik" ${p.status!=='bitti'?'selected':''}>Açık</option><option value="bitti" ${p.status==='bitti'?'selected':''}>Bitti</option></select></label></div>
  <label class="f">Boyacıya not<input name="note" value="${esc(p.note)}"></label>
  <h3>Boya sistemi</h3><p class="mut sm" style="margin:0 0 6px">Her kat için kullanılacak boyayı seç. Kullanılmayan kata "Yok" de. Boyacı sadece bunları görür.</p>
  ${SYS.map(([k,f])=>`<label class="f sysrow"><span>${k}</span><select name="${f}"><option value="">— Yok —</option>${paintMats(k).map(x=>`<option value="${esc(x.id)}" ${p[f]===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>`).join('')}
  <h3>Ek malzemeler</h3>
  <div class="chips">${mats().filter(x=>matRank(x)>=3).map(x=>`<button type="button" data-act="pmat" data-k="${esc(x.id)}" class="${(p.mats||[]).includes(x.id)?'on':''}">${(p.mats||[]).includes(x.id)?'✓ ':''}${esc(x.name)}</button>`).join('')||'<span class="mut sm">Tiner gibi ek malzeme tanımlı değil.</span>'}</div>
  <h3>Boyanacak parçanın fotoğrafı ${(p.refs||[]).length?`(${p.refs.length}/4)`:''}</h3>
  <div class="photos">${(p.refs||[]).map((pid,i)=>`<div class="ph"><img data-pid="${esc(pid)}" data-g="${esc((p.drive||{})[pid]||'')}" alt="Parça fotoğrafı ${i+1}"><button type="button" data-act="rmref" data-i="${i}">Kaldır</button><button type="button" class="mkb" data-act="markph" data-l="refs" data-i="${i}">✎ İşaretle</button></div>`).join('')}
  ${(p.refs||[]).length<4?`<label class="add ${(p.refs||[]).length?'':'big'}" for="pph" tabindex="0" style="${(p.refs||[]).length?'':'min-height:150px'}">${ic('cam')}${(p.refs||[]).length?'Bir foto daha':'Parça fotoğrafı ekle (çek veya galeriden seç)'}</label>`:''}</div>
  <input id="pph" type="file" accept="image/*" hidden multiple>

  <datalist id="rals">${Object.keys(RAL).map(k=>`<option value="RAL ${k}">`).join('')}</datalist>
  ${p.code?`<p class="mut sm">Proje kodu: <b>${esc(p.code)}</b> — sevkiyat kaydına bu kod yazılınca iki program eşleşir.</p>`:''}
  <button id="pfsub" hidden></button></form>`;
  foot=`<button class="pri" data-act="submitpf">${p.id?'Kaydet':'Projeyi ekle'}</button>`;
 }
 if(m.kind==='purchase'){
  const p=m.d;title=p.kind==='sayim'?'Sayım düzeltmesi':'Malzeme alışı';
  body=`<form id="buyf"><div class="grid2"><label class="f">Tarih<input type="date" name="date" value="${esc(p.date)}" required></label>
  <label class="f">Malzeme<select name="matId">${mats().map(x=>`<option value="${esc(x.id)}" ${p.matId===x.id?'selected':''}>${esc(x.name)} (${esc(x.unit)})</option>`).join('')}</select></label>
  ${p.kind==='sayim'?`<label class="f">Sayılan gerçek stok<input name="count" inputmode="decimal" required></label>`:`<label class="f">Miktar<input name="qty" inputmode="decimal" required value="${p.qty||''}"></label>
  <label class="f">Birim fiyat (₺, KDV hariç)<input name="price" inputmode="decimal" required value="${p.price||''}"></label>
  <label class="f">Tedarikçi<input name="supplier" list="sups" value="${esc(p.supplier)}"></label>`}
  <label class="f">Not<input name="note" value="${esc(p.note)}"></label></div>
  <datalist id="sups">${[...new Set(rows('purchases').map(x=>x.supplier).filter(Boolean))].map(c=>`<option value="${esc(c)}">`).join('')}</datalist>
  ${p.kind==='sayim'?'<p class="mut sm">Sistem stoku ile sayım farkı otomatik düzeltme kaydı olarak girilir.</p>':'<p class="mut sm">Alış girilince malzemenin birim fiyatı, eldeki stokla ağırlıklı ortalama alınarak güncellenir.</p>'}
  <button hidden></button></form>`;
  foot=`<button class="pri" data-act="submitbuy">Kaydet</button>`;
 }
 if(m.kind==='material'){
  const x=m.d;title=x.id?'Malzemeyi düzenle':'Yeni malzeme';
  body=`<form id="matf"><label class="f">Malzeme adı *<input name="name" required value="${esc(x.name)}" placeholder="ör. Epoksi astar gri"></label><div class="grid2">
  <label class="f">Birim<select name="unit">${['teneke','kg','lt','kutu','set','adet'].map(u=>`<option ${x.unit===u?'selected':''}>${u}</option>`).join('')}</select></label>
  <label class="f">Boyacı + / − adımı<select name="step">${[0.25,0.5,1,5].map(u=>`<option value="${u}" ${+x.step===u?'selected':''}>${QF.format(u)}</option>`).join('')}</select></label>
  <label class="f">Birim fiyat (₺, KDV hariç)<input name="price" inputmode="decimal" value="${x.price??''}"></label>
  <label class="f">Kritik stok seviyesi<input name="min" inputmode="decimal" value="${x.min??''}"></label></div><button hidden></button></form>`;
  foot=`<button class="pri" data-act="submitmat">Kaydet</button>`;
 }
 if(m.kind==='pview'){
  const p=projOf(m.id);if(!p){modal=null;return ''}
  const en=entriesOf(p.id).sort((a,b)=>b.time-a.time),hx=colorOf(p.ral),c=en.reduce((s,e)=>s+entryCost(e),0);
  title=pTitle(p);
  body=`<div class="hero ${isLight(hx)?'lt':''}" style="background:${hx||'#888'}"><span class="sm">${[p.code,trDate(p.date),pSub(p)].filter(Boolean).map(esc).join(' · ')}</span><b>${esc(p.ral)}${micronTxt(p)?' · '+micronTxt(p):''}</b>${p.status==='bitti'?'<span class="sm">Finallendi</span>':''}</div>
  ${(p.refs||[]).length?`<div class="refs ${p.refs.length===1?'one':''}">${p.refs.map((r,i)=>`<div class="ph" data-act="zoom" data-pid="${esc(r)}" data-g="${esc((p.drive||{})[r]||'')}"><img data-pid="${esc(r)}" data-g="${esc((p.drive||{})[r]||'')}" alt="Parça fotoğrafı ${i+1}"></div>`).join('')}</div><p class="mut xs" style="margin:-4px 0 8px">Büyütmek için fotoğrafa dokun</p>`:''}
  <div class="kv"><span>Boyacı</span><b>${esc(painterName(p.painter))}</b></div>
  ${(p.mats||[]).length?`<div class="kv"><span>Kullanılacak malzeme</span><b>${(projMats(p)||[]).map(id=>esc(matOf(id)?.name||'')).filter(Boolean).join(', ')}</b></div>`:''}
  ${p.note?`<div class="note" style="margin:10px 0">${esc(p.note)}</div>`:''}
  <h3 style="margin:16px 0 6px">Kullanılan boya${c?` · <span class="cost">${tl(c)}</span>`:''}</h3>${useBlock(p)}
  <h3 style="margin:18px 0 6px">Kayıtlar (${en.length})</h3>${en.map(e=>entryCard(e,'admin')).join('')||'<div class="empty">Henüz kayıt yok.</div>'}`;
  foot=`<div class="fbtns"><button class="gh" data-act="editproj" data-id="${esc(p.id)}">Düzenle</button><button class="pri" data-act="adminentry" data-id="${esc(p.id)}">+ Boya kaydı ekle</button></div>`;
 }
 if(m.kind==='mine'){
  const t=today(),list=rows('entries').filter(e=>e.painterId===ses.id&&e.date===t).sort((a,b)=>b.time-a.time);
  title='Bugün gönderdiklerim';
  body=list.map(e=>entryCard(e,'painter')).join('')||'<div class="empty">Bugün henüz kayıt göndermedin.</div>';
  foot=`<button class="pri" data-act="close">Kapat</button>`;
 }
 if(m.kind==='painter'){
  const x=m.d;title=x.id?'Boyacının adını düzenle':'Yeni boyacı';
  body=`<form id="paf"><label class="f">Ad soyad *<input name="name" required value="${esc(x.name)}"></label>
<button hidden></button></form>`;
  foot=`<button class="pri" data-act="submitpa">Kaydet</button>`;
 }
 if(m.kind==='wa'){const v=waView();title=v.title;body=v.body;foot=v.foot}
 return `<div class="modal" role="dialog" aria-label="${esc(title)}"><div class="mbar"><button data-act="close">← Geri</button><b>${esc(title)}</b></div>
 ${armed==='close'?`<div class="warnbar">Kaydetme basılmadı!<span style="flex:1"></span><button data-act="forceclose" class="gh">Kaydetmeden çık</button><button data-act="unarm">Geri dön</button></div>`:''}
 <div class="wrap">${body}</div><div class="foot">${foot}</div></div>`;
}
const MICRONS=[30,40,50,60,70,80,100,120,150,200,250,300];
const micronTxt=p=>+p.micron>0?QF.format(+p.micron)+' µm':'';
function suggestMats(type){return mats().filter(m=>rel(type,'Astar',m.id)>0||rel(type,'Son kat',m.id)>0).map(m=>m.id)}
const projMats=p=>(p&&Array.isArray(p.mats)&&p.mats.length)?p.mats:null;
/* firma önerileri: sevkiyat programındaki firmalar (çok kullanılan önce) + bu programdaki müşteriler */
function custAll(){let s=[];try{s=(JSON.parse(lsGet('ykb-bm-cust')||'null')||{}).list||[]}catch(e){}
 const seen=new Set(),out=[];const add=n=>{n=String(n||'').trim();const k=n.toLocaleUpperCase('tr');if(n&&!seen.has(k)){seen.add(k);out.push(n)}};
 rows('projects').slice().sort((a,b)=>(b.date||'').localeCompare(a.date||'')).forEach(p=>add(p.customer));s.forEach(x=>add(x.name));return out}
function custSug(v){const q=String(v||'').trim().toLocaleLowerCase('tr');const all=custAll();
 if(q&&all.some(n=>n.toLocaleLowerCase('tr')===q))return [];
 const l=q?all.filter(n=>n.toLocaleLowerCase('tr').includes(q)).sort((a,b)=>(b.toLocaleLowerCase('tr').startsWith(q)?1:0)-(a.toLocaleLowerCase('tr').startsWith(q)?1:0)):all;return l.slice(0,q?8:10)}
function custSugHtml(v){const l=custSug(v);return l.length?`<span class="mut xs">${String(v||'').trim()?'Öneriler:':'Sık kullanılan firmalar:'}</span>`+l.map(n=>`<button type="button" data-act="pickcust" data-v="${esc(n)}">${esc(n)}</button>`).join(''):''}
function paintCust(){const el=document.getElementById('csug'),i=document.querySelector('#pf input[name=customer]');if(el&&i)el.innerHTML=custSugHtml(i.value)}
function refStrip(p){const r=p.refs||[];if(!r.length)return '';return `<div class="rstrip">${r.map((x,i)=>{const g=esc((p.drive||{})[x]||'');return `<div class="rt" data-act="zoom" data-pid="${esc(x)}" data-g="${g}" role="button" aria-label="Parça fotoğrafı ${i+1} büyüt"><img data-pid="${esc(x)}" data-g="${g}" alt="Parça fotoğrafı ${i+1}"></div>`}).join('')}</div>`}
function projThumb(p,sz){const r=(p.refs||[])[0];if(!r)return swatch(p.ral,sz);const z=sz?`width:${sz}px;height:${sz}px;`:'';const h=colorOf(p.ral);return `<div class="sw" data-act="zoom" data-pid="${esc(r)}" data-g="${esc((p.drive||{})[r]||'')}" style="${z}cursor:zoom-in"><img data-pid="${esc(r)}" data-g="${esc((p.drive||{})[r]||'')}" alt="Parça fotoğrafı"><i class="chipc" style="background:${h||'#999'}"></i></div>`}
function matTags(p){const l=projMats(p);return l?l.map(id=>matOf(id)).filter(Boolean).map(m=>`<span class="tag">${esc(m.name)}</span>`).join(''):''}
function rel(type,stage,k){const paint=type==='Epoksi'?'epoksi':type==='Poliüretan'?'pu':type==='Antipas'?'antipas':'sonkat';const map={'Astar':['astar','tiner'],'Antipas':['antipas','tiner'],'Ara kat':[paint,'tiner'],'Son kat':[paint,'tiner'],'Rötuş':[paint,'tiner']};const l=(type==='Antipas'&&stage==='Astar'?map['Antipas']:map[stage])||[paint,'astar','tiner'];const i=l.indexOf(k);return i<0?0:10-i}

function confirmView(){
 const c=confirmBox,p=projOf(c.pid);if(!p){confirmBox=null;return''}
 const miss=missingStages(p,c.fromEntry?modal?.d:c.quick&&c.ds?c.ds[c.ds.length-1]:null);
 return `<div class="cover" role="alertdialog" aria-label="Boyası finallendi onayı"><div class="cbox">${swatch(p.ral,56)}
 <h2 style="margin:12px 0 6px">${esc(pTitle(p))} — boyası bitti, emin misin?</h2>
 <p>Onaylarsan proje <b>bütün boyacıların listesinden kalkar</b>, bir daha kayıt girilemez. Yönetici gerekirse tekrar açabilir.</p>
 ${miss.length?`<div class="note" style="border-color:var(--red)"><b style="color:var(--red)">Dikkat:</b> ${miss.map(esc).join(', ')} aşaması tamamlanmış görünmüyor.</div>`:''}
 <button class="pri w100" data-act="confirmyes">Evet, boyası finallendi</button>
 <button class="gh w100" style="margin-top:8px" data-act="confirmno">Hayır, geri dön</button></div></div>`;
}
