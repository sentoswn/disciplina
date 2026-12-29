const {chromium}=require('playwright-core'),{Pool,types}=require('pg'),http=require('http'),fs=require('fs'),crypto=require('crypto');
types.setTypeParser(1082,x=>x);types.setTypeParser(1184,x=>new Date(x.replace(' ','T').replace(/([+-]\d\d)$/,'$1:00')).toISOString());
const pool=new Pool({host:'/tmp/pg',port:5499,user:'postgres'}),ROOT='/home/user/disciplina/dictask/';
http.createServer((q,r)=>{let f=q.url.split('?')[0].replace(/^\/dictask\//,'')||'index.html';try{const b=fs.readFileSync(ROOT+f);r.setHeader('content-type',f.endsWith('html')?'text/html':f.endsWith('js')?'text/javascript':f.endsWith('svg')?'image/svg+xml':'application/json');r.end(b)}catch{r.statusCode=404;r.end()}}).listen(8123);
const U=k=>'00000000-0000-0000-0000-00000000000'+k,H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
const codes={},rts={};let expire=false;
async function rest(uid,method,url,body){
 const c=await pool.connect();try{await c.query('begin');await c.query("select set_config('request.uid',$1,true)",[uid]);await c.query('set local role authenticated');
  const p=url.pathname.slice(9),s=url.searchParams;let out=null;
  if(p.startsWith('rpc/')){const f=p.slice(4),k=Object.keys(body);const x=await c.query(`select * from ${f}(${k.map((q,i)=>q+'=>$'+(i+1)).join(',')})`,k.map(q=>body[q]));out=f==='send_handoff'?x.rows:x.rows[0][f]}
  else if(method==='DELETE'){await c.query('delete from friends where user_id=$1 and friend_id=$2',[s.get('user_id').slice(3),s.get('friend_id').slice(3)])}
  else if(method==='POST'){for(const b of body){const k=Object.keys(b);await c.query(`insert into ${p}(${k}) values(${k.map((_,i)=>'$'+(i+1))}) on conflict(${s.get('on_conflict')}) do update set ${k.map(q=>q+'=excluded.'+q)}`,k.map(q=>b[q]))}}
  else{let sql=`select ${s.get('select')} from ${p}`,a=[];const g=s.get('updated_at');g&&(sql+=' where updated_at>=$1',a.push(g.slice(4)));s.get('order')&&(sql+=' order by '+s.get('order').replace(/\./g,' '));s.get('limit')&&(sql+=' limit '+s.get('limit'));s.get('offset')&&(sql+=' offset '+s.get('offset'));out=(await c.query(sql,a)).rows}
  await c.query('commit');return[200,out]}catch(e){await c.query('rollback');return[e.code==='42501'?403:400,{code:e.code,message:e.message}]}finally{c.release()}}
let n=0,bad=0;const ok=(v,m)=>{n++;v||bad++;console.log((v?'ok   ':'FAIL ')+m)};
(async()=>{
 const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
 async function phone(k,init){
  const cx=await br.newContext({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block',locale:'ru-RU'}),st={k,off:false};
  if(init)await cx.addInitScript(v=>{localStorage.getItem('dictask.v1')||localStorage.setItem('dictask.v1',v)},JSON.stringify(init));
  await cx.route('https://fonts.*/**',r=>r.abort());
  await cx.route('https://vshqaeseihontinistzw.supabase.co/**',async r=>{const q=r.request(),u=new URL(q.url());if(st.off)return r.abort();if(q.method()==='OPTIONS')return r.fulfill({status:200,headers:H});
   if(u.pathname==='/auth/v1/authorize'){if(u.searchParams.get('provider')!=='custom:telegram')return r.fulfill({status:400});const c=crypto.randomUUID();codes[c]={k:st.k,ch:u.searchParams.get('code_challenge')};return r.fulfill({status:302,headers:{location:u.searchParams.get('redirect_to')+'?code='+c}})}
   const J=(s,b)=>r.fulfill({status:s,headers:{...H,'content-type':'application/json'},body:b===null||b===undefined?'':JSON.stringify(b)});
   if(u.pathname==='/auth/v1/token'){const b=q.postDataJSON();let k;if(u.searchParams.get('grant_type')==='pkce'){const c=codes[b.auth_code];if(!c||crypto.createHash('sha256').update(b.code_verifier).digest('base64url')!==c.ch)return J(400,{msg:'bad'});k=c.k}else{k=rts[b.refresh_token];if(!k||expire)return J(400,{msg:'expired'})}
    const rt=crypto.randomUUID();rts[rt]=k;return J(200,{access_token:'T'+k,refresh_token:rt,expires_in:3600,user:{id:U(k),user_metadata:{name:{a:'Alex',b:'Maksym',c:'Оля'}[k]}}})}
   if(u.pathname==='/auth/v1/logout')return J(204);
   const [s,b]=await rest(U(q.headers().authorization.slice(8)),q.method(),u,q.postDataJSON?.());return J(s,b)});
  const p=await cx.newPage();p.on('pageerror',e=>{ok(false,'pageerror '+k+': '+e.message)});st.p=p;st.cx=cx;
  st.open=(h='')=>p.goto('http://localhost:8123/dictask/'+h);
  st.nav=v=>p.click(`#nav [data-v=${v}]`);st.add=async t=>{await p.fill('#q',t);await p.click('#go')};
  st.save=()=>p.click('.sbar .sv');st.w=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dictask.v1')));
  st.sync=async()=>{await p.evaluate(()=>dispatchEvent(new Event('online')));await p.waitForTimeout(700)};
  st.toast=()=>p.textContent('#toast');st.view=()=>p.innerText('#view');
  st.login=async()=>{await st.nav('more');await p.click('[data-cl=in]');await p.waitForURL('**/dictask/');await p.waitForTimeout(900)};
  await st.open();return st}
 const db=async(q,a)=>(await pool.query(q,a)).rows;
 const today=new Date().toLocaleDateString('sv');
 const seed={items:[{id:'old1',type:'task',title:'Старое дело',date:today,time:'23:10',dur:30,cat:'other',icon:'📌',who:'me',subs:[],done:{},created:1}],habits:[{id:'hab1',name:'Зал',log:{}}]};
 const a=await phone('a',seed);
 ok((await a.view()).includes('Старое дело'),'без входа приложение работает');
 await a.nav('inbox');ok((await a.view()).includes('Войти через Telegram'),'«Входящие» предлагают войти');
 await a.login();
 ok(!a.p.url().includes('code='),'адрес очищен после входа');
 ok((await db("select * from items where id='old1' and user_id=$1",[U('a')])).length===1,'старое дело перешло в аккаунт');
 await a.nav('more');ok((await a.view()).includes('Дела сохранены в аккаунте'),'статус сохранения');
 await a.p.screenshot({path:'/tmp/t/more.png'});
 const a2=await phone('a');await a2.login();await a2.nav('day');
 ok((await a2.view()).includes('Старое дело'),'второй телефон видит дело');
 ok((await a2.w()).habits.length===1,'второй телефон видит привычку');
 // правки в обе стороны
 await a2.add('Купить хлеб сегодня в 23:40');await a2.save();await a2.p.waitForTimeout(2200);await a.sync();
 ok((await a.w()).items.some(t=>/хлеб/.test(t.title)),'новое дело пришло на первый телефон');
 a.off=true;await a.nav('day');await a.p.click('[data-id=old1] .ck');await a.p.waitForTimeout(1600);ok(true,'отметка без сети');
 await a2.p.reload();await a2.p.waitForTimeout(600);a.off=false;await a.sync();await a2.sync();
 ok((await a2.w()).items.find(t=>t.id==='old1').done?.x===true,'отметка без сети дошла');
 await a2.p.evaluate(()=>document.querySelector('[data-id=old1] [data-act=edit]').click());await a2.p.click('#eDel');await a2.p.click('#eDel');await a2.p.waitForTimeout(2200);await a.sync();
 ok(!(await a.w()).items.some(t=>t.id==='old1'),'удаление дошло');
 await a.nav('habits');await a.p.click('[data-hid=hab1] [data-h=t]');await a.p.waitForTimeout(2200);await a2.sync();
 ok((await a2.w()).habits[0].log[today]===true,'отметка привычки дошла');
 // ссылка
 await a.add('Передай Маше забрать посылку завтра в 11');ok((await a.p.innerText('#sheet')).includes('Новому человеку'),'выбор получателя в карточке');
 await a.p.screenshot({path:'/tmp/t/sheet.png'});
 await a.p.click('[data-to=link]');ok((await a.p.innerText('.sbar .sv'))==='Передать','кнопка «Передать»');await a.save();await a.p.waitForTimeout(800);
 ok((await a.view()).includes('ещё никто не открыл'),'передано по ссылке');await a.p.screenshot({path:'/tmp/t/out.png'});
 const tok=(await db('select token from private.handoff_links'))[0].token;ok(Object.values((await a.w()).links)[0]===tok,'ссылка сохранена');
 const b=await phone('b');await b.open('#h='+tok);ok((await b.view()).includes('Тебе передали дело'),'по ссылке без входа просит войти');
 // вход не удался: ссылка не теряется
 await b.open('?error=access_denied');ok((await b.toast()).includes('Вход отменён'),'отмена входа понятна');
 await b.login();ok((await b.view()).includes('посылку'),'после входа дело открылось');ok(await b.p.textContent('.nb')==='1','число на значке');await b.p.screenshot({path:'/tmp/t/in.png'});
 const c=await phone('c');await c.open('#h='+tok);await c.login();ok((await c.toast()).includes('уже взял'),'чужая ссылка не открывается');
 await b.nav('inbox');await b.p.click('[data-cl=yes]');await b.p.waitForTimeout(1500);
 const it=(await b.w()).items.find(t=>t.hid);ok(it&&it.time==='11:00','принятое дело в плане, 11:00');ok(!(await b.p.$('.nb')),'значок погас');
 await a.sync();await a.nav('rita');ok((await a.view()).includes('принято'),'отправитель видит «принято»');
 ok((await a.p.evaluate(()=>document.querySelector('#view').innerHTML)).includes('Maksym &lt;b&gt;'),'имя друга экранировано');
 await b.p.evaluate(()=>document.querySelector('[data-day].tod'));await b.nav('day');await b.p.evaluate(id=>{const n=new Date;n.setDate(n.getDate()+1);document.querySelector('.tod').nextElementSibling?.click()});await b.p.waitForTimeout(200);
 const tm=await b.p.$(`#view [data-id="${it.id}"] .ck`);if(tm)await tm.click();else await b.p.evaluate(()=>0);await b.p.waitForTimeout(2300);await a.sync();await a.nav('rita');
 ok(!tm||(await a.view()).includes('сделано'),'отправитель видит «сделано»'+(tm?'':' (пропущено: завтра другая неделя)'));
 // голосом, по имени
 for(const[f,want]of[['Передай Максиму купить цветы сегодня в 23:50','Купить цветы'],['Передай Маше купить цветы сегодня в 23:50',null]]){await a.add(f);const t=await a.p.inputValue('#eT'),on=await a.p.$('.chip.on[data-to]');ok(want?t===want&&!!on:!on,'разбор: '+f+' → '+t);if(want){await a.p.screenshot({path:'/tmp/t/voice.png'});await a.save();await a.p.waitForTimeout(700)}else await a.p.click('#eX')}
 await b.sync();await b.nav('inbox');ok((await b.view()).includes('Купить цветы'),'другу пришло без ссылки');
 await b.p.click('[data-cl=no]');await b.p.waitForTimeout(700);await a.sync();await a.nav('rita');ok((await a.view()).includes('отклонено'),'отправитель видит «отклонено»');
 await a.p.click('[data-cl=back]');await a.p.waitForTimeout(500);ok((await a.w()).items.some(t=>t.title==='Купить цветы'),'можно вернуть себе');
 await a.add('Передай Максиму полить цветы завтра в 9');await a.save();await a.p.waitForTimeout(700);await a.nav('rita');
 const cb=(await a.p.$$('[data-cl=cancel]'))[0];await cb.click();await cb.click();await a.p.waitForTimeout(800);await b.sync();await b.nav('inbox');ok(!(await b.view()).includes('Полить'),'отмена убирает дело у друга');
 // без сети передача не теряется
 a.off=true;await a.add('Передай Максиму позвонить маме завтра в 10');await a.save();await a.p.waitForTimeout(500);ok((await a.w()).items.some(t=>/маме/i.test(t.title))&&(await a.toast()).includes('осталось'),'без сети передача остаётся в списке');a.off=false;
 // сессия устарела + ссылка
 await a.sync();await a.add('Передай Маше отдать ключи завтра в 12');await a.p.click('[data-to=link]');await a.save();await a.p.waitForTimeout(700);
 const t2=(await db('select l.token from private.handoff_links l join handoffs h on h.id=handoff_id where to_user is null'))[0].token;
 expire=true;await b.p.evaluate(()=>{const s=JSON.parse(localStorage['dictask.auth']);s.exp=0;localStorage['dictask.auth']=JSON.stringify(s)});await b.p.goto('about:blank');await b.open('#h='+t2);await b.p.waitForTimeout(900);
 ok((await b.view()).includes('Тебе передали дело'),'вход устарел: ссылка не потерялась');ok((await b.w()).items.length>0,'дела на месте');expire=false;await b.login();ok(/ключи/i.test(await b.view()),'после нового входа дело открылось');
 // выход и чужой аккаунт
 await b.nav('more');b.off=true;await b.p.click('[data-cl=out]');await b.p.click('[data-cl=out]');await b.p.waitForTimeout(500);ok((await b.w()).items.length>0,'без сети выйти нельзя, дела целы');b.off=false;await b.p.waitForTimeout(4000);
 await b.p.click('[data-cl=out]');await b.p.click('[data-cl=out]');await b.p.waitForTimeout(1200);ok((await b.w()).items.length===0,'после выхода дел на телефоне нет');
 b.k='c';await b.login();ok((await b.w()).items.length===0,'другой аккаунт не видит чужих дел');ok((await db('select * from items where user_id=$1',[U('c')])).length===0,'и в базе их нет');
 ok(await b.p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'нет горизонтальной прокрутки');
  // приглашение: одна ссылка, несколько друзей
 for(const x of [a,a2,b,c])await x.cx.close();
 await pool.query("delete from friends;delete from private.handoff_links;delete from handoffs;delete from items;delete from prefs");
 const h=await phone('a',seed);await h.login();await h.nav('rita');ok((await h.view()).includes('Пригласить друга'),'есть кнопка приглашения');
 await h.p.evaluate(()=>{navigator.share=async o=>{window.sh=o}});await h.p.click('[data-cl=invite]');const link=await h.p.evaluate(()=>window.sh.url),ih=link.slice(link.indexOf('#'));ok(/#f=[0-9a-f]{32}$/.test(link),'ссылка уходит в «Поделиться»');
 const f1=await phone('b');await f1.open(ih);ok((await f1.view()).includes('Тебя зовут в друзья'),'без входа: приглашение понятно');await f1.p.screenshot({path:'/tmp/t/inv1.png'});await f1.login();
 ok((await f1.view()).includes('Alex')&&(await f1.toast()).includes('Alex теперь'),'друг видит пригласившего');
 const f2=await phone('c');await f2.login();await f2.open('?x=1'+ih);await f2.p.waitForTimeout(900);ok((await f2.view()).includes('Alex'),'та же ссылка сработала для второго');
 await h.sync();ok((await h.view()).includes('Maksym')&&(await h.view()).includes('Оля'),'оба друга в списке');await h.p.screenshot({path:'/tmp/t/inv2.png',fullPage:true});
 ok(!(await f1.view()).includes('Оля'),'друзья не видят друг друга');ok(!JSON.stringify(await f1.w()).includes('Старое дело')&&(await rest(U('b'),'GET',new URL('http://x/rest/v1/items?select=*')))[1].every(q=>q.user_id===U('b')),'чужие дела не видны');
 await h.open(ih);await h.p.waitForTimeout(900);ok((await h.toast()).includes('твоя ссылка'),'своя ссылка безвредна');
 await h.nav('day');await h.add('Передай Оле купить цветы завтра в 10');await h.save();await h.p.waitForTimeout(700);await f2.sync();await f2.nav('inbox');ok(/цветы/i.test(await f2.view()),'передача приглашённому другу');
 await h.nav('rita');await h.p.click('[data-cl=fresh]');await h.p.click('[data-cl=fresh]');await h.p.waitForTimeout(700);
 await f1.p.click('[data-cl=unf]');await f1.p.click('[data-cl=unf]');await f1.p.waitForTimeout(600);ok(!(await f1.view()).includes('Alex'),'друга можно убрать');
 await f1.open('?y=1'+ih);await f1.p.waitForTimeout(900);ok((await f1.toast()).includes('больше не работает'),'старая ссылка отключена');ok((await h.view()).includes('Оля'),'друзья после новой ссылки на месте');
 await h.add('Передай Максиму полить цветы завтра в 9');await h.save();await h.p.waitForTimeout(700);ok((await h.toast()).includes('нет среди друзей'),'кто убрал тебя, тому не передать');
 const an=await pool.connect();await an.query('begin;set local role anon');let den=false;try{await an.query('select open_invite($1)',[ih.slice(3)])}catch(e){den=e.code==='42501'}await an.query('rollback');an.release();ok(den,'без входа функция закрыта');
 console.log(n-bad+' из '+n);await br.close();process.exit(bad?1:0)
})().catch(e=>{console.log('CRASH',e.message.slice(0,600));process.exit(1)});
