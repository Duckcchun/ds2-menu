{
const $ = id => document.getElementById(id), S = window.Store, M = window.MENU, byId = new Map(M.map(m=>[m.id,m]));
const esc = s => String(s??'').replace(/[&<>"']/g, c=>`&#${c.charCodeAt(0)};`), label = m => (m.t ? m.t+' ' : '') + m.n + (m.s ? ` (샷 추가 ${m.s})` : '');
const nm = m => (m.t ? `<span class="${m.t==='HOT'?'HOTt':'ICEt'}">${m.t==='HOT'?'HOT':'ICE'}</span> ` : '') + esc(m.n) + (m.s ? ` (샷 추가 ${m.s})` : '');
const won = n => n.toLocaleString('ko-KR')+'원', price = k => { const [i,s]=String(k).split('|'), p=window.PRICES[i]; return p && p+(+s||0)*CONFIG.shot; }, vid = i => i.s ? `${i.id}|${i.s}` : i.id, // 'id|2' = 샷 2개 추가한 메뉴
  ptext = i => price(i) ? won(price(i)) : '가격 확인 필요';
const cost = ids => { const no = ids.filter(i=>!price(i)).length, s = ids.reduce((a,i)=>a+(price(i)||0),0); return (s||!no ? won(s) : '')+(no ? `${s?' + ':''}가격 확인 필요 ${no}개` : ''); };
const known = ids => ids.reduce((a,i)=>a+(price(i)||0),0), basic = n => n*CONFIG.support, limit = n => S.limitOf(rest(), n, S.floorOf(replaced(), people.length?people:[''])), isOver = (ids,n) => known(ids)>limit(n); // 지원 한도를 넘으면 주문 전체가 개인 결제
const pic = m => `<img src="${esc(m.img)}" alt="" loading="lazy" referrerpolicy="no-referrer">`;
let roster = [], people = [], mine = [], pool = { spend:0, eat:0, pass:0 }, editing = S.ls.get('mo_edit', null), sure = false;
let shots = S.ls.get('mo_shots', {});
const full = () => pick.map(i=>vid({ id:i, s:shots[i] }));
let pick = S.ls.get('mo_pick', []).filter(i=>byId.has(i)), sel = new Set(), page = 1, passing = false, isOpen = true, timer, adminBusy = false;
const SIZE = 20, cats = [...new Set(M.map(m=>m.c))];
// 많이 찾는 기본 메뉴를 맨 앞에 (나머지는 공식 홈페이지 순서 그대로)
const TOP = ['ICE 아메리카노','HOT 아메리카노','ICE 카페라떼','HOT 카페라떼','ICE 바닐라라떼','HOT 바닐라라떼','ICE 할메가커피','ICE 메가리카노','ICE 카페모카','ICE 카라멜마끼아또','ICE 연유라떼','ICE 큐브라떼','ICE 콜드브루오리지널','ICE 디카페인 아메리카노','ICE 복숭아아이스티','ICE 딸기라떼','ICE 아이스초코','ICE 레몬에이드','ICE 쿠키프라페','ICE 플레인퐁크러쉬'];
const rank = m => { const i=TOP.indexOf(label(m)); return i<0 ? TOP.length : i; }; M.sort((a,b)=>rank(a)-rank(b));
const box = (v,on,t) => `<label class="checkbox"><input type="checkbox" value="${esc(v)}" ${on?'checked':''}><span class="mark"></span>${esc(t)}</label>`;
const tally = a => [...new Set(a)].map(x=>{ const c=a.filter(y=>y===x).length; return c>1 ? `${x} ×${c}` : x; }).join(', ');
function filters(){ $('cats').innerHTML = box('', !sel.size, '전체 상품보기') + cats.map(c=>box(c, sel.has(c), c)).join(''); }
function list(){
  const q = $('q').value.replace(/\s/g,'').toLowerCase();
  const a = M.filter(m=>(!sel.size||sel.has(m.c))&&(!q||(m.t+m.n+m.e).replace(/\s/g,'').toLowerCase().includes(q))), last = Math.max(1, Math.ceil(a.length/SIZE)); page = Math.min(page,last);
  $('list').innerHTML = a.slice((page-1)*SIZE, page*SIZE).map(m=>`<li data-id="${esc(m.id)}"><button class="card" aria-pressed="${pick.includes(m.id)}"><span class="ph">${pic(m)}${m.t?`<span class="tag ${m.t}">${m.t}</span>`:''}</span><b>${esc(m.n)}</b><small>${esc(m.e)}</small><span class="won${price(m.id)?'':' no'}">${ptext(m.id)}</span><span class="desc">${esc(m.d)}</span></button><button class="info" aria-label="${esc(m.n)} 상세 정보">i</button></li>`).join('') || '<li class="empty">찾는 메뉴가 없어요. 검색어나 분류를 바꿔 보세요.</li>';
  const from = Math.max(1, Math.min(page-3, last-6)), P = (p,t,on) => `<button data-p="${p}" ${on?'aria-current="page"':''}>${t}</button>`;
  $('pages').innerHTML = last<2 ? '' : P(1,'처음') + Array.from({length:Math.min(7,last)},(_,i)=>from+i).map(p=>P(p,p,p===page)).join('') + P(Math.min(last,page+1),'다음') + P(last,'마지막');
}
// 바꾸려는 내 주문은 빼고 한도를 계산
const replaced = () => mine.filter(o=>o.name===editing||o.people.some(n=>people.includes(n)));
function rest(){ const t={...pool}; for(const o of replaced()){ t.spend-=o.spend; t[o.pass?'pass':'eat']-=o.people.length; } return t; }
const limitText = n => won(limit(n));
function showPool(){ $('pool').innerHTML = `지금 1명 지원 한도 <b>${won(S.limitOf(pool,1,CONFIG.support))}</b><small>남은 예산을 아직 안 낸 분들끼리 똑같이 나눈 금액이에요</small>`; if($('sheet').open) sumUp(); }
async function loadPool(){ try{ pool = await S.pool(); showPool(); }catch{} }
const what = o => o.items?.length ? tally(o.items.map(label)) : '안 마실래요', owned = o => what(o)+(o.own?' · 개인 결제':'');
function tip(){ const n=pick.length, m=!n && !editing && mine.length; $('tip').hidden = !$('admin').hidden || (!n && !editing && !m && $('filter').getBoundingClientRect().top<innerHeight*.6);
  $('tip').textContent = editing ? '주문 변경 중이에요. 눌러서 저장하세요' : n ? `${n}개 골랐어요. 눌러서 제출하세요` : m ? `제출 완료 · ${mine.length>1 ? `주문 ${mine.length}건` : owned(mine[0])}` : '메뉴 고르러 가기'; }
addEventListener('scroll', tip, {passive:true});
function bar(){ for(const i in shots) if(!pick.includes(i)) delete shots[i]; S.ls.set('mo_shots', shots); S.ls.set('mo_pick', pick); S.ls.set('mo_edit', editing); $('quick').hidden = !$('admin').hidden; $('quick').classList.toggle('on', !!(pick.length||editing||mine.length)); $('quickText').textContent = editing ? `변경 ${pick.length}` : pick.length ? `주문 ${pick.length}` : mine.length ? (isOpen ? '주문 변경' : '주문 마감') : 'QUICK';
  tip();
  document.querySelectorAll('#list li[data-id]').forEach(l=>l.querySelector('.card').setAttribute('aria-pressed', pick.includes(l.dataset.id))); }
function detail(li){ document.querySelector('.modal')?.remove(); const m=byId.get(li.dataset.id);
  li.insertAdjacentHTML('beforeend', `<div class="modal" role="dialog" aria-label="${esc(m.n)}"><div class="up"><button class="mx" aria-label="닫기"></button><h3>${esc(m.n)}</h3><p class="en">${esc(m.e)}</p><p><strong>${ptext(m.id)}</strong></p><p>${m.v.map(esc).join('<br>')}</p><p>${esc(m.d)}</p><p class="al">${esc(m.a)}</p></div><ul>${m.u.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`); li.querySelector('.mx').focus({preventScroll:true}); }
function cart(){ $('sheetTitle').textContent = passing ? '이번엔 안 마셔요' : editing ? '주문 변경' : '주문 확인'; $('note').hidden = document.querySelector('label[for=note]').hidden = passing;
  $('cart').innerHTML = passing ? '' : [...new Set(pick)].map(i=>`<li>${pic(byId.get(i))}<span>${nm(byId.get(i))}<em>${ptext(vid({id:i,s:shots[i]}))}</em></span><div class="qty"><button type="button" data-id="${esc(i)}" data-d="-1" aria-label="${esc(byId.get(i).n)} 하나 빼기">−</button><b>${pick.filter(x=>x===i).length}</b><button type="button" data-id="${esc(i)}" data-d="1" aria-label="${esc(byId.get(i).n)} 하나 더하기">+</button></div>${byId.get(i).g===1&&price(i)?`<div class="shot"><span>샷 추가 <small>+${won(CONFIG.shot)}</small></span><div class="qty"><button type="button" data-id="${esc(i)}" data-s="-1" aria-label="${esc(byId.get(i).n)} 샷 빼기">−</button><b>${shots[i]||0}</b><button type="button" data-id="${esc(i)}" data-s="1" aria-label="${esc(byId.get(i).n)} 샷 더하기">+</button></div></div>`:''}</li>`).join('') || '<li class="none">고른 메뉴가 없어요. 메뉴를 골라 주세요.</li>'; }
function who(){ $('who').innerHTML = roster.map(n=>`<button type="button" aria-pressed="${people.includes(n)}">${esc(n)}</button>`).join('') || '<p>이름을 불러오는 중이에요…</p>'; }
function sumUp(){ const n = people.length, o = !!n && isOver(full(),n); $('sum').classList.toggle('over', o); $('sum').innerHTML = passing ? '' : `예상 금액 ${cost(full())}<small>${n ? `${n}명 지원 한도 ${limitText(n)}${o ? ' · <b>개인 결제</b>' : ''}` : `지금 1명당 ${won(limit(1))}까지 지원돼요`}</small>`; }
function again(){ const a=people.filter(n=>mine.some(o=>o.name!==editing&&o.people.includes(n))); $('dup').textContent = a.length ? `${a.join(', ')}님은 이 기기에서 제출한 적이 있어요. 다시 제출하면 전 주문은 지워지고 이번 주문으로 바뀌어요.` : ''; }
const fail = t => { $('err').textContent=t; $('err').scrollIntoView({block:'center'}); };
async function names(){ try{ roster = await S.roster(); people = roster.filter(n=>people.includes(n)); who(); sumUp(); }catch{ $('who').innerHTML='<p>이름을 불러오지 못했어요. 창을 닫았다가 다시 열어 주세요.</p>'; } }
const sendText = () => editing ? '변경하기' : '제출하기';
async function refresh(){ try{ [isOpen, mine, pool] = await Promise.all([S.status(), S.mine(), S.pool()]); if(editing && !mine.some(o=>o.name===editing)){ editing=null; } }catch{} bar(); showPool(); }
function stopEdit(){ editing=null; pick=[]; people=[]; shots={}; $('note').value=''; bar(); }
function edit(o){ editing=o.name; pick=(o.items||[]).map(i=>i.id).filter(i=>byId.has(i)); shots=Object.fromEntries((o.items||[]).filter(i=>i.s).map(i=>[i.id,i.s])); people=[...o.people]; $('note').value=o.note||''; bar(); sheet(false); }
async function act(){ if(pick.length||editing) return sheet(false); if(!mine.length) return $('filter').scrollIntoView(); await refresh(); if(!mine.length) return $('filter').scrollIntoView();
  if(!isOpen){ $('doneTitle').textContent='주문이 마감됐어요'; $('doneText').textContent='내 주문: '+mine.map(o=>`${o.people.join(', ')} ${owned(o)}`).join(' / '); return $('done').showModal(); }
  if(mine.length===1) return edit(mine[0]);
  $('whichList').innerHTML=mine.map((o,i)=>`<button type="button" class="alt" data-i="${i}"><b>${esc(o.people.join(', '))}</b><small>${esc(owned(o))}</small></button>`).join(''); $('which').showModal(); }
function sheet(p){ passing = p; $('more').hidden = !editing; $('send').textContent = sendText(); if(editing && !people.length) people=[...(mine.find(o=>o.name===editing)?.people||[])]; $('err').textContent = isOpen ? '' : '주문이 마감됐어요.'; $('send').disabled = !isOpen; cart(); who(); sumUp(); again(); if(!roster.length) names(); $('sheet').showModal(); loadPool(); }
const pressIn = (id,f) => $(id).addEventListener('click', e=>{ const b=e.target.closest('button'); if(b) f(b); });
$('cats').addEventListener('change', e=>{ const v=e.target.value; v ? (sel.has(v)?sel.delete(v):sel.add(v)) : sel.clear(); if(sel.size===cats.length) sel.clear(); page=1; filters(); list(); });
$('q').addEventListener('input', ()=>{page=1;list()});
pressIn('pages', b=>{ page=+b.dataset.p; list(); $('filter').scrollIntoView(); });
$('list').addEventListener('click', e=>{ const li=e.target.closest('#list > li[data-id]'); if(!li) return;
  if(e.target.closest('.mx')) return li.querySelector('.modal').remove(); if(e.target.closest('.modal')) return; if(e.target.closest('.info')) return detail(li);
  if(!e.target.closest('.card')) return; const i=li.dataset.id; pick.includes(i) ? pick=pick.filter(x=>x!==i) : pick.push(i); bar(); });
const nav = v => $('nav').classList.toggle('on', v);
$('menuOpen').onclick = ()=>nav(true); $('menuClose').onclick = ()=>nav(false);
$('nav').addEventListener('click', e=>{ const b=e.target.closest('[data-go]'); if(!b) return; nav(false); const g=b.dataset.go;
  if(g==='pass') return sheet(true); if(g==='cart') return act();
  sel=new Set(g==='all'?[]:M.filter(m=>m.g===+g).map(m=>m.c)); page=1; filters(); list(); $('filter').scrollIntoView(); });
addEventListener('keydown', e=>{ if(e.key==='Escape'){ nav(false); document.querySelector('.modal')?.remove(); } });
$('tip').onclick = $('quick').onclick = act;
$('addMenu').onclick = ()=>{ $('sheet').close(); $('filter').scrollIntoView(); }; $('undo').onclick = ()=>{ $('sheet').close(); stopEdit(); }; $('whichClose').onclick = ()=>$('which').close();
pressIn('whichList', b=>{ $('which').close(); edit(mine[+b.dataset.i]); });
document.addEventListener('visibilitychange', ()=>document.hidden || document.querySelector('dialog[open]') || refresh());
pressIn('cart', b=>{ const {id:i,d,s}=b.dataset; const back=()=>[...$('cart').querySelectorAll('button')].find(x=>x.dataset.id===i&&x.dataset.d===d&&x.dataset.s===s)?.focus();
  if(s){ shots[i]=Math.max(0,Math.min(5,(shots[i]||0)+ +s)); if(!shots[i]) delete shots[i]; bar(); cart(); sumUp(); return back(); }
  pick.splice(pick.indexOf(i), d==='1'?0:1, ...(d==='1'?[i]:[])); bar(); if(!pick.length && !editing) return $('sheet').close(); cart(); sumUp(); back(); });
pressIn('who', b=>{ const n=b.textContent, on=!people.includes(n); if(!roster.includes(n)) return; people = roster.filter(x=>x===n ? on : people.includes(x)); b.setAttribute('aria-pressed', on); $('err').textContent=''; sumUp(); again(); });
$('pass').onclick = ()=>sheet(true); $('close').onclick = ()=>$('sheet').close(); $('again').onclick = ()=>$('done').close();
$('overBack').onclick = ()=>$('over').close(); $('overGo').onclick = ()=>{ $('over').close(); sure=true; $('form').requestSubmit(); };
const why = e => ({ closed:'주문이 마감됐어요.', name_taken:'고른 사람 중에 다른 기기에서 이미 제출한 사람이 있어요. 바꾸려면 취합하는 사람에게 기존 주문을 지워 달라고 해 주세요.', partial:'여러 명이 같이 제출한 주문이에요. 그때 고른 사람을 모두 골라서 다시 제출해 주세요.' })[e.message] || '제출하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.';
$('form').addEventListener('submit', async e=>{ e.preventDefault(); const agreed=sure, n=people.length; sure=false;
  if(!n){ return fail('이름을 골라 주세요.'); }
  if(!passing && !pick.length) return fail('메뉴를 골라 주세요.');
  if(!passing && !Object.keys(shots).length && /샷[^,]{0,6}추가/.test($('note').value)) return fail('샷 추가는 메뉴 아래 "샷 추가" 버튼으로 골라 주세요. 그래야 금액에 반영돼요.');
  if(!passing && pick.length>n*CONFIG.max){ return fail(`한 사람당 ${CONFIG.max}개까지 주문할 수 있어요.`); }
  const askOwn = late => { $('overText').innerHTML=`${limit(n)<basic(n)?'전에 남긴 금액은 다른 분들 한도에 나눠졌어요.<br>':late?'방금 다른 주문이 들어와서 한도가 바뀌었어요.<br>':''}지금 ${n}명 지원 한도는 ${won(limit(n))}인데<br>고른 메뉴는 ${won(known(full()))}이에요.<br>한도를 넘으면 주문 전체를<br>개인 결제로 구매해야 해요.<br>이대로 주문할까요?`; $('over').showModal(); };
  if(!passing && !agreed && isOver(full(),n)) return askOwn();
  $('send').disabled=true; $('send').textContent='제출 중…'; $('err').textContent='';
  try { const items = passing ? [] : pick.map(i=>({ id:i, n:byId.get(i).n, t:byId.get(i).t, ...(shots[i]&&{ s:shots[i] }) })); await S.submit(people, items, passing?'':$('note').value.trim(), editing, agreed); const changed=editing; 
    $('doneTitle').textContent=`${people.join(', ')}님, ${changed?'주문을 바꿨어요':'제출됐어요'}`; const who=[...people]; const text=items.length?tally(items.map(label)):'이번엔 안 마시는 걸로 적어 뒀어요';
    stopEdit(); await refresh(); const o=mine.find(o=>o.people.includes(who[0]));
    $('doneText').textContent=text+(o?.own?' · 개인 결제':o&&!o.pass&&o.spend<basic(o.people.length)?` · 남은 ${won(basic(o.people.length)-o.spend)}은 다른 분들 한도에 나눠져요`:'')+' · 바꾸려면 오른쪽 아래 주문 변경 버튼을 누르세요.'; $('sheet').close(); $('done').showModal();
  } catch(x){ if(x.message==='over'){ await refresh(); askOwn(true); } else fail(why(x)) } finally { $('send').disabled=false; $('send').textContent=sendText() } });

/* 취합 화면: 주소 끝이 #admin 또는 #admin-<열쇠> */
const key = () => location.hash.slice(7);
let data = { open:true, pool:0, roster:[], orders:[] }, bought = new Set(S.ls.get('mo_bought', []));
function groups(){ const g=new Map(); for(const o of data.orders) for(const i of o.items||[]){ const k=`${i.t||''}|${i.n}${i.s?`|${i.s}`:''}`; if(!g.has(k)) g.set(k,{...i,k,who:[]}); g.get(k).who.push(o.name+(o.note?` (${o.note})`:'')); } return [...g.values()].sort((a,b)=>b.who.length-a.who.length||a.n.localeCompare(b.n,'ko')); }
const ids = o => (o.items||[]).map(vid), own = o => o.own, done = () => data.roster.filter(n=>data.orders.some(o=>o.people.includes(n))), left = () => data.roster.filter(n=>!done().includes(n));
const split = v => cost(data.orders.filter(o=>own(o)===v).flatMap(ids)), hasOwn = () => data.orders.some(own), allIds = () => data.orders.flatMap(ids);
function summary(){ const g=groups(), p=data.orders.filter(o=>!o.items?.length).map(o=>o.name); return `DS2 메뉴 취합 (총 ${g.reduce((s,x)=>s+x.who.length,0)}개)\n`+g.map(x=>`* ${label(x)} ${x.who.length}개 (${cost(Array(x.who.length).fill(vid(x)))}): ${tally(x.who)}`).join('\n')+`\n* 예상 금액: ${cost(allIds())} (삼성중앙역점 기준 참고가)`+(hasOwn()?`\n* 지원 금액: ${split(false)}\n* 개인 결제: ${data.orders.filter(own).map(o=>`${o.name} ${cost(ids(o))}`).join(' / ')}`:'')+(left().length?`\n* 아직 안 낸 사람: ${left().join(', ')}`:'')+(p.length?`\n* 안 마심: ${p.join(', ')}`:''); }
function drawAdmin(){ const g=groups(), O=[...data.orders].sort((a,b)=>a.name.localeCompare(b.name,'ko')), total=g.reduce((s,x)=>s+x.who.length,0);
  $('admin').innerHTML=`<h1>주문 취합</h1><div class="stats"><div><b>${done().length}/${data.roster.length}</b><span>제출한 사람</span></div><div><b>${total}</b><span>살 개수</span></div><div><b>${g.length}</b><span>메뉴 종류</span></div></div>
  <p class="cost">예상 금액 <b>${cost(allIds())}</b><span>지원 ${split(false)}${hasOwn()?` · 개인 결제 ${split(true)}`:''} / 전체 예산 ${won(basic(CONFIG.head))}</span><span>지금 1명 지원 한도 ${won(CONFIG.support+data.pool)}</span><small>삼성중앙역점 기준 참고가예요. 샷 추가는 1개 ${won(CONFIG.shot)}으로 계산했어요.</small></p>
  ${left().length?`<p class="left"><b>아직 안 낸 사람 ${left().length}명</b> ${esc(left().join(', '))}</p>`:''}
  <div class="tools"><button class="main" data-a="copy">주문 목록 복사</button><button data-a="open">${data.open?'주문 마감하기':'다시 주문받기'}</button><button data-a="load">새로고침</button><button data-a="clear">전체 비우기</button></div>
  <div class="cols"><section class="buy"><h2>사올 목록</h2>${g.map(x=>`<label><input type="checkbox" data-k="${esc(x.k)}" ${bought.has(x.k)?'checked':''}>${byId.has(x.id)?pic(byId.get(x.id)):''}<span class="t"><b>${nm(x)}</b><small>${ptext(vid(x))}${price(x.id)&&x.who.length>1?` × ${x.who.length} = ${won(price(vid(x))*x.who.length)}`:''}</small><small>${esc(tally(x.who))}</small></span><strong>${x.who.length}</strong></label>`).join('')||'<p class="none">아직 주문이 없어요.</p>'}</section>
  <section><h2>사람별 주문</h2><ul class="who">${O.map(o=>`<li><div><b>${esc(o.name)}</b><small>${o.items?.length?tally(o.items.map(nm))+' · '+cost(ids(o))+(own(o)?' · <em>개인 결제</em>':''):'안 마심'}${o.note?' · '+esc(o.note):''}</small></div><button class="del" data-n="${esc(o.name)}">삭제</button></li>`).join('')||'<li class="none">제출한 사람이 없어요.</li>'}</ul></section></div>`; }
async function load(){ if(adminBusy) return; try{ data=await S.list(key()); drawAdmin(); }catch(e){ $('admin').innerHTML=`<h1>주문 취합</h1><p class="none">${e.message==='bad_key'?'취합 주소가 맞지 않아요. 받은 주소를 끝까지 붙여 넣었는지 확인해 주세요.':'주문을 불러오지 못했어요. 잠시 뒤 새로고침해 주세요.'}</p>`; } }
$('admin').addEventListener('change', e=>{ const k=e.target.dataset.k; if(!k) return; e.target.checked?bought.add(k):bought.delete(k); S.ls.set('mo_bought',[...bought]); });
$('admin').addEventListener('click', async e=>{ const b=e.target.closest('button'); if(!b) return; const {a,n}=b.dataset;
  if(a==='copy'){ try{ await navigator.clipboard.writeText(summary()); b.textContent='복사했어요'; }catch{ b.textContent='복사하지 못했어요'; } adminBusy=true; setTimeout(()=>{adminBusy=false;drawAdmin()},1500); return; }
  if((a==='clear'||n) && !b.dataset.sure){ b.dataset.sure=1; b.textContent='정말 지울까요?'; adminBusy=true; setTimeout(()=>{ if(b.isConnected){adminBusy=false;drawAdmin()} },3000); return; }
  adminBusy=false; try{ if(a==='open') await S.setOpen(key(),!data.open); if(n) await S.remove(key(),n); if(a==='clear'){ await S.remove(key(),null); bought.clear(); S.ls.set('mo_bought',[]); } }catch{} load(); });
async function route(){ const ad=/^#admin(-|$)/.test(location.hash); $('admin').hidden=!ad; $('shop').hidden=ad; clearInterval(timer); bar(); scrollTo(0,0);
  if(ad){ load(); timer=setInterval(()=>document.hidden||load(),10000); $('state').textContent='취합 화면'+(S.demo?' (시험 모드)':''); }
  else { timer=setInterval(()=>document.hidden||loadPool(),8000); await refresh(); $('state').textContent=(isOpen?'주문받는 중':'주문 마감')+(S.demo?' (시험 모드)':''); } }
addEventListener('hashchange', route); filters(); list(); route(); names();
}
