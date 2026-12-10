document.documentElement.classList.add('js');
{
/* always open at the top: no remembered scroll, no #section in the address */
try{history.scrollRestoration='manual'}catch(e){}
if(location.hash){try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}}
scrollTo(0,0);{let moved=false;const m=()=>{moved=true};['wheel','touchstart','keydown','pointerdown'].forEach(t=>addEventListener(t,m,{once:true,passive:true}));addEventListener('load',()=>{if(!moved)scrollTo(0,0)})}
/* in-page links scroll smoothly without writing the section into the address */
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;const id=a.getAttribute('href').slice(1);const t=id&&document.getElementById(id);if(!t)return;e.preventDefault();t.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})});

/* anti-clickjacking: the public site must not be shown inside someone else's frame */
if(window.top!==window.self&&/\.github\.io$/.test(location.hostname)){document.documentElement.style.visibility='hidden';try{window.top.location.replace(location.href)}catch(e){}}
const WA='https://wa.me/77781866604?text=';
const enc=s=>encodeURIComponent(s);
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;

/* device class: phones, tablets and weak laptops get the light version */
const LITE=matchMedia('(max-width: 900px), (pointer: coarse)').matches||(navigator.deviceMemory||8)<=2;
window.AQUA_LITE=LITE;
const loadJS=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)});
let p3=null;const load3D=()=>p3||(p3=loadJS('js/three.min.js').then(()=>loadJS('js/aqua3d.js')).catch(()=>{['#aqStage','#trStage'].forEach(s=>$(s).classList.remove('loading'))}));
{const go=()=>{if(window.THREE)return;['#aqStage','#trStage'].forEach(s=>$(s).classList.add('loading'));load3D()};
document.querySelectorAll('.go3d').forEach(b=>b.addEventListener('click',go));
['#aqStage','#trStage'].forEach(s=>$(s).addEventListener('pointerdown',go));
['#kits','.cust','#titems','#fishbox'].forEach(s=>$(s).addEventListener('click',go));
const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();go()}},{rootMargin:'300px'});['#aqStage','#trStage'].forEach(s=>io.observe($(s)));
addEventListener('load',()=>setTimeout(go,300));}

/* open status, Almaty UTC+5 */
const DAYS=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
const st=()=>{const n=new Date(Date.now()+5*3600e3);const h=n.getUTCHours(),m=n.getUTCMinutes(),d=(n.getUTCDay()+6)%7;const open=h>=10&&h<19;
document.querySelectorAll('[data-status]').forEach(e=>{e.classList.toggle('open',open);e.classList.toggle('closed',!open);e.textContent=open?'Сейчас открыто':'Сейчас закрыто'});
const left=open?(19*60-(h*60+m)):0;$('#nowtxt').textContent=open?`До закрытия ${Math.floor(left/60)} ч ${left%60} мин`:'Откроемся в 10:00';
$('#week').innerHTML=DAYS.map((x,i)=>`<span class="${i===d?'t':''}" title="${x}: 10:00–19:00">${x}</span>`).join('')};
st();setInterval(st,60000);

