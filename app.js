{
const $ = id => document.getElementById(id), S = window.Store, M = window.MENU, byId = new Map(M.map(m=>[m.id,m]));
const esc = s => String(s??'').replace(/[&<>"']/g, c=>`&#${c.charCodeAt(0)};`), label = m => (m.t ? m.t+' ' : '') + m.n;
const nm = m => (m.t ? `<span class="${m.t==='HOT'?'HOTt':'ICEt'}">${m.t==='HOT'?'HOT':'ICE'}</span> ` : '') + esc(m.n);
const won = n => n.toLocaleString('ko-KR')+'원', price = i => window.PRICES[i], ptext = i => price(i) ? won(price(i)) : '가격 확인 필요';
const cost = ids => { const no = ids.filter(i=>!price(i)).length, s = ids.reduce((a,i)=>a+(price(i)||0),0); return (s||!no ? won(s) : '')+(no ? `${s?' + ':''}가격 확인 필요 ${no}개` : ''); };
const pic = m => `<img src="${esc(m.img)}" alt="" loading="lazy" referrerpolicy="no-referrer">`;
let pick = S.ls.get('mo_pick', []).filter(i=>byId.has(i)), sel = new Set(), page = 1, passing = false, isOpen = true, timer, adminBusy = false;
const SIZE = 20, cats = [...new Set(M.map(m=>m.c))];
const box = (v,on,t) => `<label class="checkbox"><input type="checkbox" value="${esc(v)}" ${on?'checked':''}><span class="mark"></span>${esc(t)}</label>`;
function filters(){ $('cats').innerHTML = box('', !sel.size, '전체 상품보기') + cats.map(c=>box(c, sel.has(c), c)).join(''); }
function list(){
  const q = $('q').value.replace(/\s/g,'').toLowerCase();
  const a = M.filter(m=>(!sel.size||sel.has(m.c))&&(!q||(m.t+m.n+m.e).replace(/\s/g,'').toLowerCase().includes(q))), last = Math.max(1, Math.ceil(a.length/SIZE)); page = Math.min(page,last);
  $('list').innerHTML = a.slice((page-1)*SIZE, page*SIZE).map(m=>`<li data-id="${esc(m.id)}"><button class="card" aria-pressed="${pick.includes(m.id)}"><span class="ph">${pic(m)}${m.t?`<span class="tag ${m.t}">${m.t}</span>`:''}</span><b>${esc(m.n)}</b><small>${esc(m.e)}</small><span class="won${price(m.id)?'':' no'}">${ptext(m.id)}</span><span class="desc">${esc(m.d)}</span></button><button class="info" aria-label="${esc(m.n)} 상세 정보">i</button></li>`).join('') || '<li class="empty">찾는 메뉴가 없어요. 검색어나 분류를 바꿔 보세요.</li>';
  const from = Math.max(1, Math.min(page-3, last-6)), P = (p,t,on) => `<button data-p="${p}" ${on?'aria-current="page"':''}>${t}</button>`;
  $('pages').innerHTML = last<2 ? '' : P(1,'처음') + Array.from({length:Math.min(7,last)},(_,i)=>from+i).map(p=>P(p,p,p===page)).join('') + P(Math.min(last,page+1),'다음') + P(last,'마지막');
}
function bar(){ S.ls.set('mo_pick', pick); $('quick').hidden = !$('admin').hidden; $('quick').classList.toggle('on', !!pick.length); $('quickText').textContent = pick.length ? `주문 ${pick.length}` : 'QUICK';
  $('tip').hidden = !pick.length || !$('admin').hidden; $('tip').textContent = `${pick.length}개 골랐어요. 눌러서 제출하세요`;
  document.querySelectorAll('#list li[data-id]').forEach(l=>l.querySelector('.card').setAttribute('aria-pressed', pick.includes(l.dataset.id))); }
function detail(li){ document.querySelector('.modal')?.remove(); const m=byId.get(li.dataset.id);
  li.insertAdjacentHTML('beforeend', `<div class="modal" role="dialog" aria-label="${esc(m.n)}"><div class="up"><button class="mx" aria-label="닫기"></button><h3>${esc(m.n)}</h3><p class="en">${esc(m.e)}</p><p><strong>${ptext(m.id)}</strong></p><p>${m.v.map(esc).join('<br>')}</p><p>${esc(m.d)}</p><p class="al">${esc(m.a)}</p></div><ul>${m.u.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`); li.querySelector('.mx').focus({preventScroll:true}); }
function cart(){ $('sheetTitle').textContent = passing ? '이번엔 안 마셔요' : '주문 확인'; $('note').hidden = document.querySelector('label[for=note]').hidden = passing;
  $('cart').innerHTML = passing ? '' : pick.map(i=>`<li>${pic(byId.get(i))}<span>${nm(byId.get(i))}<em>${ptext(i)}</em></span><button type="button" class="del" data-id="${esc(i)}">빼기</button></li>`).join(''); }
function sumUp(){ $('sum').textContent = passing ? '' : `예상 금액 ${cost(pick)}`; }
function sheet(p){ passing = p; $('err').textContent = isOpen ? '' : '주문이 마감됐어요.'; $('send').disabled = !isOpen; $('name').value ||= S.ls.get('mo_name',''); cart(); sumUp(); $('sheet').showModal(); }
const pressIn = (id,f) => $(id).addEventListener('click', e=>{ const b=e.target.closest('button'); if(b) f(b); });
$('cats').addEventListener('change', e=>{ const v=e.target.value; v ? (sel.has(v)?sel.delete(v):sel.add(v)) : sel.clear(); if(sel.size===cats.length) sel.clear(); page=1; filters(); list(); });
$('q').addEventListener('input', ()=>{page=1;list()});
pressIn('pages', b=>{ page=+b.dataset.p; list(); $('filter').scrollIntoView(); });
$('list').addEventListener('click', e=>{ const li=e.target.closest('#list > li[data-id]'); if(!li) return;
  if(e.target.closest('.mx')) return li.querySelector('.modal').remove(); if(e.target.closest('.modal')) return; if(e.target.closest('.info')) return detail(li);
  if(!e.target.closest('.card')) return; const i=li.dataset.id; if(pick.includes(i)) pick=pick.filter(x=>x!==i); else if(pick.length<CONFIG.max) pick.push(i); else { $('tip').textContent=`한 사람당 ${CONFIG.max}개까지 고를 수 있어요`; return; } bar(); });
const nav = v => $('nav').classList.toggle('on', v);
$('menuOpen').onclick = ()=>nav(true); $('menuClose').onclick = ()=>nav(false);
$('nav').addEventListener('click', e=>{ const b=e.target.closest('[data-go]'); if(!b) return; nav(false); const g=b.dataset.go;
  if(g==='pass') return sheet(true); if(g==='cart') return pick.length ? sheet(false) : $('filter').scrollIntoView();
  sel=new Set(g==='all'?[]:M.filter(m=>m.g===+g).map(m=>m.c)); page=1; filters(); list(); $('filter').scrollIntoView(); });
addEventListener('keydown', e=>{ if(e.key==='Escape'){ nav(false); document.querySelector('.modal')?.remove(); } });
$('tip').onclick = $('quick').onclick = ()=> pick.length ? sheet(false) : $('filter').scrollIntoView();
pressIn('cart', b=>{ pick=pick.filter(x=>x!==b.dataset.id); bar(); pick.length ? (cart(), sumUp()) : $('sheet').close(); });
$('pass').onclick = ()=>sheet(true); $('close').onclick = ()=>$('sheet').close(); $('again').onclick = ()=>$('done').close();
const why = e => ({ closed:'주문이 마감됐어요.', name_taken:'이미 제출된 이름이에요. 다른 기기에서 냈거나 동명이인이면 이름 뒤에 표시를 붙여 주세요.' })[e.message] || '제출하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.';
$('form').addEventListener('submit', async e=>{ e.preventDefault(); const name=$('name').value.trim().replace(/\s+/g,' '); if(!name){$('err').textContent='이름을 적어 주세요.';return}
  $('send').disabled=true; $('send').textContent='제출 중…'; $('err').textContent='';
  try { const items = passing ? [] : pick.map(i=>({ id:i, n:byId.get(i).n, t:byId.get(i).t })); await S.submit(name, items, passing?'':$('note').value.trim()); S.ls.set('mo_name',name);
    $('doneTitle').textContent=`${name}님, 제출됐어요`; $('doneText').textContent=(items.length?items.map(label).join(', '):'이번엔 안 마시는 걸로 적어 뒀어요')+' · 바꾸려면 같은 기기에서 같은 이름으로 다시 제출하세요.';
    pick=[]; $('note').value=''; bar(); $('sheet').close(); $('done').showModal();
  } catch(x){ $('err').textContent=why(x) } finally { $('send').disabled=false; $('send').textContent='제출하기' } });

/* 취합 화면: 주소 끝이 #admin 또는 #admin-<열쇠> */
const key = () => location.hash.slice(7);
let data = { open:true, orders:[] }, bought = new Set(S.ls.get('mo_bought', []));
function groups(){ const g=new Map(); for(const o of data.orders) for(const i of o.items||[]){ const k=`${i.t||''}|${i.n}`; if(!g.has(k)) g.set(k,{...i,k,who:[]}); g.get(k).who.push(o.name+(o.note?` (${o.note})`:'')); } return [...g.values()].sort((a,b)=>b.who.length-a.who.length||a.n.localeCompare(b.n,'ko')); }
const allIds = () => data.orders.flatMap(o=>(o.items||[]).map(i=>i.id));
function summary(){ const g=groups(), p=data.orders.filter(o=>!o.items?.length).map(o=>o.name); return `DS2 메뉴 취합 (총 ${g.reduce((s,x)=>s+x.who.length,0)}개)\n`+g.map(x=>`* ${label(x)} ${x.who.length}개 (${cost(Array(x.who.length).fill(x.id))}): ${x.who.join(', ')}`).join('\n')+`\n* 예상 금액: ${cost(allIds())} (삼성중앙역점 기준 참고가)`+(p.length?`\n* 안 마심: ${p.join(', ')}`:''); }
function drawAdmin(){ const g=groups(), O=[...data.orders].sort((a,b)=>a.name.localeCompare(b.name,'ko')), total=g.reduce((s,x)=>s+x.who.length,0);
  $('admin').innerHTML=`<h1>주문 취합</h1><div class="stats"><div><b>${O.length}/${CONFIG.people}</b><span>제출한 사람</span></div><div><b>${total}</b><span>살 개수</span></div><div><b>${g.length}</b><span>메뉴 종류</span></div></div>
  <p class="cost">예상 금액 <b>${cost(allIds())}</b><small>삼성중앙역점 기준 참고가예요. 샷 추가 같은 옵션 금액은 빠져 있어요.</small></p>
  <div class="tools"><button class="main" data-a="copy">주문 목록 복사</button><button data-a="open">${data.open?'주문 마감하기':'다시 주문받기'}</button><button data-a="load">새로고침</button><button data-a="clear">전체 비우기</button></div>
  <div class="cols"><section class="buy"><h2>사올 목록</h2>${g.map(x=>`<label><input type="checkbox" data-k="${esc(x.k)}" ${bought.has(x.k)?'checked':''}>${byId.has(x.id)?pic(byId.get(x.id)):''}<span class="t"><b>${nm(x)}</b><small>${ptext(x.id)}${price(x.id)&&x.who.length>1?` × ${x.who.length} = ${won(price(x.id)*x.who.length)}`:''}</small><small>${esc(x.who.join(', '))}</small></span><strong>${x.who.length}</strong></label>`).join('')||'<p class="none">아직 주문이 없어요.</p>'}</section>
  <section><h2>사람별 주문</h2><ul class="who">${O.map(o=>`<li><div><b>${esc(o.name)}</b><small>${o.items?.length?o.items.map(nm).join(', ')+' · '+cost(o.items.map(i=>i.id)):'안 마심'}${o.note?' · '+esc(o.note):''}</small></div><button class="del" data-n="${esc(o.name)}">삭제</button></li>`).join('')||'<li class="none">제출한 사람이 없어요.</li>'}</ul></section></div>`; }
async function load(){ if(adminBusy) return; try{ data=await S.list(key()); drawAdmin(); }catch(e){ $('admin').innerHTML=`<h1>주문 취합</h1><p class="none">${e.message==='bad_key'?'취합 주소가 맞지 않아요. 받은 주소를 끝까지 붙여 넣었는지 확인해 주세요.':'주문을 불러오지 못했어요. 잠시 뒤 새로고침해 주세요.'}</p>`; } }
$('admin').addEventListener('change', e=>{ const k=e.target.dataset.k; if(!k) return; e.target.checked?bought.add(k):bought.delete(k); S.ls.set('mo_bought',[...bought]); });
$('admin').addEventListener('click', async e=>{ const b=e.target.closest('button'); if(!b) return; const {a,n}=b.dataset;
  if(a==='copy'){ try{ await navigator.clipboard.writeText(summary()); b.textContent='복사했어요'; }catch{ b.textContent='복사하지 못했어요'; } adminBusy=true; setTimeout(()=>{adminBusy=false;drawAdmin()},1500); return; }
  if((a==='clear'||n) && !b.dataset.sure){ b.dataset.sure=1; b.textContent='정말 지울까요?'; adminBusy=true; setTimeout(()=>{ if(b.isConnected){adminBusy=false;drawAdmin()} },3000); return; }
  adminBusy=false; try{ if(a==='open') await S.setOpen(key(),!data.open); if(n) await S.remove(key(),n); if(a==='clear'){ await S.remove(key(),null); bought.clear(); S.ls.set('mo_bought',[]); } }catch{} load(); });
async function route(){ const ad=/^#admin(-|$)/.test(location.hash); $('admin').hidden=!ad; $('shop').hidden=ad; clearInterval(timer); bar(); scrollTo(0,0);
  if(ad){ load(); timer=setInterval(()=>document.hidden||load(),10000); $('state').textContent='취합 화면'+(S.demo?' (시험 모드)':''); }
  else { try{ isOpen=await S.status() }catch{} $('state').textContent=(isOpen?'주문받는 중':'주문 마감')+(S.demo?' (시험 모드)':''); } }
addEventListener('hashchange', route); filters(); list(); route();
}
