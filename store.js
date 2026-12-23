// 주문 저장: CONFIG.url이 있으면 Supabase 함수 호출, 없거나 localhost면 이 브라우저에만 저장(시험 모드)
window.Store = (() => {
  const C = window.CONFIG, ls = { get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}, set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}} };
  let token = ls.get('mo_token'); if (!token) { token = [...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join(''); ls.set('mo_token', token); }
  const rpc = async (fn, args) => {
    const r = await fetch(`${C.url}/rest/v1/rpc/${fn}`, { method:'POST', headers:{ apikey:C.key, 'Content-Type':'application/json' }, body:JSON.stringify(args) });
    const j = await r.json().catch(()=>null); if (!r.ok) throw Error(j?.message || 'network'); return j; };
  const demo = !C.url || location.hostname==='localhost', TEST = Array.from({length:18},(_,i)=>'시험'+String(i+1).padStart(2,'0')), rows = () => ls.get('mo_demo', []).filter(x=>x.people), open = () => ls.get('mo_open', true);
  const delta = o => { const p = o.items.map(i=>window.PRICES[i.id]), d = o.people.length*C.support-p.reduce((a,b)=>a+(b||0),0); return !p.length ? 0 : p.every(Boolean) ? d : Math.min(0,d); }, cap = o => o.people.length*C.extra;
  const poolOf = a => a.reduce((s,o)=>s+(o.self?0:delta(o)),0), view = o => ({ ...o, gives:o.self?0:Math.max(0,delta(o)), uses:o.self?0:Math.max(0,-delta(o)), own:!!o.self });
  const rebalance = a => { let v = poolOf(a); for (const o of a) if (o.self && -delta(o)<=cap(o) && v+delta(o)>=0) { o.self=false; v+=delta(o); } return a; };
  return { ls, demo,
    async pool(){ return demo ? poolOf(rows()) : rpc('mega_pool', {}) },
    async status(){ return demo ? open() : rpc('mega_status', {}) },
    async roster(){ return demo ? TEST : rpc('mega_roster', {}) },
    async mine(){ return demo ? rows().filter(x=>x.token===token).map(view) : rpc('mega_my_orders', { p_token:token }) },
    async submit(people, items, note, old, own){
      if (!demo) return rpc('mega_place_order', { p_old:old, p_people:people, p_items:items, p_note:note, p_token:token, p_own:own });
      if (!open()) throw Error('closed');
      const a = rows().filter(x=>!(old && x.name===old && x.token===token)), hit = a.filter(x=>x.people.some(p=>people.includes(p)));
      if (hit.some(x=>x.token!==token)) throw Error('name_taken'); if (hit.some(x=>x.people.some(p=>!people.includes(p)))) throw Error('partial');
      const o = { name:people.join(', '), people, items, note, token, at:new Date().toISOString() }, all = [...a.filter(x=>!hit.includes(x)), o], before = poolOf(rows()), after = poolOf(all);
      if (items.length && (-delta(o)>cap(o) || (after<0 && after<before))) { if (!own) throw Error('over'); o.self = true; } ls.set('mo_demo', rebalance(all)); },
    async list(key){ return demo ? { open:open(), roster:TEST, pool:poolOf(rows()), orders:rows().map(view) } : rpc('mega_admin_list', { p_key:key }) },
    async remove(key, name){ if (!demo) return rpc('mega_admin_delete', { p_key:key, p_name:name }); ls.set('mo_demo', name===null ? [] : rebalance(rows().filter(x=>x.name!==name))); },
    async setOpen(key, v){ return demo ? ls.set('mo_open', v) : rpc('mega_admin_open', { p_key:key, p_open:v }) } };
})();