/* ---------- studio: kits + customisation ---------- */
const KITS={
'12':{n:'12 л',p:'18 000 ₸',full:'18 000 ₸',gift:'5 рыбок в подарок',inc:['Аквариум 12 литров','Фильтр','Сифон','Корм на неделю','Всё для старта']},
'19':{n:'19 л',p:'цена в WhatsApp',full:'Цена по запросу',gift:'Рыбки в подарок',inc:['Аквариум 19 литров','Фильтр','Лампа','Камушки и декор','Корм, сачок, сифон','Инструкция по уходу']},
'36':{n:'36 л',p:'45–52 тыс ₸',full:'45 000–52 000 ₸',gift:'15 рыбок в подарок',tag:'Хит',inc:['Аквариум 36 литров','Фильтр','Освещение','Декор','Сачок','Шланг для замены воды','Корм на неделю','Инструкция по уходу']},
'big':{n:'Больше',p:'под заказ',full:'Под заказ',gift:'Большой набор рыбок',inc:['Аквариум нужного литража','Подбор оборудования','Оформление под ключ','Консультации после запуска']}};
const OPT={
gr:[['white','Белый песок','#f4efe4'],['color','Цветные камушки','conic-gradient(#ff6a9e 0 25%,#ffd23f 0 50%,#36b6e8 0 75%,#7be07b 0)'],['nat','Гравий','#b9a58a'],['black','Чёрный','#3d4250']],
bg:[['plants','Растения','linear-gradient(#5fb9d6,#1f6b52)'],['blue','Синий','linear-gradient(#1d78c9,#0b3f86)'],['none','Без фона','#fff']],
dec:[['pine','Домик-ананас'],['panda','Панда'],['coral','Кораллы'],['bonsai','Бонсай'],['ship','Кораблик'],['stones','Камни'],['plants','Живые растения'],['grot','Грот']]};
const BS={vol:'36',gr:'white',bg:'plants',dec:['pine','coral','plants'],lt:'on'};
/* saved state is validated against known values only (nothing foreign reaches the page) */
const okv=(k,x)=>OPT[k].some(o=>o[0]===x);
try{const v=JSON.parse(localStorage.getItem('aqua-builder')||'null');if(v&&typeof v==='object'){if(KITS[v.vol])BS.vol=String(v.vol);['gr','bg'].forEach(k=>{if(okv(k,v[k]))BS[k]=v[k]});if(Array.isArray(v.dec))BS.dec=v.dec.filter(x=>okv('dec',x)).slice(0,8);if(v.lt==='on'||v.lt==='off')BS.lt=v.lt}}catch(e){}
$('#kits').innerHTML=Object.entries(KITS).map(([k,v])=>`<button type="button" class="kit" role="radio" data-v="${k}" aria-checked="false">${v.tag?`<span class="tag">${v.tag}</span>`:''}<b>${v.n}</b><span class="pr">${v.p}</span><span class="gf">${v.gift}</span></button>`).join('');
document.querySelectorAll('.cust [data-g]').forEach(box=>{const k=box.dataset.g,multi=k==='dec';
box.innerHTML=OPT[k].map(([v,l,c])=>`<label><input type="${multi?'checkbox':'radio'}" name="o-${k}" value="${v}"><span>${c?`<i style="background:${c}"></i>`:''}${l}</span></label>`).join('')});
const tankMini=(w,h,fish)=>{let s=`<svg viewBox="0 0 ${w+8} ${h+14}" aria-hidden="true"><defs><linearGradient id="mg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8f7fd"/><stop offset="1" stop-color="#8fd3ef"/></linearGradient></defs><rect x="2" y="2" width="${w+4}" height="6" rx="2" fill="#1b2942"/><rect x="4" y="8" width="${w}" height="${h}" fill="url(#mg)" stroke="#1b2942" stroke-width="2.5"/><rect x="4" y="${h-2}" width="${w}" height="10" fill="#efe2c8"/><rect x="0" y="${h+8}" width="${w+8}" height="6" rx="2" fill="#1b2942"/>`;
for(let i=0;i<fish;i++){const x=18+((i*37)%(w-40)),y=16+((i*23)%(h-34));s+=`<use href="#fishS" x="${x}" y="${y}" width="14" height="7" fill="${['#f5a442','#ff6a3c','#ffd23f'][i%3]}"/>`}return s+'</svg>'};
const MINI={'12':[110,72,5],'19':[140,84,8],'36':[180,100,15],'big':[220,120,20]};
const label=(k,v)=>OPT[k].find(x=>x[0]===v)[1];
const renderAq=()=>{
document.querySelectorAll('.kit').forEach(b=>b.setAttribute('aria-checked',b.dataset.v===BS.vol));
const K=KITS[BS.vol];
$('#incl').innerHTML=K.inc.map(x=>`<li>${x}</li>`).join('')+`<li class="g">${K.gift}</li>`;
document.querySelectorAll('input[name=o-gr]').forEach(i=>i.checked=i.value===BS.gr);
document.querySelectorAll('input[name=o-bg]').forEach(i=>i.checked=i.value===BS.bg);
document.querySelectorAll('input[name=o-dec]').forEach(i=>i.checked=BS.dec.includes(i.value));
$('#lt').checked=BS.lt!=='off';
$('#buyName').textContent=BS.vol==='big'?'Аквариум больше 36 л':`Комплект ${K.n}`;$('#buyPrice').textContent=K.full;
const items=[BS.vol==='big'?'Аквариум больше 36 л':`Комплект ${K.n}`,`Грунт: ${label('gr',BS.gr).toLowerCase()}`,`Фон: ${label('bg',BS.bg).toLowerCase()}`,...BS.dec.map(d=>label('dec',d)),BS.lt==='off'?'Без подсветки':'С подсветкой'];
const fn=window.AQUA&&window.AQUA.fishNames?window.AQUA.fishNames():[];if(fn.length)items.push('Рыбки: '+fn.join(', '));
$('#buySend').href=WA+enc(`Здравствуйте! Хочу аквариум, собрал(а) на сайте:\n${items.map(x=>'— '+x).join('\n')}\nПодскажите цену и наличие.`);
const [w,h,f]=MINI[BS.vol];$('#aqFallback').innerHTML=tankMini(w,h,f);
if(window.AQUA&&window.AQUA.kindsFor)BS.kinds=window.AQUA.kindsFor(BS.vol);
try{localStorage.setItem('aqua-builder',JSON.stringify(BS))}catch(e){}
window.dispatchEvent(new CustomEvent('aqua:b',{detail:{...BS,dec:[...BS.dec]}}))};
$('#kits').addEventListener('click',e=>{const b=e.target.closest('.kit');if(b){BS.vol=b.dataset.v;renderAq()}});
$('#kits').addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const ks=Object.keys(KITS),i=ks.indexOf(BS.vol),n=(i+(e.key==='ArrowRight'||e.key==='ArrowDown'?1:-1)+ks.length)%ks.length;BS.vol=ks[n];renderAq();document.querySelector(`.kit[data-v="${ks[n]}"]`).focus()});
document.querySelector('.cust').addEventListener('change',e=>{const t=e.target;if(t.id==='lt'){BS.lt=t.checked?'on':'off'}else{const k=t.name.slice(2);if(k==='dec')BS.dec=[...document.querySelectorAll('input[name=o-dec]:checked')].map(i=>i.value);else BS[k]=t.value}renderAq()});
window.AQUA={BS,render:()=>renderAq()};
renderAq();

