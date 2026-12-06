// Boya Maliyet API çekirdeği — Supabase Edge Function ve testlerde ortak kullanılır.
export type Row = { col: string; id: string; data: any; sync?: number };
export interface Store {
  getMeta(k: string): Promise<string | null>;
  setMeta(k: string, v: string): Promise<void>;
  list(cols: string[]): Promise<Row[]>;
  since(s: number): Promise<Row[]>;
  byIds(col: string, ids: string[]): Promise<Row[]>;
  painterByToken(tok: string): Promise<Row | null>;
  upsert(rows: Row[]): Promise<void>;
  putPhoto(name: string, bytes: Uint8Array): Promise<void>;
  getPhoto(name: string): Promise<Uint8Array | null>;
  customers?(): Promise<{ name: string; n: number }[]>;
  aiProjeler?(req: any): Promise<any>;
}
export const COLS = ['projects', 'entries', 'painters', 'materials', 'purchases', 'config'];

export function b64decode(s: string): Uint8Array {
  const bin = atob(s); const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
export function b64encode(b: Uint8Array): string {
  let s = ''; const CH = 0x8000;
  for (let i = 0; i < b.length; i += CH) s += String.fromCharCode.apply(null, Array.from(b.subarray(i, i + CH)));
  return btoa(s);
}
const pick = (d: any, keys: string[]) => { const o: any = {}; keys.forEach(k => { if (d[k] !== undefined) o[k] = d[k]; }); return o; };
const rnd = () => { const a = new Uint8Array(15); crypto.getRandomValues(a); return Array.from(a, x => (x % 36).toString(36)).join(''); };

type Who = { role: 'admin' } | { role: 'painter'; id: string };

export async function handle(req: any, st: Store): Promise<any> {
  if (!req || typeof req !== 'object') return { ok: false, err: 'Geçersiz istek' };
  if (req.a === 'claim') {
    const k = await st.getMeta('ADMIN_KEY');
    if (!req.key || String(req.key).length < 16) return { ok: false, err: 'Anahtar en az 16 karakter olmalı' };
    if (!k) { await st.setMeta('ADMIN_KEY', String(req.key)); return { ok: true, claimed: true }; }
    if (k === String(req.key)) return { ok: true };
    return { ok: false, err: 'Bu sistem başka bir yönetici anahtarıyla kurulmuş. Doğru anahtarı girin veya yönetici linkini kullanın.' };
  }
  const who = await auth(req, st);
  if (!who) return { ok: false, err: 'auth' };
  if (req.a === 'ping') return { ok: true, role: who.role };
  if (req.a === 'pull') return pull(who, st, +req.since || 0);
  if (req.a === 'push') return push(who, st, Array.isArray(req.rows) ? req.rows.slice(0, 200) : []);
  if (req.a === 'photo') return photo(req);
  if (req.a === 'photoGet') return photoGet(who, st, String(req.id || ''));
  if (req.a === 'customers') {
    if (who.role !== 'admin') return { ok: false, err: 'Yetki yok' };
    return { ok: true, list: st.customers ? await st.customers() : [] };
  }
  if (req.a === 'aiProjeler') {
    // WhatsApp ekran görüntülerinden proje çıkarma (sadece yönetici)
    if (who.role !== 'admin') return { ok: false, err: 'Yetki yok' };
    if (!st.aiProjeler) return { ok: false, err: 'Yapay zekâ bu sunucuda kurulu değil' };
    return st.aiProjeler(req);
  }
  return { ok: false, err: 'Bilinmeyen istek' };

  async function photo(r: any) {
    const b = String(r.data || '');
    if (!b || b.length > 14000000) return { ok: false, err: 'Fotoğraf çok büyük' };
    const id = Date.now().toString(36) + rnd();
    await st.putPhoto(id + '.jpg', b64decode(b));
    return { ok: true, id };
  }
}

async function auth(req: any, st: Store): Promise<Who | null> {
  if (req.key) { const k = await st.getMeta('ADMIN_KEY'); if (k && String(req.key) === k) return { role: 'admin' }; }
  if (req.tok && /^[a-z0-9]{6,40}$/i.test(String(req.tok))) {
    const p = await st.painterByToken(String(req.tok));
    if (p && !p.data.deleted) return { role: 'painter', id: p.id };
  }
  return null;
}

function visible(who: any, projects: Row[], entries: Row[]) {
  const v: Record<string, boolean> = {};
  projects.forEach(r => { if (r.data.painter === 'all' || r.data.painter === who.id) v[r.id] = true; });
  entries.forEach(r => { if (r.data.painterId === who.id) v[r.data.projectId] = true; });
  return v;
}

function view(who: any, col: string, d: any, vis: Record<string, boolean>) {
  if (col === 'painters') return d.id === who.id ? pick(d, ['id', 'name', 'token', 'updatedAt', 'deleted']) : null;
  if (col === 'materials') return pick(d, ['id', 'name', 'unit', 'step', 'order', 'updatedAt', 'deleted']);
  if (col === 'config') return pick(d, ['id', 'company', 'updatedAt']);
  if (col === 'projects') return vis[d.id] ? pick(d, ['id', 'code', 'date', 'name', 'customer', 'ral', 'type', 'painter', 'area', 'note', 'status', 'finalBy', 'finalAt', 'mats', 'sys', 'refs', 'drive', 'micron', 'updatedAt', 'deleted']) : null;
  if (col === 'entries') {
    if (d.painterId === who.id) return pick(d, ['id', 'projectId', 'painterId', 'date', 'time', 'photos', 'drive', 'items', 'note', 'stage', 'scope', 'status', 'updatedAt', 'deleted']);
    if (vis[d.projectId]) return pick(d, ['id', 'projectId', 'painterId', 'date', 'time', 'stage', 'scope', 'status', 'updatedAt', 'deleted']);
    return null;
  }
  return null;
}

async function pull(who: Who, st: Store, since: number) {
  const now = Date.now();
  const rows = await st.since(since);
  if (who.role === 'admin') return { ok: true, now, rows: rows.map(r => ({ col: r.col, id: r.id, data: r.data })) };
  const pe = await st.list(['projects', 'entries']);
  const vis = visible(who, pe.filter(r => r.col === 'projects'), pe.filter(r => r.col === 'entries'));
  const out: any[] = [];
  rows.forEach(r => { const d = view(who, r.col, r.data, vis); if (d) out.push({ col: r.col, id: r.id, data: d }); });
  return { ok: true, now, rows: out };
}

function merge(a: any, b: any) { const o: any = {}; [a || {}, b || {}].forEach((m: any) => Object.keys(m).forEach(k => { if (m[k]) o[k] = String(m[k]); })); return o; }

async function push(who: Who, st: Store, rows: any[]) {
  const rejected: any[] = []; const save: Row[] = [];
  const byCol: Record<string, string[]> = {};
  rows.forEach(r => { if (r && COLS.includes(r.col) && r.id) (byCol[r.col] = byCol[r.col] || []).push(String(r.id)); });
  const exist: Record<string, Row> = {};
  for (const c of Object.keys(byCol)) (await st.byIds(c, byCol[c])).forEach(r => exist[c + '|' + r.id] = r);
  let vis: Record<string, boolean> = {}, mats: Record<string, any> = {};
  if (who.role === 'painter') {
    const all = await st.list(['projects', 'entries', 'materials']);
    vis = visible(who, all.filter(r => r.col === 'projects'), all.filter(r => r.col === 'entries'));
    all.filter(r => r.col === 'materials').forEach(r => mats[r.id] = r.data);
  }
  for (const row of rows) {
    const col = row && row.col, id = row && String(row.id || ''), d = row && row.data;
    if (!COLS.includes(col) || !id || !d || typeof d !== 'object' || String(d.id) !== id) { rejected.push({ col, id, why: 'geçersiz' }); continue; }
    const ex = exist[col + '|' + id];
    if (who.role === 'admin') {
      if (ex && (+ex.data.updatedAt || 0) > (+d.updatedAt || 0)) { rejected.push({ col, id, why: 'eski' }); continue; }
      save.push({ col, id, data: d }); continue;
    }
    if (col === 'entries') {
      if (ex && ex.data.painterId !== who.id) { rejected.push({ col, id, why: 'başkasının kaydı' }); continue; }
      if (ex && ex.data.status === 'onay') { rejected.push({ col, id, why: 'onaylı kayıt değiştirilemez' }); continue; }
      if (!vis[d.projectId]) { rejected.push({ col, id, why: 'proje yetkisi yok' }); continue; }
      const old = ex ? ex.data : null; const items: any = {}, prices: any = {};
      Object.keys(d.items || {}).forEach(k => {
        const q = +d.items[k]; if (!(q > 0) || q > 999) return;
        items[k] = q;
        prices[k] = old && old.items && old.items[k] && old.prices && old.prices[k] != null ? old.prices[k] : (+((mats[k] || {}).price) || 0);
      });
      save.push({ col, id, data: {
        id, projectId: String(d.projectId), painterId: who.id, date: String(d.date || '').slice(0, 10), time: +d.time || Date.now(),
        photos: (d.photos || []).slice(0, 4).map(String), drive: merge(old && old.drive, d.drive), items, prices,
        note: String(d.note || '').slice(0, 500), stage: String(d.stage || ''), scope: String(d.scope || ''),
        status: 'bekliyor', deleted: !!d.deleted, updatedAt: Math.max(+d.updatedAt || 0, old ? (+old.updatedAt || 0) + 1 : 0)
      } });
      continue;
    }
    if (col === 'projects') {
      if (!ex || !vis[id] || d.status !== 'bitti' || ex.data.status === 'bitti') { rejected.push({ col, id, why: 'boyacı sadece finalleyebilir' }); continue; }
      const p = JSON.parse(JSON.stringify(ex.data));
      p.status = 'bitti'; p.finalBy = who.id; p.finalAt = +d.finalAt || Date.now();
      p.updatedAt = Math.max(+d.updatedAt || 0, (+ex.data.updatedAt || 0) + 1);
      save.push({ col, id, data: p }); continue;
    }
    rejected.push({ col, id, why: 'yetki yok' });
  }
  if (save.length) await st.upsert(save);
  return { ok: true, applied: save.length, rejected, now: Date.now() };
}

async function photoGet(who: Who, st: Store, id: string) {
  if (!/^[a-z0-9]{10,40}$/i.test(id)) return { ok: false, err: 'Geçersiz foto' };
  if (who.role !== 'admin') {
    const pe = await st.list(['projects', 'entries']);
    const vis = visible(who, pe.filter(r => r.col === 'projects'), pe.filter(r => r.col === 'entries'));
    const has = (d: any) => d.drive && Object.values(d.drive).includes(id);
    const mine = pe.some(r => r.col === 'entries' ? (r.data.painterId === (who as any).id && has(r.data)) : (vis[r.id] && has(r.data)));
    if (!mine) return { ok: false, err: 'Yetki yok' };
  }
  const b = await st.getPhoto(id + '.jpg');
  if (!b) return { ok: false, err: 'Fotoğraf bulunamadı' };
  return { ok: true, data: b64encode(b) };
}
