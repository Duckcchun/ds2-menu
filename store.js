// 주문 저장: CONFIG.url이 있으면 Supabase 함수 호출, 없으면 이 브라우저에만 저장(시험 모드)
window.Store = (() => {
  const C = window.CONFIG, ls = { get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}, set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}} };
  let token = ls.get('mo_token'); if (!token) { token = [...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join(''); ls.set('mo_token', token); }
  const rpc = async (fn, args) => {
    const r = await fetch(`${C.url}/rest/v1/rpc/${fn}`, { method:'POST', headers:{ apikey:C.key, 'Content-Type':'application/json' }, body:JSON.stringify(args) });
    const j = await r.json().catch(()=>null); if (!r.ok) throw Error(j?.message || 'network'); return j; };
  const demo = !C.url, rows = () => ls.get('mo_demo', []), open = () => ls.get('mo_open', true);
  return { ls, demo,
    async status(){ return demo ? open() : rpc('mega_status', {}) },
    async submit(name, items, note){
      if (!demo) return rpc('mega_submit', { p_name:name, p_items:items, p_note:note, p_token:token });
      if (!open()) throw Error('closed');
      const a = rows(), old = a.find(x=>x.name===name); if (old && old.token!==token) throw Error('name_taken');
      ls.set('mo_demo', [...a.filter(x=>x.name!==name), { name, items, note, token, at:new Date().toISOString() }]); },
    async list(key){ return demo ? { open:open(), orders:rows() } : rpc('mega_admin_list', { p_key:key }) },
    async remove(key, name){ if (!demo) return rpc('mega_admin_delete', { p_key:key, p_name:name }); ls.set('mo_demo', name===null ? [] : rows().filter(x=>x.name!==name)); },
    async setOpen(key, v){ return demo ? ls.set('mo_open', v) : rpc('mega_admin_open', { p_key:key, p_open:v }) } };
})();