/* ---------- fish picker: species from our reel "Каких рыбок выбрать?" ---------- */
(()=>{
const SP={
neon:{n:'Неон',g:'peace',t:'Мирные',size:'3–4 см',tank:'от 20 л',temper:'Мирный, держится стайкой',keep:'Стайка от 8 рыбок',about:'Маленькая рыбка с голубой светящейся полосой. В стае неоны двигаются вместе, это очень красиво.',k:{neon:8},w:34},
tern:{n:'Тернеция',g:'peace',t:'Мирные',size:'5–6 см',tank:'от 30 л',temper:'Мирная, подвижная',keep:'Группа от 5 рыбок',about:'Высокая серебристая тетра с чёрной «юбкой». Неприхотливая и спокойная к соседям своего размера.',k:{tern:5},w:40},
glo:{n:'Тернеция GloFish',g:'peace',t:'Мирные',size:'5–6 см',tank:'от 30 л',temper:'Мирная, подвижная',keep:'Группа от 6 рыбок',about:'Розовые, зелёные и синие светящиеся тетры. Под голубой лампой ярко светятся.',k:{glo_pink:2,glo_green:2,glo_blue:2},w:40},
guppy:{n:'Гуппи',g:'peace',t:'Мирные',size:'3–5 см',tank:'от 10 л',temper:'Мирные, живородящие',keep:'Несколько рыбок',about:'Маленькие рыбки с пышными яркими хвостами. Хороший выбор для первого аквариума.',k:{guppy:4},w:34},
anc:{n:'Анциструс',g:'any',t:'Уживается со всеми',size:'8–12 см',tank:'от 50 л',temper:'Мирный, донный сом',keep:'1–2 рыбки',about:'Сомик-присоска: живёт у дна, чистит стёкла и коряги от налёта. Уживается и с мирными рыбками, и с цихлидами.',k:{anc:1},w:54},
malawi:{n:'Малавийские цихлиды',g:'afr',t:'Цихлиды · Африка',size:'8–12 см',tank:'от 150 л',temper:'Агрессивные, делят территорию',keep:'Группа, много камней и укрытий',about:'Яркие жёлтые и синие цихлиды из озера Малави. За ними интересно наблюдать: постоянно выясняют, кто где живёт.',k:{malawi_y:3,malawi_b:3},w:62,big:1},
barb:{n:'Суматранский барбус',g:'peace',t:'Стайные · бойкие',size:'',tank:'',temper:'Бойкий и шустрый, гоняет соседей',keep:'Стайка от 6 рыбок',about:'Золотистая рыбка с чёрными полосами и красными плавниками. Есть и светящиеся зелёные GloFish. В стае ведёт себя спокойнее.',k:{barb:6},w:40},
sword:{n:'Меченосец',g:'peace',t:'Мирные · живородящие',size:'',tank:'',temper:'Мирный, подвижный',keep:'Один самец и несколько самок',about:'Яркая оранжевая рыбка. У самца нижняя часть хвоста вытянута в длинный «меч». Неприхотливый, подходит новичкам.',k:{sword:3},w:44},
lemon:{n:'Лимонная цихлида',g:'afr',t:'Цихлиды · Танганьика',size:'',tank:'',temper:'Охраняет свою территорию',keep:'Пара, много камней и укрытий',about:'Небольшая ярко-жёлтая цихлида из озера Танганьика. Живёт среди камней и защищает свой уголок.',k:{lemon:2},w:50},
julido:{n:'Юлидохромис',g:'afr',t:'Цихлиды · Танганьика',size:'',tank:'',temper:'Спокойный, но держит территорию',keep:'Пара, камни и щели',about:'Вытянутая цихлида с тёмными продольными полосами. Плавает у камней, часто вниз головой или боком.',k:{julido:2},w:50},
frontosa:{n:'Фронтоза',g:'afr2',t:'Цихлиды · Африка',size:'до 30 см',tank:'от 300 л',temper:'Спокойная, но крупная',keep:'Группа в большом аквариуме',about:'Крупная полосатая цихлида с «шишкой» на лбу. Мелкую рыбу воспринимает как корм.',k:{frontosa:3},w:92,big:1},
tilapia:{n:'Тиляпия',g:'afr3',t:'Цихлиды · Африка',size:'20–30 см',tank:'от 200 л',temper:'Агрессивная, крупная',keep:'Пара или группа одного вида',about:'Крупная и драчливая цихлида. Нужен просторный аквариум и прочный декор.',k:{tilapia:2},w:84,big:1},
severum:{n:'Северум',g:'amer',t:'Цихлиды · Америка',size:'до 20 см',tank:'от 200 л',temper:'Агрессивный при защите территории',keep:'Пара или небольшая группа',about:'Американская цихлида с высоким круглым телом. Спокойнее многих цихлид, но мелких рыбок съест.',k:{severum:2},w:82,big:1}};
const IDS=Object.keys(SP);
const SMALL=['neon','tern','glo','guppy','barb','sword'];
/* compatibility: [level, why] — 0 ok, 1 careful, 2 no */
const pairs={};const set=(a,b,l,w)=>{pairs[a+'|'+b]=pairs[b+'|'+a]=[l,w]};
SMALL.forEach(a=>['malawi','frontosa','tilapia','severum','lemon','julido'].forEach(b=>set(a,b,2,'Цихлиды крупные и агрессивные: мелких рыбок загоняют или съедят.')));
['tern','glo'].forEach(a=>set(a,'guppy',1,'Тернеции могут обкусывать пышные хвосты гуппи.'));
set('malawi','frontosa',1,'Обе из Африки, но фронтоза крупнее и может съесть мелких малавийцев. Нужен очень большой аквариум.');
set('malawi','tilapia',1,'Тиляпия крупная и драчливая. Лучше держать отдельно.');
set('frontosa','tilapia',1,'Две крупные цихлиды будут постоянно делить территорию.');
['malawi','frontosa','tilapia','lemon','julido'].forEach(a=>set(a,'severum',2,'Американские и африканские цихлиды живут в разной воде и не уживаются вместе.'));
set('barb','guppy',2,'Барбусы обкусывают длинные хвосты гуппи.');
set('barb','neon',1,'Барбусы бойкие и могут гонять неонов. Нужна большая стайка и много места.');
set('barb','sword',1,'Барбусы могут щипать плавники меченосцам.');
['lemon','julido'].forEach(a=>{set(a,'frontosa',1,'Все из Танганьики, но крупная фронтоза может съесть мелких цихлид.');set(a,'malawi',1,'Малавийцы активнее и могут затравить. Нужно много камней и места.');set(a,'tilapia',2,'Тиляпия слишком крупная и драчливая для них.')});
const cmp=(a,b)=>a===b?[0,'']:pairs[a+'|'+b]||[0,'Хорошо уживаются вместе.'];

/* drawings: nose to the right */
let uid=0;
const draw=id=>{const u='f'+(uid++);let b='',d='';
const body=(h,c,hump=0)=>`<path d="M90 31C86 ${31-h*.8} 70 ${31-h-hump} 52 ${31-h} 38 ${31-h} 26 ${31-h*.55} 22 31 26 ${31+h*.55} 38 ${31+h} 52 ${31+h}C70 ${31+h} 86 ${31+h*.7} 90 31Z" fill="${c}"/>`;
const tail=(t,c,o=1)=>`<path d="M25 31 6 ${31-t}Q11 31 6 ${31+t}Z" fill="${c}" opacity="${o}"/>`;
const eye=(x=80,y=28,r=2.6)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#0b1420"/><circle cx="${x+.8}" cy="${y-.8}" r=".9" fill="#fff"/>`;
const gr=(c1,c2)=>`<linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`;
switch(id){
case 'neon':d=gr('#b9cbd8','#eef4f8');b=tail(8,'#dbe6ee',.6)+body(8,`url(#${u})`)+`<path d="M30 27.5Q56 24.5 84 27" stroke="#14c2ff" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M32 33Q48 37 62 34.5L60 38Q44 38.5 33 35Z" fill="#ff2e4a"/>`+eye(81,28,2.2);break;
case 'tern':d=gr('#c9d0d6','#f2f4f6')+`<clipPath id="${u}c"><rect x="0" y="0" width="52" height="62"/></clipPath>`;b=tail(10,'#202328')+body(16,`url(#${u})`)+`<g clip-path="url(#${u}c)">${body(16,'#1f2226')}</g><path d="M60 16v30M67 17v28" stroke="#2a2d31" stroke-width="2.4"/><path d="M28 44Q40 58 54 45Z" fill="#1f2226"/><path d="M44 15Q50 5 58 15Z" fill="#1f2226"/>`+eye();break;
case 'glo':d=gr('#ff5aa0','#ffc2dc');b=tail(10,'#ff7db4',.9)+body(16,`url(#${u})`)+`<path d="M30 30Q56 27 84 29" stroke="#fff" stroke-opacity=".55" stroke-width="2" fill="none"/><path d="M28 44Q40 56 54 45Z" fill="#ff7db4" opacity=".8"/><path d="M44 15Q50 6 58 15Z" fill="#ff7db4"/>`+eye();break;
case 'glo_g':d=gr('#5ee04a','#d4ffad');b=tail(10,'#7cf05e',.9)+body(16,`url(#${u})`)+`<path d="M28 44Q40 56 54 45Z" fill="#7cf05e" opacity=".8"/><path d="M44 15Q50 6 58 15Z" fill="#7cf05e"/>`+eye();break;
case 'glo_b':d=gr('#3b86ff','#b9d5ff');b=tail(10,'#5b9bff',.9)+body(16,`url(#${u})`)+`<path d="M28 44Q40 56 54 45Z" fill="#5b9bff" opacity=".8"/><path d="M44 15Q50 6 58 15Z" fill="#5b9bff"/>`+eye();break;
case 'guppy':d=`<linearGradient id="${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff5f9e"/><stop offset=".5" stop-color="#ffb02e"/><stop offset="1" stop-color="#4aa8ff"/></linearGradient>`;b=`<path d="M40 31C30 14 6 6 2 18 0 26 0 36 2 44 6 56 30 48 40 31Z" fill="url(#${u})"/>`+body(7.5,'#9fb4c4')+`<path d="M50 24Q58 18 66 24" stroke="#ff7aa8" stroke-width="3" fill="none"/>`+eye(80,29,2.2);break;
case 'anc':d=gr('#6a5440','#9c8466');b=tail(9,'#4a3a2a')+body(9,`url(#${u})`)+`<path d="M34 22Q46 6 64 22Z" fill="#4f3e2d"/>`+[30,40,50,60,70,36,46,56,66].map((x,i)=>`<circle cx="${x}" cy="${i<5?27:34}" r="1.4" fill="#e8d8b0"/>`).join('')+`<circle cx="88" cy="33" r="3.4" fill="#3c2f22"/>`+eye(80,26,2);break;
case 'malawi':d=gr('#ffd21a','#fff0a0');b=tail(11,'#ffc400')+body(12,`url(#${u})`)+`<path d="M30 23Q54 13 80 22L78 25Q54 17 33 26Z" fill="#111"/><path d="M34 42Q46 52 58 43Z" fill="#111"/>`+eye(81,27,2.8);break;
case 'malawi_b':d=gr('#2c6fe0','#9cc4ff');b=tail(11,'#1d4fb0')+body(12,`url(#${u})`)+[38,48,58,68].map(x=>`<path d="M${x} 22v18" stroke="#123e8a" stroke-width="3" opacity=".7"/>`).join('')+`<path d="M30 23Q54 13 80 22L78 25Q54 17 33 26Z" fill="#0d2f6b"/>`+eye(81,27,2.8);break;
case 'barb':d=gr('#f0c04e','#fff0c4')+`<clipPath id="${u}c">${body(15,'#000').replace('fill="#000"','')}</clipPath>`;b=tail(10,'#e0452a')+body(15,`url(#${u})`)+`<g clip-path="url(#${u}c)">${[34,48,62,76].map(x=>`<rect x="${x-2}" y="0" width="4" height="62" fill="#141414"/>`).join('')}</g>`+`<path d="M44 16Q50 5 58 16Z" fill="#e0452a"/><path d="M30 44Q40 55 52 45Z" fill="#e0452a"/>`+eye(83,27,2.6);break;
case 'sword':d=gr('#ff6a1a','#ffc89a');b=`<path d="M25 31 8 19Q12 28 10 31Z" fill="#ff7a2a"/><path d="M25 31 2 44 0 47 24 37Z" fill="#111"/><path d="M25 31 10 31Q14 38 6 44Z" fill="#ff8a3a"/>`+body(10,`url(#${u})`)+`<path d="M44 21Q52 11 62 21Z" fill="#ff7a2a"/>`+eye(81,28,2.4);break;
case 'lemon':d=gr('#ffd000','#fff08a');b=tail(9,'#ffc000')+body(10,`url(#${u})`)+`<path d="M30 22Q54 14 78 22" stroke="#ffb000" stroke-width="3" fill="none"/><path d="M38 40Q50 48 62 41" stroke="#ffb000" stroke-width="3" fill="none"/>`+eye(82,28,2.6);break;
case 'julido':d=gr('#f3e8cc','#fffaf0');b=tail(9,'#d8c9a4')+body(10,`url(#${u})`)+[24.5,30,35.5].map(y=>`<path d="M28 ${y}Q56 ${y-2} 86 ${y+.5}" stroke="#2a241c" stroke-width="2.6" fill="none"/>`).join('')+`<path d="M30 21Q56 14 82 21" stroke="#3a3328" stroke-width="2" fill="none"/>`+eye(82,28,2.4);break;
case 'frontosa':d=gr('#f3f5f8','#ffffff')+`<clipPath id="${u}c">${body(17,'#000',5).replace('fill="#000"','')}</clipPath>`;b=tail(12,'#6f9fe0')+body(17,`url(#${u})`,5)+`<g clip-path="url(#${u}c)">${[30,41,52,63,74].map(x=>`<rect x="${x}" y="0" width="5.5" height="62" fill="#14171c"/>`).join('')}</g><path d="M30 46Q42 60 58 47Z" fill="#6f9fe0"/>`+eye(83,26,3);break;
case 'tilapia':d=gr('#8a979f','#dfe6ea');b=tail(11,'#6a7780')+body(13,`url(#${u})`)+`<path d="M28 23Q54 11 82 21L80 24Q54 17 31 27Z" fill="#5f6b73"/>`+[40,50,60,70].map(x=>`<path d="M${x} 21v19" stroke="#4d585f" stroke-width="2.4" opacity=".55"/>`).join('')+eye(81,27,3);break;
case 'severum':d=gr('#e0912f','#f6d68f');b=`<path d="M30 31 10 16Q16 31 10 46Z" fill="#c9701f"/>`+`<path d="M90 31C88 12 66 6 50 7 36 8 28 18 26 31 28 44 36 54 50 55 66 56 88 50 90 31Z" fill="url(#${u})"/>`+[42,52,62].map(x=>`<path d="M${x} 10v42" stroke="#8a4a14" stroke-width="3" opacity=".45"/>`).join('')+`<path d="M30 16Q50 2 76 10L74 14Q50 8 34 20Z" fill="#c9701f"/>`+`<circle cx="80" cy="25" r="3.2" fill="#c0281e"/><circle cx="80" cy="25" r="1.6" fill="#0b1420"/>`;break}
return `<svg viewBox="0 0 96 62" aria-hidden="true"><defs>${d}</defs>${b}</svg>`};
/* what swims in the 2D tank for each species */
const SWIM={neon:['neon'],tern:['tern'],glo:['glo','glo_g','glo_b'],guppy:['guppy'],anc:['anc'],malawi:['malawi','malawi_b'],frontosa:['frontosa'],tilapia:['tilapia'],severum:['severum']};
const COUNT={neon:8,tern:5,glo:6,guppy:4,anc:1,malawi:6,frontosa:3,tilapia:2,severum:2};

const PHOTO=Object.fromEntries(['neon','tern','glo','guppy','anc','malawi','frontosa','tilapia','severum','barb','sword','lemon','julido'].map(k=>[k,'img/fish/'+k+'.webp']));
document.addEventListener('error',e=>{const t=e.target;if(t&&t.tagName==='IMG'&&t.closest('.pic'))t.remove()},true);
const pic=id=>`<span class="pic pic-${id}">${draw(id)}${PHOTO[id]?`<img src="${PHOTO[id]}" alt="" loading="lazy" decoding="async">`:''}</span>`;
const box=$('#fishbox');if(!box)return;
let sel=['neon','glo','anc'];try{const v=JSON.parse(localStorage.getItem('aqua-fish')||'null');if(Array.isArray(v))sel=[...new Set(v.filter(x=>typeof x==='string'&&Object.prototype.hasOwnProperty.call(SP,x)))].slice(0,IDS.length)}catch(e){}
let flt='all',cur=sel[0]||'neon';
window.AQUA.fishNames=()=>sel.map(x=>SP[x].n);
window.AQUA.kindsFor=vol=>{const f={'12':.5,'19':.7,'36':1,'big':1.4};const kinds=[];sel.forEach(x=>Object.entries(SP[x].k).forEach(([k,n])=>{for(let i=0;i<Math.max(1,Math.round(n*(f[vol]||1)));i++)kinds.push(k)}));return kinds.slice(0,28)};
/* chips */
const chips=$('#fchips');
chips.innerHTML=IDS.map(id=>`<button type="button" class="fchip" data-id="${id}" aria-pressed="false"><span class="fi">${draw(id)}</span><span class="ft"><b>${SP[id].n}</b><small>${SP[id].t}</small></span><span class="fs" aria-hidden="true"></span></button>`).join('');
const state=id=>{if(sel.includes(id))return 'on';let worst=0;sel.forEach(s=>{const c=cmp(id,s)[0];if(c>worst)worst=c});return ['ok','warn','no'][worst]};
const conflicts=()=>{const out=[];for(let i=0;i<sel.length;i++)for(let j=i+1;j<sel.length;j++){const c=cmp(sel[i],sel[j]);if(c[0])out.push([sel[i],sel[j],c[0],c[1]])}return out};
const toast=$('#ftoast');let tt=0;const say=t=>{toast.textContent=t;toast.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>toast.classList.remove('on'),3800)};
const render=()=>{
 chips.querySelectorAll('.fchip').forEach(b=>{const id=b.dataset.id,s=state(id);b.dataset.s=s;b.setAttribute('aria-pressed',s==='on');b.hidden=flt!=='all'&&(flt==='peace'?!(SP[id].g==='peace'||SP[id].g==='any'):SP[id].g==='peace');
  b.querySelector('.fs').textContent=s==='on'?'В аквариуме':s==='warn'?'Осторожно':s==='no'?'Не уживутся':'Подходит'});
 const cf=conflicts();const st=$('#fstat');
 st.className='fstat '+(sel.length?cf.some(c=>c[2]===2)?'no':cf.length?'warn':'ok':'');
 st.innerHTML=!sel.length?'Выберите рыбок справа':cf.length?cf.map(c=>`<span><b>${SP[c[0]].n} + ${SP[c[1]].n}:</b> ${c[3]}</span>`).join(''):'<span><b>Все рыбки уживаются вместе.</b> Такое сочетание можно запускать.</span>';
 const big=sel.some(x=>SP[x].big);
 $('#fneed').textContent=big?'Цихлидам нужен большой аквариум, поэтому выбран вариант «Больше».':'';
 const s=SP[cur];$('#fcard').innerHTML=`<div class="fcpic">${draw(cur)}</div><div><p class="fct">${s.t}</p><p class="fcn">${s.n}</p><p class="fca">${s.about}</p><p class="fcm"><span>${s.keep}</span></p></div>`;
 
 try{localStorage.setItem('aqua-fish',JSON.stringify(sel))}catch(e){}

 /* tell the 3D studio */
 if(big&&window.AQUA.BS.vol!=='big')window.AQUA.BS.vol='big';window.AQUA.render&&window.AQUA.render();
};
/* hover card: picture and facts for each fish */
{const tip=document.createElement('div');tip.className='ftip';tip.setAttribute('role','tooltip');document.body.appendChild(tip);let on=null;
const show=b=>{const s=SP[b.dataset.id];if(!s)return;on=b;tip.innerHTML=`<div class="ftp">${pic(b.dataset.id)}</div><p class="ftt">${s.t}</p><p class="ftn">${s.n}</p><p class="fta">${s.about}</p><dl><div><dt>Характер</dt><dd>${s.temper}</dd></div><div><dt>Как держать</dt><dd>${s.keep}</dd></div></dl>`;
 const r=b.getBoundingClientRect(),W=300;let x=r.left+r.width/2-W/2;x=Math.max(10,Math.min(innerWidth-W-10,x));tip.style.left=x+'px';tip.classList.add('on');const h=tip.offsetHeight;let y=r.top-h-10;if(y<10)y=r.bottom+10;tip.style.top=y+'px'};
const hide=()=>{on=null;tip.classList.remove('on')};
if(matchMedia('(hover:hover)').matches){chips.addEventListener('pointerover',e=>{const b=e.target.closest('.fchip');if(b&&b!==on)show(b)});chips.addEventListener('pointerleave',hide);addEventListener('scroll',hide,{passive:true})}
chips.addEventListener('focusin',e=>{const b=e.target.closest('.fchip');if(b)show(b)});chips.addEventListener('focusout',hide);}
chips.addEventListener('click',e=>{const b=e.target.closest('.fchip');if(!b)return;const id=b.dataset.id;cur=id;
 if(sel.includes(id)){sel=sel.filter(x=>x!==id)}else{const gone=sel.filter(x=>cmp(id,x)[0]===2);if(gone.length){sel=sel.filter(x=>!gone.includes(x));say(`Убрали: ${gone.map(x=>SP[x].n).join(', ')}. ${cmp(id,gone[0])[1]}`)}sel.push(id)}
 render()});
document.querySelectorAll('#fflt button').forEach(b=>b.addEventListener('click',()=>{flt=b.dataset.f;document.querySelectorAll('#fflt button').forEach(x=>x.setAttribute('aria-pressed',x===b));render()}));
const PRE={tang:['lemon','julido','anc'],barb:['barb','tern','anc'],calm:['neon','glo','anc'],glow:['glo','tern','anc'],guppy:['guppy','neon','anc'],malawi:['malawi','anc'],front:['frontosa','anc'],amer:['severum','anc']};
document.querySelectorAll('#fpre button').forEach(b=>b.addEventListener('click',()=>{sel=[...PRE[b.dataset.p]];cur=sel[0];render()}));
$('#fclear').addEventListener('click',()=>{sel=[];render()});


render();
})();

