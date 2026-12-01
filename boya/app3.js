/* ---------- YÖNETİCİ ---------- */
const MAIN=[['ozet','Özet'],['proje','Projeler'],['kayit','Kayıtlar'],['maliyet','Maliyet'],['daha','Daha']];
function adminView(){
 const sub=['stok','hesap','ayar','boyaci'].includes(tab)?'daha':tab;const pc=pendingCount();
 const body={ozet:ozetTab,proje:projeTab,kayit:kayitTab,maliyet:maliyetTab,daha:dahaTab,boyaci:boyaciTab,stok:stokTab,hesap:hesapTab,ayar:ayarTab}[tab]();
 return topBar('Yönetici paneli')+(S.sample?`<div class="wrap" style="padding-bottom:0"><div class="note">Şu an <b>örnek veriler</b> görüyorsunuz. Gerçek kullanıma geçmek için Daha → Ayarlar → “Örnek verileri temizle”.</div></div>`:'')+`<div class="wrap">${body}</div>
 <nav class="bot">${MAIN.map(([k,n])=>`<button data-act="tab" data-v="${k}" class="${sub===k?'on':''}">${ic(k)}${n}${k==='kayit'&&pc?`<span class="badge">${pc}</span>`:''}</button>`).join('')}</nav>`;
}
const periodChips=(extra='')=>`<div class="chips">${[['bugun','Bugün'],['hafta','Son 7 gün'],['ay','Bu ay'],['gecenay','Geçen ay'],['tumu','Tümü'],['ozel','Tarih seç']].map(([k,n])=>`<button data-act="period" data-v="${k}" class="${period===k?'on':''}">${n}</button>`).join('')}</div>${period==='ozel'?`<div class="grid2"><label class="f">Başlangıç<input type="date" id="cfrom" value="${esc(cFrom)}"></label><label class="f">Bitiş<input type="date" id="cto" value="${esc(cTo)}"></label></div>`:''}${extra}`;

function ozetTab(){
 const t=today(),en=rows('entries').filter(e=>e.date===t);
 const open=rows('projects').filter(p=>p.status!=='bitti'&&p.date<=t);
 const waitP=open.filter(p=>!entriesOf(p.id).some(e=>e.date===t));
 const low=mats().filter(isLow);
 const pc=pendingCount();
 return `${!lsGet(AKEY)&&!S.sample?`<div class="note" style="margin-top:16px"><b>Buluta bağlı değil.</b> Boyacı kayıtlarının size düşmesi için bir kez bağlanın.<br><button class="blk" data-act="quickconnect" style="margin-top:8px">Buluta bağlan</button></div>`:''}<h2>Bugün · ${trDate(t)}</h2>
 <div class="kpis"><div class="kpi big"><span class="mut sm">Bugünkü boya maliyeti</span><b>${tl(en.reduce((s,e)=>s+entryCost(e),0))}</b></div>
 <div class="kpi tap" data-act="tab" data-v="proje"><span class="mut sm">Açık proje</span><b>${open.length}</b></div>
 <div class="kpi tap" data-act="tab" data-v="kayit"><span class="mut sm">Onay bekleyen</span><b>${pc}</b></div></div>
 <button class="pri w100" data-act="newproj">+ Bugün için proje ekle</button>
 ${low.length?`<h3>Kritik stok</h3><div class="list">${low.map(m=>`<button class="li" data-act="tab" data-v="stok"><span class="g"><b>${esc(m.name)}</b><br><span class="sm mut">Kalan ${QF.format(stockOf(m.id))} ${esc(m.unit)} · kritik ${QF.format(m.min)}</span></span><span class="tag red">Sipariş ver</span></button>`).join('')}</div>`:''}
 ${(()=>{const fin=rows('projects').filter(p=>p.finalAt&&ds(new Date(p.finalAt))===t);return fin.length?`<h3>Bugün finallenen işler (${fin.length})</h3><div class="list">${fin.map(p=>`<div class="li">${swatch(p.ral,40)}<span class="g"><b>${esc(p.name)}</b><br><span class="sm mut">${esc(p.finalBy==='admin'?'Yönetici':painterName(p.finalBy))} · ${hm(p.finalAt)} · ${tl(projCost(p.id))}</span></span></div>`).join('')}</div>`:''})()}
 ${waitP.length?`<h3>Bugün kaydı gelmeyen açık işler (${waitP.length})</h3><div class="list">${waitP.map(p=>`<div class="li">${swatch(p.ral,40)}<span class="g"><b>${esc(p.name)}</b><br><span class="sm mut">${esc(p.ral)} · ${esc(painterName(p.painter))}</span></span></div>`).join('')}</div>`:''}
 <h3>Bugün gelen kayıtlar (${en.length})</h3>${en.sort((a,b)=>b.time-a.time).map(e=>entryCard(e,'admin')).join('')||'<div class="empty">Bugün henüz kayıt gelmedi.</div>'}`;
}

