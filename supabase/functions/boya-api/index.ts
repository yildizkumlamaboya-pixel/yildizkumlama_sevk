// Boya Maliyet API — Supabase Edge Function (yildiz sevkiyat projesi)
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { handle, Row, Store } from './core.ts';

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const BUCKET = 'boya-foto';
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
const json = (o: unknown) => new Response(JSON.stringify(o), { headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8' } });

function chk(r: { error: any }) { if (r.error) throw new Error(r.error.message || String(r.error)); }
async function paged(q: () => any): Promise<Row[]> {
  const out: Row[] = []; let from = 0;
  for (;;) {
    const r = await q().range(from, from + 999); chk(r);
    out.push(...(r.data || []));
    if (!r.data || r.data.length < 1000) return out;
    from += 1000;
  }
}
const store: Store = {
  async getMeta(k) { const r = await sb.from('bm_meta').select('value').eq('key', k).maybeSingle(); chk(r); return r.data ? r.data.value : null; },
  async setMeta(k, v) { chk(await sb.from('bm_meta').upsert({ key: k, value: v })); },
  list: (cols) => paged(() => sb.from('bm_rows').select('col,id,data,sync').in('col', cols).order('col').order('id')),
  since: (s) => paged(() => sb.from('bm_rows').select('col,id,data,sync').gt('sync', s).order('sync').order('col').order('id')),
  async byIds(col, ids) {
    const out: Row[] = [];
    for (let i = 0; i < ids.length; i += 100) { const r = await sb.from('bm_rows').select('col,id,data,sync').eq('col', col).in('id', ids.slice(i, i + 100)); chk(r); out.push(...(r.data || [])); }
    return out;
  },
  async painterByToken(tok) { const r = await sb.from('bm_rows').select('col,id,data').eq('col', 'painters').eq('data->>token', tok).limit(1); chk(r); return (r.data && r.data[0]) || null; },
  async upsert(rows) { for (let i = 0; i < rows.length; i += 200) chk(await sb.from('bm_rows').upsert(rows.slice(i, i + 200).map(r => ({ col: r.col, id: r.id, data: r.data })), { onConflict: 'col,id' })); },
  async putPhoto(name, bytes) { chk(await sb.storage.from(BUCKET).upload(name, bytes, { contentType: 'image/jpeg', upsert: false })); },
  async customers() {
    // sevkiyat programındaki firmalar (sevkiyat + teklif), en çok kullanılan önce
    const m = new Map<string, { name: string; n: number; last: string }>();
    const add = (raw: any, d: any) => { const name = String(raw || '').trim().replace(/\s+/g, ' '); if (!name || name.length > 80) return; const k = name.toLocaleUpperCase('tr'); const o = m.get(k); const dd = String(d || ''); if (o) { o.n++; if (dd > o.last) o.last = dd; } else m.set(k, { name, n: 1, last: dd }); };
    for (const r of await paged(() => sb.from('shipments').select('company,date').is('deleted_at', null).order('id'))) add((r as any).company, (r as any).date);
    try { for (const r of await paged(() => sb.from('quotes').select('customer_name,created_at').is('deleted_at', null).order('id'))) add((r as any).customer_name, String((r as any).created_at || '').slice(0, 10)); } catch (_) { /* teklif tablosu yoksa geç */ }
    return [...m.values()].sort((a, b) => b.n - a.n || b.last.localeCompare(a.last)).slice(0, 500).map(({ name, n }) => ({ name, n }));
  },
  aiProjeler: (req) => aiProjeler(req),
  async getPhoto(name) { const r = await sb.storage.from(BUCKET).download(name); if (r.error || !r.data) return null; return new Uint8Array(await r.data.arrayBuffer()); },
};

// ---------- WhatsApp ekran görüntüsünden proje çıkarma (Gemini) ----------
const G = 'https://generativelanguage.googleapis.com/v1beta/';
let GKEY = '', WIN = 0, CNT = 0;
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
async function aiProjeler(b: any) {
  const now = Date.now(); if (now - WIN > 60000) { WIN = now; CNT = 0; } if (++CNT > 12) return { ok: false, err: 'Çok fazla istek, bir dakika sonra tekrar deneyin' };
  const t0 = Date.now();
  if (!GKEY) { const r = await sb.from('ai_config').select('v').eq('k', 'gemini_key').maybeSingle(); GKEY = (r.data && (r.data as any).v) || ''; }
  if (!GKEY) return { ok: false, err: 'Gemini anahtarı tanımlı değil (sevkiyat programı ayarları)' };
  const imgs: string[] = (Array.isArray(b.gorseller) ? b.gorseller : []).slice(0, 6).map((x: any) => String(x).replace(/^data:[^,]*,/, ''));
  if (!imgs.length) return { ok: false, err: 'Ekran görüntüsü seçin' };
  if (imgs.some(x => x.length > 4_000_000)) return { ok: false, err: 'Görsel çok büyük' };
  const firmalar = (Array.isArray(b.firmalar) ? b.firmalar : []).slice(0, 300).map((x: any) => String(x).slice(0, 80));
  const tipler = ['Epoksi', 'Poliüretan', 'Astar + son kat', 'Antipas', 'Yaş boya'];
  const sys = `Sen Yıldız Kumlama & Boya'nın boyahane asistanısın. Sana WhatsApp iş takip grubunun ekran görüntüleri verilir (sıra numaraları 0'dan başlar). Grupta boyanacak işler paylaşılır: bir veya birkaç parça fotoğrafı ve altında başlık, örn. "ASMEK, EPOTAN ASTAR + RAL 7031", "LB MÜHENDİSLİK, DEMMERG MARKA RAL 7016. (Kurumadıysa çevirmeyelim iz olmasın)", "OMKON EPOTAN ASTAR + NCS S3500-N SON KAT 280 MİKRON TOPLAM".
GÖREV: Görünen her işi (fotoğraf + başlık) ayrı proje olarak çıkar. Başlığı olmayan fotoğrafları alma. Ekran görüntüleri birbiriyle örtüşüyorsa aynı mesajı iki kez yazma. Hiçbir şeyi uydurma.
Alanlar:
- gorsel: projenin bulunduğu ekran görüntüsünün sıra numarası.
- saat: mesajın saati (balonun sağ altı, SS:DD). tarih: 'Bugün'/'Dün' ayracından veya görünen tarihten YYYY-MM-DD; bugün ${String(b.bugun || '')}; ayraç görünmüyorsa boş bırak.
- firma: müşteri firma adı. Mevcut firmalar: ${JSON.stringify(firmalar)}. Listede benzeri varsa listedeki yazımı kullan, yoksa mesajdaki gibi BÜYÜK harfle yaz.
- renk: son kat renk kodu, "RAL 7016" veya "NCS S3500-N" biçiminde. Sadece astar ise ve renk yoksa boş.
- boya: boya/ürün bilgisi ve katlar, büyük harf (örn. "EPOTAN ASTAR + RAL 7031", "DEMMERG MARKA RAL 7016", "EPOTAN ASTAR + NCS S3500-N SON KAT").
- mikron: toplam kuru film kalınlığı sayı olarak (280); yazmıyorsa 0.
- tip: şunlardan biri ya da boş: ${JSON.stringify(tipler)}. Astar ve son kat birlikte yazıyorsa "Astar + son kat"; epoksi/poliüretan açıkça yazıyorsa onu seç.
- not: boyacıya talimat (parantez içindekiler, "kurumadıysa çevirmeyelim" gibi); yoksa boş.
- kutular: bu işe ait FOTOĞRAFLARIN ekran görüntüsü içindeki konumu, her fotoğraf için [ymin, xmin, ymax, xmax] (0-1000 ölçeği). Bir mesajda yan yana iki fotoğraf varsa iki ayrı kutu ver. Kutuya yalnızca fotoğrafın kendisini al: başlık yazısı, saat, ileri düğmesi, mesaj balonu kenarı ve WhatsApp arayüzü kutunun dışında kalsın. Ekranın üstünden/altından kesilmiş fotoğrafın görünen kısmını ver.
Sadece JSON döndür: {"projeler":[{"gorsel":0,"saat":"","tarih":"","firma":"","renk":"","boya":"","mikron":0,"tip":"","not":"","kutular":[[0,0,0,0]]}],"mesaj":""}. İş bulunamazsa projeler boş, mesaj'a nedenini yaz.`;
  const parts: any[] = [];
  imgs.forEach((d, i) => { parts.push({ text: `Ekran görüntüsü ${i}:` }); parts.push({ inlineData: { mimeType: 'image/jpeg', data: d } }); });
  parts.push({ text: 'Ekran görüntülerindeki boyanacak işleri çıkar.' });
  const mk = (think: boolean) => JSON.stringify({ systemInstruction: { parts: [{ text: sys }] }, contents: [{ role: 'user', parts }],
    generationConfig: Object.assign({ temperature: 0.1, responseMimeType: 'application/json', maxOutputTokens: 8000 }, think ? { thinkingConfig: { thinkingLevel: 'minimal' } } : {}) });
  const H = { 'x-goog-api-key': GKEY, 'Content-Type': 'application/json' };
  // Modeller kademeli yarışır: ilki hemen, cevap gecikirse diğerleri birkaç saniye arayla başlar; ilk geçerli cevap alınır.
  const plan: [string, boolean][] = [];
  const add = (m: string, think: boolean) => { if (m && !plan.some(x => x[0] === m)) plan.push([m, think]); };
  add('gemini-3.5-flash', true); add('gemini-3.1-flash-lite', true); add('gemini-flash-latest', false); add('gemini-3.6-flash', true); add('gemini-flash-lite-latest', false);
  const errs: any[] = [];
  const ctrls: AbortController[] = [];
  let done = false;
  const one = async (m: string, think: boolean, wait: number) => {
    await sleep(wait);
    if (done) throw new Error('iptal');
    const c = new AbortController(); ctrls.push(c);
    const tm = setTimeout(() => c.abort(), 75000);
    const ta = Date.now();
    try {
      const r = await fetch(`${G}models/${m}:generateContent`, { method: 'POST', headers: H, body: mk(think), signal: c.signal });
      const j = await r.json();
      console.log('aiProjeler', m, r.status, Date.now() - ta, 'ms');
      if (!r.ok) { errs.push({ model: m, durum: r.status, hata: String(j.error?.message || '').slice(0, 100) }); throw new Error('http ' + r.status); }
      const t = (j.candidates?.[0]?.content?.parts || []).filter((p: any) => !p.thought).map((p: any) => p.text || '').join('');
      const o = JSON.parse(t.replace(/^```json|```$/g, '').trim());
      return { m, o };
    } catch (e) {
      if (!done) { errs.push({ model: m, hata: String((e as Error)?.message || e).slice(0, 80) }); console.log('aiProjeler', m, 'hata', String(e).slice(0, 80)); }
      throw e;
    } finally { clearTimeout(tm); }
  };
  try {
    const { m, o } = await Promise.any(plan.map(([m, think], i) => one(m, think, i * 9000)));
    done = true; ctrls.forEach(c => { try { c.abort(); } catch (_) { /* */ } });
    return { ok: true, model: m, ms: Date.now() - t0, projeler: Array.isArray(o.projeler) ? o.projeler : [], mesaj: o.mesaj || '' };
  } catch (_) {
    done = true;
    return { ok: false, err: 'Gemini şu an yoğun, birkaç dakika sonra tekrar deneyin', detay: errs.slice(-4) };
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method === 'GET') return json({ ok: true, app: 'Boya Maliyet', ver: '1.4' });
  let body: unknown;
  try { body = JSON.parse(await req.text()); } catch { return json({ ok: false, err: 'Geçersiz istek' }); }
  try { return json(await handle(body, store)); }
  catch (e) { return json({ ok: false, err: String((e as Error)?.message || e) }); }
});