/* ---------- terrarium ---------- */
const TI=[
['heat','Лампа обогрева','Тёплое место, где черепаха греется',25,'i-lamp'],
['uv','Ультрафиолетовая лампа','Нужна для крепкого панциря',25,'i-lamp'],
['island','Островок для суши','Черепаха вылезает погреться',20,'i-stone'],
['filter','Фильтр для воды','Вода дольше остаётся чистой',15,'i-filter'],
['ground','Грунт','Крупные камни, которые нельзя проглотить',5,'i-plant'],
['hide','Укрытие','Место, где можно спрятаться',5,'i-tank'],
['temp','Термометр','Следить за температурой воды',5,'i-temp']];
const TS={heat:1,uv:0,island:1,filter:0,ground:1,hide:0,temp:0};
try{const v=JSON.parse(localStorage.getItem('aqua-terra')||'null');if(v&&typeof v==='object')Object.keys(TS).forEach(k=>{if(k in v)TS[k]=v[k]?1:0})}catch(e){}
$('#titems').innerHTML=TI.map(([k,t,d,,ic])=>`<label class="titem"><input type="checkbox" value="${k}"><span class="dot"><svg><use href="#${ic}"/></svg></span><p><b>${t}</b><small>${d}</small></p><span class="tog"><span></span></span></label>`).join('');
const tg=document.querySelectorAll('.titem');
const renderT=()=>{const p=TI.reduce((a,x)=>a+(TS[x[0]]?x[3]:0),0);
tg.forEach((l,i)=>{const on=!!TS[TI[i][0]];l.querySelector('input').checked=on;l.querySelector('.tog').classList.toggle('on',on)});
$('#tpct').textContent=p+'%';$('#tbar').style.width=p+'%';
$('#tmood').textContent=p>=100?'Идеальный дом: черепаха счастлива и греется на островке.':p>=70?'Почти идеально, черепахе уже хорошо.':p>=40?'Черепахе пока прохладно и неуютно.':'Черепахе грустно: не хватает самого важного.';
const sel=TI.filter(x=>TS[x[0]]).map(x=>x[1]);
$('#tsend').href=WA+enc(`Здравствуйте! Интересует террариум для черепахи:\n${['Террариум',...sel].map(x=>'— '+x).join('\n')}\nПодскажите цену и наличие.`);
try{localStorage.setItem('aqua-terra',JSON.stringify(TS))}catch(e){}
window.dispatchEvent(new CustomEvent('aqua:t',{detail:{...TS}}))};
$('#titems').addEventListener('change',e=>{TS[e.target.value]=e.target.checked?1:0;renderT()});
window.AQUA.TS=TS;renderT();

