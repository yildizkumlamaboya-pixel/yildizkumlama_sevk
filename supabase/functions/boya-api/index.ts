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
  async getPhoto(name) { const r = await sb.storage.from(BUCKET).download(name); if (r.error || !r.data) return null; return new Uint8Array(await r.data.arrayBuffer()); },
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method === 'GET') return json({ ok: true, app: 'Boya Maliyet', ver: '1.3' });
  let body: unknown;
  try { body = JSON.parse(await req.text()); } catch { return json({ ok: false, err: 'Geçersiz istek' }); }
  try { return json(await handle(body, store)); }
  catch (e) { return json({ ok: false, err: String((e as Error)?.message || e) }); }
});
