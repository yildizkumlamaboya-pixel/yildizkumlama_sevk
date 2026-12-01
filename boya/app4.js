function costData(){
 const en=rows('entries').filter(e=>inRange(e.date));
 const total=en.reduce((s,e)=>s+entryCost(e),0);
 const byMat=mats().map(m=>{let q=0,c=0;en.forEach(e=>{const x=+(e.items||{})[m.id]||0;q+=x;c+=x*priceIn(e,m.id)});return{n:m.name,u:m.unit,q,c}}).filter(x=>x.q>0).sort((a,b)=>b.c-a.c);
 const group=(keyFn,nameFn)=>{const g={};en.forEach(e=>{const k=keyFn(e);if(k==null)return;g[k]=g[k]||{n:nameFn(k,e),k:0,c:0};g[k].k++;g[k].c+=entryCost(e)});return Object.values(g).sort((a,b)=>b.c-a.c)};
 const byP=group(e=>e.painterId,k=>painterName(k));
 const byS=group(e=>e.stage||'(aşama girilmemiş)',k=>k);
 const byC=group(e=>projOf(e.projectId)?.customer||'(müşterisiz)',k=>k);
 const pids=[...new Set(en.map(e=>e.projectId))];
 const prow=pids.map(id=>{const p=projOf(id)||{id,name:'Silinmiş',ral:'',type:'',customer:''};const l=en.filter(e=>e.projectId===id);const c=l.reduce((s,e)=>s+entryCost(e),0);const it={};l.forEach(e=>Object.keys(e.items||{}).forEach(k=>it[k]=(it[k]||0)+(+e.items[k]||0)));const all=projCost(id);return{p,c,it,k:l.length,all,m2:+p.area>0?all/p.area:null,kar:+p.price>0?p.price-all:null}}).sort((a,b)=>b.c-a.c);
 const byType={};prow.forEach(r=>{if(r.p.status!=='bitti'||!(+r.p.area>0))return;const t=r.p.type;byType[t]=byType[t]||{n:t,c:0,a:0,k:0};byType[t].c+=r.all;byType[t].a+=+r.p.area;byType[t].k++});
 const withA=prow.filter(r=>r.m2!==null&&r.p.status==='bitti');
 const avgM2=withA.length?withA.reduce((s,r)=>s+r.all,0)/withA.reduce((s,r)=>s+(+r.p.area),0):null;
 const sales=prow.filter(r=>r.kar!==null&&r.p.status==='bitti');
 return{en,total,byMat,byP,byS,byC,prow,byType:Object.values(byType),avgM2,sales};
}
function bars(list,lab,red){const max=list[0]?.c||0;return `<div class="bars">${list.map(x=>`<div class="bar"><div class="l"><span>${lab(x)}</span><b class="cost">${tl(x.c)}</b></div><div class="t"><i class="${red&&red(x)?'red':''}" style="width:${max?Math.max(2,x.c/max*100):0}%"></i></div></div>`).join('')}</div>`}
function maliyetTab(){
 const d=costData();const r=range();
 const sP=d.sales.reduce((s,x)=>s+(+x.p.price),0),sC=d.sales.reduce((s,x)=>s+x.all,0);
 return `<h2>Maliyet analizi</h2>${periodChips()}
 <p class="mut sm">${period==='tumu'?'Tüm kayıtlar':trDate(r[0])+' – '+trDate(r[1])} · boyacıların kayıt tarihine göre</p>
 <div class="kpis"><div class="kpi big"><span class="mut sm">Toplam boya maliyeti</span><b>${tl(d.total)}</b></div>
 <div class="kpi"><span class="mut sm">Proje / kayıt</span><b>${d.prow.length} / ${d.en.length}</b></div>
 <div class="kpi"><span class="mut sm">Ortalama ₺/m² (biten işler)</span><b>${d.avgM2===null?'—':tl2(d.avgM2)}</b></div>
 ${sP?`<div class="kpi"><span class="mut sm">Satışın boyaya giden payı</span><b>%${QF.format(Math.round(sC/sP*100))}</b></div>`:''}</div>
 ${d.byMat.length?`<h3>Malzemeye göre</h3>${bars(d.byMat,x=>`${esc(x.n)} <span class="mut sm">${QF.format(x.q)} ${esc(x.u)}</span>`)}`:''}
 ${d.byType.length?`<h3>Boya tipine göre m² maliyeti</h3><table class="stack"><thead><tr><th>Boya tipi</th><th class="n">Proje</th><th class="n">Toplam m²</th><th class="n">₺/m²</th></tr></thead><tbody>${d.byType.map(t=>`<tr><td><b>${esc(t.n)}</b></td><td class="n">${t.k}</td><td class="n">${QF.format(t.a)}</td><td class="n"><b>${tl2(t.c/t.a)}</b></td></tr>`).join('')}</tbody></table>`:''}
 ${d.byS.length?`<h3>Aşamaya göre</h3>${bars(d.byS,x=>`${esc(x.n)} <span class="mut sm">${x.k} kayıt</span>`)}`:''}
 ${d.byP.length?`<h3>Boyacıya göre</h3>${bars(d.byP,x=>`${esc(x.n)} <span class="mut sm">${x.k} kayıt</span>`)}`:''}
 ${d.byC.length?`<h3>Müşteriye göre</h3>${bars(d.byC,x=>`${esc(x.n)} <span class="mut sm">${x.k} kayıt</span>`)}`:''}
 <h3>Proje bazında</h3>
 ${d.prow.length?`<table class="stack"><thead><tr><th>Proje</th><th>Renk / tip</th><th>Malzeme (dönem)</th><th class="n">Dönem maliyeti</th><th class="n">₺/m²</th><th class="n">Satış − boya</th></tr></thead><tbody>
 ${d.prow.map(r=>`<tr><td><b>${esc(r.p.name)}</b><br><span class="mut">${esc(r.p.code||'')} ${esc(r.p.customer||'')}</span></td><td>${esc(r.p.ral)}<br><span class="mut">${esc(r.p.type)}</span></td><td>${esc(itemsText(r.it))}</td><td class="n"><b>${tl(r.c)}</b></td><td class="n">${r.m2===null?'—':tl2(r.m2)}</td><td class="n">${r.kar===null?'—':`<span style="color:${r.kar<0?'var(--red)':'var(--ok)'}">${tl(r.kar)}</span>`}</td></tr>`).join('')}
 </tbody></table><p class="mut xs">₺/m² ve “satış − boya” projenin tüm kayıtlarıyla hesaplanır; işçilik, kumlama ve genel gider dahil değildir.</p>`:'<div class="empty">Bu dönemde kayıt yok.</div>'}
 <div class="row" style="margin-top:14px"><button class="gh" data-act="csv">Tabloyu kopyala (Excel'e yapıştır)</button></div><div id="csvbox"></div>`;
}
function csvText(){
 const d=costData();const ms=mats();const h=['Kod','Proje','Müşteri','Renk','Boya tipi','m²','Durum',...ms.map(m=>m.name+' ('+m.unit+')'),'Dönem maliyeti TL','Toplam maliyet TL','TL/m²','Satış TL','Satış-boya TL'];
 const q=v=>{const s=String(v??'');return /[\t\n"]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
 return [h,...d.prow.map(r=>[r.p.code,r.p.name,r.p.customer,r.p.ral,r.p.type,r.p.area||'',r.p.status==='bitti'?'Bitti':'Açık',...ms.map(m=>r.it[m.id]?QF.format(r.it[m.id]):''),Math.round(r.c),Math.round(r.all),r.m2===null?'':QF.format(r.m2),r.p.price||'',r.kar===null?'':Math.round(r.kar)])].map(l=>l.map(q).join('\t')).join('\n');
}

function dahaTab(){
 const low=mats().filter(isLow).length;
 return `<h2>Daha</h2><div class="list menu">
 <button class="li" data-act="tab" data-v="boyaci">${ic('kayit')}<span class="g">Boyacılar ve linkler<br><span class="sm mut" style="font-weight:400">İsim yaz → link oluştur → WhatsApp'tan gönder</span></span>${ic('chev')}</button>
 <button class="li" data-act="xlsx">${ic('maliyet')}<span class="g">Excel'e aktar (.xlsx)<br><span class="sm mut" style="font-weight:400">Projeler, kayıtlar, boyacılar, malzemeler, alışlar — ayrı sayfalarda</span></span>${ic('chev')}</button>
 <button class="li" data-act="tab" data-v="stok">${ic('stok')}<span class="g">Boya stoku${low?` <span class="tag red">${low} kritik</span>`:''}<br><span class="sm mut" style="font-weight:400">Alış, sayım, eldeki stok ve değeri</span></span>${ic('chev')}</button>
 <button class="li" data-act="tab" data-v="hesap">${ic('hesap')}<span class="g">Teklif için boya hesabı<br><span class="sm mut" style="font-weight:400">Geçmiş işlere göre tahmini boya maliyeti</span></span>${ic('chev')}</button>
 <button class="li" data-act="tab" data-v="ayar">${ic('ayar')}<span class="g">Ayarlar<br><span class="sm mut" style="font-weight:400">Malzemeler, PIN, bulut bağlantısı, yedek</span></span>${ic('chev')}</button></div>`;
}

function stokTab(){
 const ms=mats();const val=ms.reduce((s,m)=>s+Math.max(0,stockOf(m.id))*(+m.price||0),0);
 const buys=rows('purchases').slice().sort((a,b)=>b.date.localeCompare(a.date)||b.updatedAt-a.updatedAt).slice(0,40);
 return `<div class="row between" style="margin-top:16px"><h2 style="margin:0">Boya stoku</h2><div class="row"><button class="gh" data-act="newcount">Sayım</button><button class="pri" data-act="newbuy">+ Alış</button></div></div>
 <div class="kpis"><div class="kpi big"><span class="mut sm">Depodaki boya değeri</span><b>${tl(val)}</b></div></div>
 <div class="bars">${ms.map(m=>{const s=stockOf(m.id),low=isLow(m),mx=Math.max(+m.min*3,s,1);return `<div class="bar"><div class="l"><span><b>${esc(m.name)}</b> <span class="mut sm">${tl(m.price)}/${esc(m.unit)}</span></span><b class="cost" style="${low?'color:var(--red)':''}">${QF.format(s)} ${esc(m.unit)}</b></div><div class="t"><i class="${low?'red':''}" style="width:${Math.max(0,Math.min(100,s/mx*100))}%"></i></div>${low?`<div class="xs" style="color:var(--red);font-weight:700;margin-top:3px">Kritik seviye ${QF.format(m.min)} — sipariş zamanı</div>`:''}</div>`}).join('')}</div>
 <p class="mut xs">Stok = alışlar − boyacıların girdiği kullanım (± sayım düzeltmeleri). Kritik uyarısı, malzemenin ilk alışı girildikten sonra başlar.</p>
 <h3>Son hareketler</h3>
 ${buys.length?`<table class="stack"><thead><tr><th>Tarih</th><th>Malzeme</th><th class="n">Miktar</th><th class="n">Birim fiyat</th><th>Tedarikçi</th><th></th></tr></thead><tbody>${buys.map(b=>{const m=matOf(b.matId);return `<tr><td>${trDate(b.date)}</td><td><b>${esc(m?.name||'?')}</b>${b.kind==='sayim'?' <span class="tag">sayım</span>':''}${b.note?`<br><span class="mut">${esc(b.note)}</span>`:''}</td><td class="n">${(+b.qty>0?'+':'')+QF.format(b.qty)} ${esc(m?.unit||'')}</td><td class="n">${b.kind==='sayim'?'—':tl(b.price)}</td><td>${esc(b.supplier||'')}</td><td><button class="dng" data-act="delbuy" data-id="${esc(b.id)}">${armed==='b'+b.id?'Emin misin?':'Sil'}</button></td></tr>`}).join('')}</tbody></table>`:'<div class="empty">Henüz alış girilmedi. “+ Alış” ile depoya giren boyayı girin.</div>'}`;
}

function hesapTab(){
 const fin=rows('projects').filter(p=>p.status==='bitti'&&+p.area>0).map(p=>({p,c:projCost(p.id)})).filter(x=>x.c>0);
 const same=fin.filter(x=>x.p.type===calc.type);
 const r=normRal(calc.ral);const sameRal=r?same.filter(x=>normRal(x.p.ral)===r):[];
 const basis=sameRal.length>=2?sameRal:same;
 const per=basis.map(x=>x.c/x.p.area);
 const avg=basis.length?basis.reduce((s,x)=>s+x.c,0)/basis.reduce((s,x)=>s+(+x.p.area),0):null;
 const a=num(calc.area);
 return `<h2>Teklif için boya hesabı</h2><p class="mut sm">Biten işlerdeki gerçek kullanıma göre, yeni işin tahmini boya maliyeti.</p>
 <div class="grid2"><label class="f">Boya tipi<select id="ctype">${TYPES.map(t=>`<option ${calc.type===t?'selected':''}>${t}</option>`).join('')}</select></label>
 <label class="f">Alan (m²)<input id="carea" inputmode="decimal" value="${esc(calc.area)}" placeholder="ör. 150"></label>
 <label class="f">Renk (isteğe bağlı)<input id="cral" list="rals2" value="${esc(calc.ral)}" placeholder="RAL 7016"></label></div>
 <datalist id="rals2">${Object.keys(RAL).map(k=>`<option value="RAL ${k}">`).join('')}</datalist>
 <div class="kpis"><div class="kpi big"><span class="mut sm">Tahmini boya maliyeti</span><div class="big-res" id="cres">${avg!==null&&a>0?tl(avg*a):'—'}</div></div>
 <div class="kpi"><span class="mut sm">Ortalama ₺/m²</span><b>${avg===null?'—':tl2(avg)}</b></div>
 <div class="kpi"><span class="mut sm">Aralık ₺/m²</span><b>${per.length?tl2(Math.min(...per))+' – '+tl2(Math.max(...per)):'—'}</b></div></div>
 <p class="sm">${basis.length?`Dayanak: <b>${basis.length}</b> biten ${esc(calc.type)} işi${sameRal.length>=2?` (${esc(r)} renginde)`:r&&sameRal.length<2?' — bu renkte yeterli iş yok, tüm renkler alındı':''}.`:`Henüz alanı (m²) girilmiş, bitmiş ${esc(calc.type)} işi yok. Projelere m² girip “Bitti” yaptıkça hesap oluşur.`}</p>
 ${basis.length?`<div class="list">${basis.slice(0,8).map(x=>`<div class="li"><span class="g"><b>${esc(x.p.name)}</b><br><span class="sm mut">${esc(x.p.ral)} · ${QF.format(x.p.area)} m² · ${trDate(x.p.date)}</span></span><span class="cost">${tl2(x.c/x.p.area)}/m²</span></div>`).join('')}</div>`:''}
 <p class="mut xs">Sadece boya malzemesidir; işçilik, kumlama ve genel gider ekleyerek teklif verin.</p>`;
}

function boyaciTab(){
 return `<h2>Boyacılar ve linkler</h2>
 ${!lsGet(AKEY)||!apiUrl()?`<div class="note">Linklerin çalışması için önce buluta bağlanın. <button class="blk" data-act="quickconnect" style="margin-top:8px">Buluta bağlan</button></div>`:''}
 <form id="newlinkf" class="card" style="grid-template-columns:minmax(0,1fr)"><div><label class="f" style="margin-top:0">Boyacının adı<input name="name" required placeholder="ör. Ahmet Usta" autocomplete="off"></label>
 <button class="pri w100" style="margin-top:10px">Link oluştur</button>
 <p class="mut sm" style="margin:8px 0 0">Bu kişiye özel link çıkar. WhatsApp'tan gönderin; linke dokunan sadece kendi işlerini ve kendi kayıtlarını görür, şifre gerekmez. Link başkasına geçerse “Linki yenile” ile eskisi iptal olur.</p></div></form>
 ${rows('painters').slice().sort((a,b)=>(b.id===justMade)-(a.id===justMade)||a.name.localeCompare(b.name,'tr')).map(p=>{const L=linkFor(p);const msg=`Merhaba ${p.name}, boya kayıt linkin: ${L}  (Telefonda açıp “Ana ekrana ekle” diyebilirsin.)`;return `<div class="card" id="pc-${esc(p.id)}" style="grid-template-columns:minmax(0,1fr);${p.id===justMade?'border:2px solid var(--ok)':''}"><div><div class="row between"><b style="font-size:18px">${esc(p.name)}</b>${p.id===justMade?'<span class="tag ok">Yeni link hazır</span>':''}</div>
 ${L?`<div class="xs mut" style="word-break:break-all;margin-top:4px">${esc(L)}</div>`:`<div class="xs" style="color:var(--red);margin-top:4px">${apiUrl()?'Link için Ayarlar\'a “Uygulama adresi” yazın.':'Link için önce buluta bağlanın.'}</div>`}
 <div class="acts">${L?`<button class="blk" data-act="copylink" data-id="${esc(p.id)}">Linki kopyala</button><a class="gh" style="display:inline-flex;align-items:center;min-height:40px;padding:6px 12px;border-radius:10px;text-decoration:none;color:inherit" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp'la gönder</a>`:''}<button class="gh" data-act="newtoken" data-id="${esc(p.id)}">${armed==='t'+p.id?'Eski link iptal olacak — tekrar dokun':'Linki yenile'}</button><button class="gh" data-act="editpa" data-id="${esc(p.id)}">Düzenle</button><button class="dng" data-act="delpa" data-id="${esc(p.id)}">${armed==='a'+p.id?'Emin misin?':'Sil'}</button></div><div id="lk-${esc(p.id)}"></div></div></div>`}).join('')||'<div class="empty">Henüz boyacı yok.</div>'}`;
}

function ayarTab(){
 const on=Sync.on()&&!!lsGet(AKEY),inf=Sync.info();
 return `<h2>Malzemeler</h2><p class="mut sm">Boyacının ekranında bu liste çıkar. Fiyatlar KDV hariç; değişiklik sadece yeni kayıtlara yansır.</p>
 <div class="list">${mats().map(m=>{const n=rows('entries').filter(e=>+(e.items||{})[m.id]>0).length;return `<div class="li"><span class="g"><b>${esc(m.name)}</b><br><span class="sm mut">${tl(m.price)} / ${esc(m.unit)} · adım ${QF.format(m.step)}${+m.min?` · kritik ${QF.format(m.min)}`:''}</span>${armed==='m'+m.id?`<br><span class="xs" style="color:var(--red);font-weight:700">${n?`${n} kayıtta kullanılmış; eski kayıtlar ve maliyetler değişmez, sadece listeden kalkar.`:'Malzeme listeden kalkacak.'} Silmek için tekrar dokunun.</span>`:''}</span><button class="gh" data-act="editmat" data-id="${esc(m.id)}">Düzenle</button><button class="dng" data-act="delmat" data-id="${esc(m.id)}">${armed==='m'+m.id?'Evet, sil':'Sil'}</button></div>`}).join('')||'<div class="li mut">Malzeme yok.</div>'}</div>
 <button class="gh w100" style="margin-top:8px" data-act="newmat">+ Malzeme ekle</button>
 <h2>Firma ve yönetici</h2>
 <div class="grid2"><label class="f">Firma adı<input data-cfg="company" value="${esc(cfg().company)}"></label><label class="f">Yönetici PIN<input data-cfg="adminPin" inputmode="numeric" maxlength="8" value="${esc(cfg().adminPin)}"></label></div>
 <label class="f">Uygulama adresi (boyacı linkleri için)<input data-cfg="appUrl" inputmode="url" value="${esc(cfg().appUrl||'')}" placeholder="https://yildiz-boya.vercel.app"></label>
 <p class="mut xs">Yönetici PIN'i girildikten sonra 30 dakika tekrar sorulmaz.</p>
 <h2>Bulut bağlantısı</h2>
 <div class="note">${on?`<b>Bağlı</b> — sevkiyat programıyla aynı bulut. ${inf.state==='hata'?`<span style="color:var(--red)">Son hata: ${esc(inf.lastErr)}</span>`:inf.lastOk?'Son eşitleme '+hm(inf.lastOk):'Eşitleme bekleniyor'} · Bekleyen: ${Sync.pending()}`:'Bağlı değil — veriler sadece bu telefonda. Boyacı kayıtlarının size düşmesi ve linklerin çalışması için bağlanın.'}</div>
 <form id="gsf"><label class="f">Yönetici anahtarı<input name="key" value="${esc(lsGet(AKEY)||keyDraft)}" autocomplete="off"></label>
 <p class="mut xs">İlk bağlantıda bu anahtar sisteme kaydedilir. Başka bir telefonu yönetici yapmak için “Yönetici linkini kopyala”yı kullanın.</p>
 <details${apiUrl()!==CONFIG.api?' open':''}><summary class="mut sm" style="cursor:pointer;padding:6px 0">Gelişmiş: sunucu adresi</summary><label class="f">Sunucu adresi<input name="url" inputmode="url" value="${esc(apiUrl())}" autocomplete="off"></label></details>
 <div class="row" style="margin-top:10px"><button class="blk">Bağlan</button>${on?'<button type="button" class="gh" data-act="syncnow">Şimdi eşitle</button><button type="button" class="gh" data-act="copyadmin">Yönetici linkini kopyala</button><button type="button" class="dng" data-act="gsoff">Bağlantıyı kaldır</button>':''}</div><div id="admlink"></div></form>
 <h2>Yedek</h2>
 <div class="row"><button class="gh" data-act="backup">Yedeği indir (JSON)</button><label class="gh" style="display:inline-flex;align-items:center;min-height:44px;padding:8px 14px;border-radius:10px;cursor:pointer">Yedekten yükle<input type="file" id="restore" accept=".json,application/json" hidden></label></div>
 <p class="mut xs">Yedek fotoğrafları içermez; fotoğraflar telefonda ve bulutta durur.</p>
 <h2>Veriler</h2>
 ${S.sample?`<button class="blk" data-act="clearsample">${armed==='clear'?'Tüm örnek projeler, kayıtlar ve boyacılar silinecek — tekrar dokun':'Örnek verileri temizle, gerçek kullanıma başla'}</button>`:`<button class="dng gh" data-act="loadsample">${armed==='sample'?'Mevcut veriler silinip örnekler yüklenecek — tekrar dokun':'Örnek verileri yükle (deneme)'}</button>`}
 <p class="mut xs">Sürüm ${VERSION} · Projeler “BM-001” gibi kod alır; sevkiyat programı bu kodla eşleşecek.</p>`;
}