/* mode tabs */
const STT={aqua:['Соберите свой аквариум','Выберите объём, оформление и\u00a0рыбок — аквариум меняется у\u00a0вас на\u00a0глазах. Готовую сборку отправьте нам в\u00a0WhatsApp, и\u00a0мы соберём её в\u00a0магазине.'],terra:['Соберите террариум для черепахи','Включайте лампы, островок и\u00a0фильтр — черепаха сама покажет, нравится ли ей. Готовый список отправьте нам в\u00a0WhatsApp.']};
const setMode=m=>{$('#st-h').textContent=STT[m][0];$('#st-h').nextElementSibling.textContent=STT[m][1];['aqua','terra'].forEach(x=>{$('#tab-'+x).setAttribute('aria-selected',x===m);$('#panel-'+x).hidden=x!==m});window.dispatchEvent(new CustomEvent('aqua:mode',{detail:m}))};
document.querySelectorAll('.seg button').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));
$('.seg').addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){const m=$('#tab-aqua').getAttribute('aria-selected')==='true'?'terra':'aqua';setMode(m);$('#tab-'+m).focus()}});
document.querySelectorAll('a[data-mode]').forEach(a=>a.addEventListener('click',()=>setMode(a.dataset.mode)));

/* decor tags + faq */
$('#accs').innerHTML=['Фильтры','Лампы','Сифоны','Термометры','Корм','Сачки','Скребки','Задний фон','Кораллы и растения','Фигурки и домики','Бонсай и коряги'].map(x=>`<li>${x}</li>`).join('');
const Q=[
['Что входит в комплект?','Аквариум, фильтр, лампа или освещение, камушки, декор, корм, сачок, сифон, инструкция по уходу и рыбки в подарок. Состав зависит от литража.'],
['Сколько рыбок дарите?','Зависит от размера: в комплекте на 12 л — 5 рыбок, на 36 л — 15 рыбок, к большому аквариуму — полноценный красивый набор.'],
['Можно купить после 19:00?','Да. После 19:00 позвоните по номерам 8 778 186 6604 или 8 708 246 9703, и мы договоримся.'],
['Доставляете в другие города?','Да, но только аквариумы без рыб, через InDriver. По Алматы — Яндекс или InDriver, есть самовывоз.'],
['Что нужно черепахе?','Лампа обогрева, ультрафиолетовая лампа, островок для суши, фильтр для чистой воды и укрытие. Соберём террариум под ключ.'],
['Какой аквариум выбрать новичку?','Удобнее всего готовый комплект на 12, 19 или 36 литров: в нём уже есть всё для запуска и инструкция.']];
$('#qa').innerHTML=Q.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('');

