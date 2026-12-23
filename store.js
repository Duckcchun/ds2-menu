// 주문 저장: CONFIG.url이 있으면 Supabase 함수 호출, 없거나 localhost면 이 브라우저에만 저장(시험 모드)
window.Store = (() => {
  const C = window.CONFIG, ls = { get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}, set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}} };
  let token = ls.get('mo_token'); if (!token) { token = [...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join(''); ls.set('mo_token', token); }
  const rpc = async (fn, args) => {
    const r = await fetch(`${C.url}/rest/v1/rpc/${fn}`, { method:'POST', headers:{ apikey:C.key, 'Content-Type':'application/json' }, body:JSON.stringify(args) });
    const j = await r.json().catch(()=>null); if (!r.ok) throw Error(j?.message || 'network'); return j; };
  const demo = !C.url || location.hostname==='localhost', TEST = Array.from({length:18},(_,i)=>'시험'+String(i+1).padStart(2,'0')), rows = () => ls.get('mo_demo', []).filter(x=>x.people), open = () => ls.get('mo_open', true);
  return { ls, demo,
    async status(){ return demo ? open() : rpc('mega_status', {}) },
    async roster(){ return demo ? TEST : rpc('mega_roster', {}) },
    async mine(){ return demo ? rows().filter(x=>x.token===token) : rpc('mega_my_orders', { p_token:token }) },
    async submit(people, items, note, old){
      if (!demo) return rpc(old ? 'mega_change_order' : 'mega_submit_group', { ...(old && { p_old:old }), p_people:people, p_items:items, p_note:note, p_token:token });
      if (!open()) throw Error('closed');
      const a = rows().filter(x=>!(old && x.name===old && x.token===token)), hit = a.filter(x=>x.people.some(p=>people.includes(p)));
      if (hit.some(x=>x.token!==token)) throw Error('name_taken'); if (hit.some(x=>x.people.some(p=>!people.includes(p)))) throw Error('partial');
      ls.set('mo_demo', [...a.filter(x=>!hit.includes(x)), { name:people.join(', '), people, items, note, token, at:new Date().toISOString() }]); },
    async list(key){ return demo ? { open:open(), roster:TEST, orders:rows() } : rpc('mega_admin_list', { p_key:key }) },
    async remove(key, name){ if (!demo) return rpc('mega_admin_delete', { p_key:key, p_name:name }); ls.set('mo_demo', name===null ? [] : rows().filter(x=>x.name!==name)); },
    async setOpen(key, v){ return demo ? ls.set('mo_open', v) : rpc('mega_admin_open', { p_key:key, p_open:v }) } };
})();