function projeTab(){
 const q=pSearch.toLocaleLowerCase('tr');
 let list=rows('projects').filter(p=>pFilter==='tumu'||(pFilter==='bitti'?p.status==='bitti':p.status!=='bitti'));
 if(q)list=list.filter(p=>[p.name,p.customer,p.ral,p.code,p.type].join(' ').toLocaleLowerCase('tr').includes(q));
 list.sort((a,b)=>b.date.localeCompare(a.date)||(b.code||'').localeCompare(a.code||''));
 return `<div class="row between" style="margin-top:16px"><h2 style="margin:0">Projeler</h2><button class="pri" data-act="newproj">+ Yeni proje</button></div>
 <div class="chips">${[['acik','Açık'],['bitti','Biten'],['tumu','Tümü']].map(([k,n])=>`<button data-act="pf" data-v="${k}" class="${pFilter===k?'on':''}">${n}</button>`).join('')}</div>
 <input id="psearch" type="search" placeholder="Ara: proje, müşteri, RAL, kod…" value="${esc(pSearch)}" aria-label="Proje ara">
 <div id="plist">${projList(list)}</div>`;
}
function projList(list){
 return list.map(p=>{const en=entriesOf(p.id),c=en.reduce((s,e)=>s+entryCost(e),0),k=+p.price>0&&c>0?(p.price-c)/p.price*100:null;
  return `<div class="card ${p.status==='bitti'?'done':''}">${projThumb(p)}<div><div class="row between"><div class="ttl">${esc(p.name)}</div>${c?`<span class="cost">${tl(c)}</span>`:''}</div>
  <div class="meta"><span class="tag">${esc(p.code||'')}</span><span class="tag k">${esc(p.ral)}</span><span class="tag">${esc(p.type)}</span>${p.customer?`<span class="tag">${esc(p.customer)}</span>`:''}<span class="tag">${esc(painterName(p.painter))}</span><span class="tag">${trDate(p.date)}</span>${p.area?`<span class="tag">${QF.format(p.area)} m²</span>`:''}${p.kg?`<span class="tag">${QF.format(p.kg)} kg</span>`:''}</div>
  ${projMats(p)?`<div class="meta"><span class="mut xs" style="align-self:center">Malzeme:</span>${matTags(p)}</div>`:''}
  <div class="meta">${stageTags(p)}</div>
  <div class="meta">${p.status==='bitti'?`<span class="tag ok">Finallendi${p.finalBy?' · '+esc(p.finalBy==='admin'?'yönetici':painterName(p.finalBy)):''}${p.finalAt?' · '+trDate(ds(new Date(p.finalAt))):''}</span>`:en.length?`<span class="tag y">${en.length} kayıt</span>`:'<span class="tag">Kayıt yok</span>'}${p.area&&c?`<span class="tag">${tl2(c/p.area)}/m²</span>`:''}${k!==null?`<span class="tag ${k<0?'red':'ok'}">Boya sonrası kalan %${QF.format(Math.round(k))}</span>`:''}</div>
  <div class="acts"><button class="gh" data-act="editproj" data-id="${esc(p.id)}">Düzenle</button>${en.length?`<button class="gh" data-act="seeproj" data-id="${esc(p.id)}">Kayıtlar</button>`:''}<button class="gh" data-act="adminentry" data-id="${esc(p.id)}">+ Kayıt</button><button class="gh" data-act="toggleproj" data-id="${esc(p.id)}">${p.status==='bitti'?'Tekrar aç':'Boyası finallendi'}</button><button class="dng" data-act="delp" data-id="${esc(p.id)}">${armed==='p'+p.id?'Kayıtlarıyla silinsin mi? Tekrar dokun':'Sil'}</button></div></div></div>`}).join('')||'<div class="empty">Bu filtrede proje yok.</div>';
}

function kayitTab(){
 let en=rows('entries');const fp=eProj&&projOf(eProj);
 if(fp)en=en.filter(e=>e.projectId===eProj);else{if(eFilter==='bekliyor')en=en.filter(e=>e.status!=='onay');else en=en.filter(e=>inRange(e.date))}
 en.sort((a,b)=>b.time-a.time);
 const pc=pendingCount();
 return `<div class="row between" style="margin-top:16px"><h2 style="margin:0">Gelen kayıtlar</h2>${!fp&&eFilter==='bekliyor'&&pc?`<button class="blk" data-act="approveall">Tümünü onayla (${pc})</button>`:''}</div>
 ${fp?`<div class="row" style="margin:10px 0"><span class="tag k">${esc(fp.code||'')} ${esc(fp.name)}</span><button class="gh" data-act="clearep">Filtreyi kaldır</button></div>`:`<div class="chips"><button data-act="ef" data-v="bekliyor" class="${eFilter==='bekliyor'?'on':''}">Onay bekleyen (${pc})</button><button data-act="ef" data-v="donem" class="${eFilter==='donem'?'on':''}">Döneme göre</button></div>${eFilter==='donem'?periodChips():''}`}
 ${en.map(e=>entryCard(e,'admin')).join('')||`<div class="empty">${eFilter==='bekliyor'&&!fp?'Onay bekleyen kayıt yok.':'Bu dönemde kayıt yok.'}</div>`}`;
}