/* ---------- map: MapLibre vector map from the site's own files (streets → Almaty → Kazakhstan → world) ---------- */
{const box=$('#map'),SHOP=[76.932715,43.330538];let started=false;
const VIEWS={shop:{center:SHOP,zoom:15.6},city:{center:[76.9,43.27],zoom:10.3},kz:{center:[67.5,48.3],zoom:3.6},world:{center:[70,40],zoom:1.3}};
const fail=()=>{$('#mwait').innerHTML='<span>Карта не загрузилась. Откройте маршрут в 2ГИС или Яндекс.</span>'};
const start=()=>{if(started)return;started=true;loadJS('js/maplibre-gl.js').then(init).catch(fail)};
new IntersectionObserver((es,o)=>{if(es[0].isIntersecting){o.disconnect();start()}},{rootMargin:'500px'}).observe(box);
function init(){
const ml=window.maplibregl;if(!ml){fail();return}
const base=location.href.replace(/[#?].*$/,'').replace(/[^/]*$/,'');
const SB=['sb'],INK='#0c1f3a',MUTE='#5b6b84',LAND='#f3efe7',WATER='#b6dcf3',KZ='#fffdf8',LINE='#cbbfa9',BLUE='#1f6fc4';
const W=(a,b)=>['interpolate',['exponential',1.6],['zoom'],...a.flatMap((z,i)=>[z,b[i]])];
const is=(...ls)=>['match',['get','l'],ls,true,false];
let GL=null;const glyphs=()=>GL||(GL=fetch(base+'map/glyphs.json').then(r=>r.json()));
ml.addProtocol('aqg',async p=>{const k=p.url.split('/').pop();const all=await glyphs();const b=all[k];if(!b)throw new Error('no glyphs '+k);const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return {data:u.buffer}});
const style={version:8,glyphs:'aqg://{fontstack}/{range}',
sources:{b:{type:'geojson',data:base+'map/base.json',tolerance:.6},c:{type:'geojson',data:base+'map/city.json',tolerance:.3}},
layers:[
{id:'sea',type:'background',paint:{'background-color':WATER}},
{id:'land',type:'fill',source:'b',filter:is('c'),paint:{'fill-color':['case',['==',['get','k'],1],KZ,'#ebe7df']}},
{id:'lake',type:'fill',source:'b',filter:is('lake'),paint:{'fill-color':WATER}},
{id:'riv',type:'line',source:'b',filter:is('riv'),minzoom:3.5,paint:{'line-color':'#9fcfee','line-width':W([3,8],[.6,2])}},
{id:'brd',type:'line',source:'b',filter:is('c'),paint:{'line-color':LINE,'line-width':W([1,8],[.4,1.2])}},
{id:'road',type:'line',source:'b',filter:is('road'),minzoom:4.2,maxzoom:10.5,paint:{'line-color':'#e8c27c','line-width':W([4,10],[.5,2.4])}},
{id:'kzb',type:'line',source:'b',filter:is('kz'),paint:{'line-color':BLUE,'line-width':W([1,4,9],[.8,2,3]),'line-opacity':.7}},
/* Almaty */
{id:'cw',type:'fill',source:'c',filter:is('cw'),minzoom:8.5,paint:{'fill-color':WATER}},
{id:'criv',type:'line',source:'c',filter:is('criv'),minzoom:9,paint:{'line-color':'#9fcfee','line-width':W([10,16],[.6,3])}},
{id:'g',type:'fill',source:'c',filter:is('g'),minzoom:13,paint:{'fill-color':'#d5ebc8'}},
{id:'bld',type:'fill',source:'c',filter:is('b'),minzoom:14,paint:{'fill-color':'#e4ddd1','fill-outline-color':'#d3c9b8','fill-opacity':['interpolate',['linear'],['zoom'],14,0,14.6,1]}},
{id:'crail',type:'line',source:'c',filter:is('crail'),minzoom:10,paint:{'line-color':'#a7abb2','line-width':1.4,'line-dasharray':[3,2]}},
{id:'cr3c',type:'line',source:'c',filter:['all',is('cr'),['==',['get','c'],3]],minzoom:11,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#d8cfc0','line-width':W([11,16],[1.6,7])}},
{id:'cr2c',type:'line',source:'c',filter:['all',is('cr'),['==',['get','c'],2]],minzoom:9.5,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#d8cfc0','line-width':W([10,16],[1.6,10])}},
{id:'cr1c',type:'line',source:'c',filter:['all',is('cr'),['==',['get','c'],1]],minzoom:8.5,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#d5b376','line-width':W([9,16],[1.6,13])}},
{id:'cr3',type:'line',source:'c',filter:['all',is('cr'),['==',['get','c'],3]],minzoom:11,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#fff','line-width':W([11,16],[.8,5])}},
{id:'cr2',type:'line',source:'c',filter:['all',is('cr'),['==',['get','c'],2]],minzoom:9.5,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#fbe3a6','line-width':W([10,16],[.9,8])}},
{id:'cr1',type:'line',source:'c',filter:['all',is('cr'),['==',['get','c'],1]],minzoom:8.5,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#f4c568','line-width':W([9,16],[1,10.5])}},
{id:'lrc',type:'line',source:'c',filter:is('lr'),minzoom:13,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#d8cfc0','line-width':W([13,18],[1.8,16])}},
{id:'lr',type:'line',source:'c',filter:is('lr'),minzoom:13,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['match',['get','c'],1,'#f4c568',2,'#fbe3a6','#fff'],'line-width':W([13,18],[1,13])}},
/* labels */
{id:'lrn',type:'symbol',source:'c',filter:['all',is('lr'),['!=',['get','n'],'']],minzoom:14.5,layout:{'symbol-placement':'line','text-field':['get','n'],'text-font':SB,'text-size':12,'text-max-angle':30,'symbol-spacing':400},paint:{'text-color':'#5d6470','text-halo-color':'#fff','text-halo-width':1.6}},
{id:'cn',type:'symbol',source:'c',filter:is('cn'),minzoom:11.5,maxzoom:14.5,layout:{'symbol-placement':'line','text-field':['get','n'],'text-font':SB,'text-size':12,'text-max-angle':30,'symbol-spacing':500},paint:{'text-color':'#6b5a35','text-halo-color':'#fff','text-halo-width':1.6}},
{id:'cp',type:'symbol',source:'c',filter:['all',is('cp'),['!=',['get','k'],'c']],minzoom:10.5,maxzoom:14,layout:{'text-field':['get','n'],'text-font':SB,'text-size':['match',['get','k'],'t',14,12.5]},paint:{'text-color':'#3d4a5e','text-halo-color':'#fff','text-halo-width':1.8}},
{id:'riverlbl',type:'symbol',source:'b',filter:['all',is('lake'),['!=',['get','n'],'']],minzoom:4.5,layout:{'text-field':['get','n'],'text-font':SB,'text-size':12},paint:{'text-color':'#3f7fae','text-halo-color':'rgba(255,255,255,.7)','text-halo-width':1.2}},
...[0,2.6,3.4,4.2,4.8,6.2].flatMap(z=>[
 {id:'td'+z,type:'circle',source:'b',minzoom:z,filter:['all',is('town'),['==',['get','z'],z],['==',['get','kz'],1]],paint:{'circle-radius':['match',['get','r'],1,4.2,2,3.2,2.4],'circle-color':['case',['==',['get','kz'],1],INK,'#8b8070'],'circle-stroke-color':'#fff','circle-stroke-width':1.2}},
 {id:'tn'+z,type:'symbol',source:'b',minzoom:z,filter:['all',is('town'),['==',['get','z'],z],['==',['get','kz'],1]],layout:{'text-field':['get','n'],'text-font':SB,'text-size':['match',['get','r'],1,15,2,13.5,12],'text-variable-anchor':['left','right','top','bottom'],'text-radial-offset':.55,'symbol-sort-key':['get','r']},paint:{'text-color':['case',['==',['get','kz'],1],INK,MUTE],'text-halo-color':'#fff','text-halo-width':1.6}}]),
{id:'cl',type:'symbol',source:'b',filter:['all',is('cl'),['==',['get','k'],1]],maxzoom:6.5,layout:{'text-field':['get','n'],'text-font':SB,'text-size':['interpolate',['linear'],['zoom'],1,['case',['==',['get','k'],1],12,10],5,['case',['==',['get','k'],1],22,14]],'text-letter-spacing':.04,'text-max-width':8},
 paint:{'text-color':['case',['==',['get','k'],1],BLUE,'#9a8b70'],'text-halo-color':'rgba(255,255,255,.8)','text-halo-width':1.4}},
{id:'alm',type:'symbol',source:'b',filter:is('almaty'),maxzoom:12,layout:{'text-field':['get','n'],'text-font':SB,'text-size':['interpolate',['linear'],['zoom'],3,13,10,19],'text-anchor':'top','text-offset':[0,.9],'text-allow-overlap':true},paint:{'text-color':INK,'text-halo-color':'#fff','text-halo-width':2}}
]};
let map;try{map=new ml.Map({container:'mapgl',style,center:VIEWS.shop.center,zoom:VIEWS.shop.zoom,minZoom:2.8,maxBounds:[[28,28],[108,62]],maxZoom:18.5,attributionControl:false,dragRotate:false,pitchWithRotate:false,touchPitch:false,renderWorldCopies:false,maxPitch:0,fadeDuration:150,
 cooperativeGestures:matchMedia('(hover:none)').matches,locale:{'CooperativeGesturesHandler.WindowsHelpText':'Чтобы приблизить карту, зажмите Ctrl и крутите колесо','CooperativeGesturesHandler.MacHelpText':'Чтобы приблизить карту, зажмите ⌘ и крутите колесо','CooperativeGesturesHandler.MobileHelpText':'Двигайте карту двумя пальцами'}})}catch(e){fail();return}
map.touchZoomRotate.disableRotation();map.keyboard.disableRotation&&map.keyboard.disableRotation();
/* the shop pin */
const el=document.createElement('div');el.className='pinm';el.title='AQUA.ARM, ул. Жансугурова, 633';
el.innerHTML='<span class="pl"><b>AQUA.ARM</b>ул. Жансугурова, 633</span><span class="pulse"></span><span class="pb"></span><img src="img/logo.webp" alt="">';
new ml.Marker({element:el,anchor:'bottom',offset:[0,-4]}).setLngLat(SHOP).addTo(map);
el.addEventListener('click',()=>go());
const mark=()=>{el.classList.toggle('small',map.getZoom()<8)};
const go=()=>map.flyTo({center:SHOP,zoom:VIEWS.shop.zoom,speed:1.6,essential:true});
$('#zhome').addEventListener('click',go);
$('#zin').addEventListener('click',()=>map.zoomIn());$('#zout').addEventListener('click',()=>map.zoomOut());
map.on('zoomend',mark);map.on('load',()=>{box.classList.add('ready');mark()});map.on('error',e=>console.warn('map',e&&e.error&&e.error.message));
}}

/* reveal on scroll + header shadow */
{requestAnimationFrame(()=>document.documentElement.classList.add('entered'));
const top=$('.top');let tk=0;addEventListener('scroll',()=>{if(tk)return;tk=requestAnimationFrame(()=>{tk=0;top.classList.toggle('sc',scrollY>8)})},{passive:true});}
}
