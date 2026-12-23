// 주문 저장: CONFIG.url이 있으면 Supabase 함수 호출, 없거나 localhost면 이 브라우저에만 저장(시험 모드)
window.Store = (() => {
  const C = window.CONFIG, ls = { get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}, set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}} };
  let token = ls.get('mo_token'); if (!token) { token = [...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join(''); ls.set('mo_token', token); }
  const rpc = async (fn, args) => {
    const r = await fetch(`${C.url}/rest/v1/rpc/${fn}`, { method:'POST', headers:{ apikey:C.key, 'Content-Type':'application/json' }, body:JSON.stringify(args) });
    const j = await r.json().catch(()=>null); if (!r.ok) throw Error(j?.message || 'network'); return j; };
  const demo = !C.url || location.hostname==='localhost', TEST = Array.from({length:18},(_,i)=>'시험'+String(i+1).padStart(2,'0')), rows = () => ls.get('mo_demo', []).filter(x=>x.people), open = () => ls.get('mo_open', true);
  const pr = i => window.PRICES[i.id] && window.PRICES[i.id]+(i.s||0)*C.shot;
  const spendOf = o => { const p = o.items.map(pr), c = p.reduce((a,b)=>a+(b||0),0), b = o.people.length*C.support; return !p.length ? 0 : o.self ? b : p.every(Boolean) ? c : Math.max(c,b); };
  const view = o => ({ ...o, spend:spendOf(o), pass:!o.items.length, own:!!o.self }), knownOf = o => o.items.reduce((a,i)=>a+(pr(i)||0),0);
  const totals = a => a.map(view).reduce((t,o)=>{ t.spend+=o.spend; t[o.pass?'pass':'eat']+=o.people.length; return t; }, { spend:0, eat:0, pass:0 });
  const limitOf = (t,n,floor) => { const x = Math.max(0,t.pass-C.spare), s = t.eat+x, h = Math.max(C.head,s+n); return Math.min(Math.max(Math.floor((h*C.support-t.spend-x*C.support)/(h-s))*n, floor), n*(C.support+C.extra)); };
  const floorOf = (rep,people) => people.length*C.support - rep.filter(o=>!o.pass).reduce((s,o)=>s+Math.trunc((o.people.length*C.support-o.spend)*o.people.filter(p=>people.includes(p)).length/o.people.length),0);
  const rebalance = a => { for (const o of a) if (o.self && knownOf(o)<=limitOf(totals(a.filter(x=>x!==o)),o.people.length,o.people.length*C.support)) o.self=false; return a; };
  return { ls, demo, limitOf, floorOf,
    async pool(){ return demo ? totals(rows()) : rpc('mega_budget', {}) },
    async status(){ return demo ? open() : rpc('mega_status', {}) },
    async roster(){ return demo ? TEST : rpc('mega_roster', {}) },
    async mine(){ return demo ? rows().filter(x=>x.token===token).map(view) : rpc('mega_my_orders', { p_token:token }) },
    async submit(people, items, note, old, own){
      if (!demo) return rpc('mega_place_order', { p_old:old, p_people:people, p_items:items, p_note:note, p_token:token, p_own:own });
      if (!open()) throw Error('closed');
      const a = rows().filter(x=>!(old && x.name===old && x.token===token)), hit = a.filter(x=>x.people.some(p=>people.includes(p)));
      if (hit.some(x=>x.token!==token)) throw Error('name_taken'); if (hit.some(x=>x.people.some(p=>!people.includes(p)))) throw Error('partial');
      const o = { name:people.join(', '), people, items, note, token, at:new Date().toISOString() }, rest = a.filter(x=>!hit.includes(x)), rep = rows().filter(x=>x.token===token&&(x.name===old||hit.some(h=>h.name===x.name))).map(view);
      if (items.length && knownOf(o)>limitOf(totals(rest),people.length,floorOf(rep,people))) { if (!own) throw Error('over'); o.self = true; } ls.set('mo_demo', rebalance([...rest, o])); },
    async list(key){ return demo ? { open:open(), roster:TEST, pool:limitOf(totals(rows()),1,C.support)-C.support, orders:rows().map(view) } : rpc('mega_admin_list', { p_key:key }) },
    async remove(key, name){ if (!demo) return rpc('mega_admin_delete', { p_key:key, p_name:name }); ls.set('mo_demo', name===null ? [] : rebalance(rows().filter(x=>x.name!==name))); },
    async setOpen(key, v){ return demo ? ls.set('mo_open', v) : rpc('mega_admin_open', { p_key:key, p_open:v }) } };
})();
