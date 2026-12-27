const icons={
 star:'M12 1L15.4 8L23 9L17.5 14.5L19 22L12 18.5L5 22L6.5 14.5L1 9L8.6 8Z',
 fire:'M12 1C13 8 4 9 4 15a8 8 0 0 0 16 0q0-5-4-9q1 5-2 6Q17 5 12 1',
 heart:'M12 22L3 13C-4 5 6-2 12 5C18-2 28 5 21 13Z',
 pause:'M5 4H10V20H5ZM14 4H19V20H14Z',
 cup:'M6 2H18V4H23Q23 14 16 14Q15 16 13 16V19H18V22H6V19H11V16Q9 16 8 14Q1 14 1 4H6ZM6 6H3Q3 10 7 12ZM18 6L17 12Q21 10 21 6Z'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="'+icons[k]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon))
const cards=[$('left'),$('right')],modal=$('modal')
const fmt=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:6})
function safe(s){
 return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
}
let best=0
try{best=Number(localStorage.getItem('geo-record'))||0}catch{}
let lives,score,streak,longest,pair,metric,wrong,answered,ready,started,initialBest
function update(){
 $('lives').innerHTML=[0,1,2].map(n=>'<i class="'+(n<lives?'':'lost')+'">'+icon('heart')+'</i>').join('')
 $('lives').setAttribute('aria-label','Жизни: '+lives)
 $('score').textContent=fmt(score)
 $('streak').textContent=streak
 if(score>best){
   best=score
   try{localStorage.setItem('geo-record',best)}catch{}
 }
 $('best').textContent=fmt(best)
}
function start(){
 if(!visible.length)return
 pool=selected==='mix'?[...visible]:[selected]
 if(typeof window!=='undefined')window.scrollTo(0,0)
 playing=true;queue=[];buckets={};metric=null
 $('home').hidden=true;$('play').hidden=false;$('pause').hidden=false
 lives=3;score=streak=longest=answered=0;wrong=[];initialBest=best
 update();next()
}
function next(){
 ready=false;nextPair()
 $('number').textContent=levels[level].toUpperCase()+' · ВОПРОС '+String(answered+1).padStart(2,'0')
 $('question').textContent=metrics[metric].question
 $('topic').textContent=metrics[metric].detail
 cards.forEach((card,i)=>{
  const c=pair[i]
  card.disabled=false;card.className='card';delete card.dataset.credit
  card.innerHTML=landscape(c)+'<img alt="" class="photo"><div class="shade"></div><div class="flagline"><span class="code">'+c.code.toUpperCase()+'</span><img hidden alt="" class="flag">'+c.name+'</div><div class="choose">Выбрать</div>'
  const flag=card.querySelector('.flag')
  flag.onload=()=>{if(!card.contains(flag))return;flag.hidden=false;card.querySelector('.code').hidden=true}
  flag.src='https://flagcdn.com/w160/'+c.code+'.png'
  photo(card,c)
 })
 $('feedback').innerHTML='<span class="desktop">Выбери страну мышью или клавишами</span><span class="key">←</span><span class="key">→</span><span class="mobile">Нажми на карточку страны</span>'
 started=performance.now()
}
const number=(n,m)=>fmt(n)+(metrics[m].unit?' '+metrics[m].unit:'')
function reveal(el,n){
 const startTime=performance.now()
 const m=metric
 function draw(t){
  let k=Math.min(1,Math.max(0,(t-startTime)/530))
  el.textContent=number(k===1?n:Math.round(n*(1-(1-k)**3)),m)
  if(k<1)requestAnimationFrame(draw)
 }
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)el.textContent=number(n,m)
 else requestAnimationFrame(draw)
}
function answer(i){
 if(!playing||ready||modal.open)return
 ready=true;answered++
 const values=pair.map(c=>c[metric])
 const win=values[0]>values[1]?0:1,correct=win===i

 let gain=0
 if(correct){
  streak++;longest=Math.max(longest,streak)
  const base=[100,150,250,500][level]
  gain=base*(streak>=20?3:streak>=10?2:streak>=5?1.5:1)+(performance.now()-started<3000?50:0)
  score+=gain
 }else{
  lives--;streak=0
  wrong.push([metrics[metric].question,...[win,1-win].map(j=>pair[j].name+' · '+number(values[j],metric))])
 }
 cards.forEach((card,j)=>{
   card.disabled=true
   if(j===win||j===i){
    card.classList.add(j===win?'win':'fail')
    card.insertAdjacentHTML('beforeend','<span class="tag">'+(j===win?'✓ Верный ответ':'Твой выбор')+'</span>')
   }
   const el=card.querySelector('.choose')
   el.className='value';reveal(el,values[j])
 })
 update()
 $('feedback').innerHTML=(correct?'<strong>Верно! +'+fmt(gain)+'</strong>':'<strong class="bad">Ошибка</strong>')+
 '<span>Разница — '+safe(metrics[metric].unit==='%'?fmt(Math.abs(values[0]-values[1]))+' п. п.':number(Math.abs(values[0]-values[1]),metric))+'</span><button class="primary" id="next">'+(lives?'Дальше':'Итоги')+'</button>'
 $('next').onclick=advance
}
function advance(){
 if(!ready||modal.open)return
 if(lives)next();else finish()
}
function show(title,body,label,fn){
 const t=performance.now()
 $('content').innerHTML='<h2 id="heading">'+title+'</h2>'+body+'<button class="primary" id="resume">'+label+'</button>'
 $('resume').onclick=()=>{modal.close();if(fn)fn()}
 modal.onclose=()=>{if(!fn)started+=performance.now()-t}
 modal.showModal()
}
function menuButton(){
 const b=document.createElement('button');b.className='secondary';b.textContent='В главное меню'
 b.onclick=()=>{modal.onclose=null;modal.close();$('status').textContent='';menu()}
 $('content').append(b)
}
modal.oncancel=e=>{if(playing&&lives===0&&$('content').querySelector('.result'))e.preventDefault()}
function finish(){
 show(score>initialBest?'Новый рекорд!':'Игра окончена','<div class="result">'+fmt(score)+' очк.</div><p>Верных ответов — '+(answered-wrong.length)+' из '+answered+'<br>Лучшая серия — '+longest+'<br>Точность — '+Math.round(100*(answered-wrong.length)/answered)+'%</p><details><summary>Разобрать ошибки</summary>'+wrong.map(([q,a,b])=>'<div>'+safe(q)+'<br><b>✓ '+safe(a)+'</b><br>'+safe(b)+'</div>').join('')+'</details>','Сыграть ещё',start)
 menuButton()
}
$('pause').onclick=()=>{
 show('Пауза','<p>Счёт — '+fmt(score)+' · Вопрос '+(answered+(ready?0:1))+'</p><button class="secondary" id="restart">Начать заново</button>','Продолжить')
 menuButton()
 $('restart').onclick=()=>{modal.onclose=null;modal.close();start()}
}
$('info').onclick=()=>{
 const link=(url,title)=>'<a target="_blank" rel="noopener noreferrer" href="'+safe(url)+'">'+safe(title)+'</a>'
 const sources=Object.values(metrics).map(m=>link(m.source,m.label)+(m===metrics.density?' и '+link(metrics.area.source,'площадь'):'')+' · '+safe(m.detail)).join('<br>')
 const credits=cards.filter(c=>c.dataset.credit).map(c=>link('https://commons.wikimedia.org/wiki/File:'+c.dataset.credit,'Фото · '+pair[cards.indexOf(c)].name))
 show('Как играть · GeoDuel 1.0','<p>Выбери страну с большим значением. Три ошибки завершают игру. Управление — мышь, касание или клавиши ← и →. Нажми Enter для следующего вопроса. Клавиша Esc открывает паузу.</p><p>Для каждого показателя пары упорядочены по относительной разнице. От лёгкого уровня к экспертному разрыв уменьшается. Награда за ответ — 100, 150, 250 или 500 очков. За ответ быстрее трёх секунд добавляется 50 очков.</p><p>Серия из 5, 10 или 20 верных ответов умножает базовые очки на 1,5, 2 или 3. Случайная игра перемешивает показатели, оставшиеся после фильтрации.</p><p>Введи часть названия или выбери категорию. Для каждого показателя в игру попадают только страны с данными.</p><details><summary>Показатели и источники</summary><p>'+sources+'</p></details><p>Данные из таблиц Википедии. Выборка изменена и объединена. '+link('https://creativecommons.org/licenses/by-sa/4.0/','CC BY-SA 4.0')+'. Флаги — FlagCDN. Фото — Unsplash и Википедия. '+credits.join(' · ')+'</p>','Закрыть')
}
cards.forEach((c,i)=>c.onclick=()=>answer(i))
document.addEventListener('keydown',e=>{
 if(!playing||e.repeat||modal.open)return
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();answer(Number(e.key==='ArrowRight'))}
 if(e.key==='Enter'&&ready&&[document.body,$('next'),...cards].includes(document.activeElement)){e.preventDefault();advance()}
 if(e.key==='Escape')$('pause').click()
})
$('begin').onclick=start
menu()
try{drawGlobe()}catch{}
