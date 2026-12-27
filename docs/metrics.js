const $=id=>document.getElementById(id)
const levels=['Лёгкая','Средняя','Сложная','Эксперт']
const hints=['Большая разница между странами.','Разница заметна, но выбор уже сложнее.','Значения близки. Внимание к деталям!','Почти равные значения. Самые трудные пары.']
const shapes={
 factory:'M3 21V10l6 4V9l6 4V3h4l2 18zM7 17h1m4 0h1m4 0h1',
 medal:'M4 3h6l6 9m4-9h-6l-2 3M5 3l4 9m11-9-5 9M12 11a5 5 0 1 1-.01 0',
 leaf:'M4 20 16 8M6 18C0 8 11 4 21 3c0 10-4 19-15 15Z',
 road:'M7 3 3 21M17 3l4 18M12 3v3m0 5v3m0 5v2',
 star:'m12 2 3 7 7 .5-5.5 5L18 22l-6-4-6 4 1.5-7.5-5.5-5L9 9Z',
 mix:'M3 5h3c5 0 7 14 12 14h3m-3-3 3 3-3 3M3 19h3c2 0 3-2 4-4m4-6c1-2 2-4 4-4h3m-3-3 3 3-3 3',
 area:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15',
 pop:'M3 20v-2a6 6 0 0 1 12 0v2M9 4a3.5 3.5 0 1 0 .01 0M16 5a3 3 0 0 1 0 6m1 3q4 0 4 6',
 density:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
 gdp:'M4 20V12h3v8zM11 20V8h3v12zM18 20V4h3v16z',
 life:'M12 21L4 13C-3 6 6-1 12 6C18-1 27 6 20 13ZM4 12h5l2-3 2 6 2-3h5',
 water:'M12 2C10 6 5 10 5 14a7 7 0 0 0 14 0c0-4-5-8-7-12ZM9 15q0 2 2 2',
 custom:'M4 4h16v16H4zM4 10h16M10 10v10'
}
function shape(key){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+(shapes[key]||shapes.custom)+'"/></svg>'
}
const builtins=Object.keys(metrics)
const categories=['Все',...new Set(builtins.map(k=>metrics[k].category))]
const normalize=s=>s.toLowerCase().replace(/ё/g,'е').trim()
let selected='mix',level=1,playing=false,queue=[],buckets={}
let category='Все',visible=[],pool=[]
function menu(){
 playing=false
 $('home').hidden=false;$('play').hidden=true;$('pause').hidden=true
 $('best').textContent=fmt(best)
 $('totals').textContent=countries.length+' стран · '+builtins.length+' показателей · 3 жизни'
 $('levels').replaceChildren()
 levels.forEach((s,i)=>{
  const b=document.createElement('button');b.textContent=s;b.onclick=()=>{level=i;highlight()}
  $('levels').append(b)
 })
 $('categories').replaceChildren()
 for(const name of categories){
  const btn=document.createElement('button')
  btn.textContent=name
  btn.onclick=()=>{category=name;selected='mix';filterMetrics()}
  $('categories').append(btn)
 }
 filterMetrics()
}
function filterMetrics(){
 const words=normalize($('query').value).split(/\s+/)
 visible=builtins.filter(k=>{
  const m=metrics[k]
  const text=normalize([m.label,m.tags,m.category,m.question].join(' '))
  return (category==='Все'||m.category===category)&&words.every(w=>text.includes(w))
 })
 if(!visible.includes(selected))selected='mix'
 const n=visible.length
 $('found').textContent=n+' из '+builtins.length
 $('begin').disabled=!n
 $('mix').hidden=n<2
 $('empty').hidden=!!n
 if(n===1)selected=visible[0]
 $('mix').innerHTML=shape('mix')+'Случайный показатель'
 $('choices').replaceChildren()
 for(const k of visible){
  const m=metrics[k],b=document.createElement('button')
  b.dataset.mode=k
  b.innerHTML=shape(m.icon)
  b.append(document.createTextNode(m.label))
  b.title=m.detail
  b.onclick=()=>{selected=k;highlight()}
  $('choices').append(b)
 }
 $('choices').scrollTop=0
 if($('choices').scrollHeight>$('choices').clientHeight)$('found').textContent+='  ↓'
 highlight()
}
function highlight(){
 Array.from($('levels').children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===level)))
 Array.from($('categories').children).forEach(el=>el.setAttribute('aria-pressed',String(el.textContent===category)))
 $('levelHint').textContent=hints[level]
 document.querySelectorAll('[data-mode]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.mode===selected)))
 const m=metrics[selected]
 $('status').textContent=m?m.label+' · Стран: '+m.count+' · '+m.unit:
  visible.length?'Случайный порядок без повторов до конца списка.':''
}
$('mix').onclick=()=>{selected='mix';highlight()}
$('query').oninput=()=>{selected='mix';filterMetrics()}
$('query').onkeydown=e=>{if(e.key==='Enter'&&visible.length===1)start()}
$('reset').onclick=()=>{$('query').value='';category='Все';selected='mix';filterMetrics();$('query').focus()}
// Ранжируем пары отдельно в каждом показателе. Ноль и отрицательные числа допустимы.
function pairsFor(key,difficulty){
 const list=[]
 for(let i=0;i<countries.length;i++)for(let j=i+1;j<countries.length;j++){
  const a=countries[i],b=countries[j],x=a[key],y=b[key]
  if(!Number.isFinite(x)||!Number.isFinite(y)||x===y)continue
  list.push({a,b,gap:Math.abs(x-y)/Math.max(Math.abs(x),Math.abs(y))})
 }
 list.sort((a,b)=>b.gap-a.gap)
 const cuts=[0,.35,.7,.92,1].map(f=>Math.floor(list.length*f))
 const part=list.slice(cuts[difficulty],cuts[difficulty+1])
 return part.length?part:list
}
function takeRandom(arr){return arr.splice(Math.floor(Math.random()*arr.length),1)[0]}
function nextPair(){
 if(!queue.length)queue=[...pool]
 let k=takeRandom(queue)
 if(k===metric&&queue.length){queue.push(k);k=queue.shift()}
 metric=k
 if(!buckets[k]?.length)buckets[k]=pairsFor(k,level)
 const {a,b}=takeRandom(buckets[k])
 pair=Math.random()<.5?[a,b]:[b,a]
}
function drawGlobe(){
 const ctx=$('earth').getContext('2d')
 ctx.scale(2,2);ctx.translate(225,193)
 const circle=(x,y,r,fill)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill()}
 const g=ctx.createRadialGradient(-56,-80,10,0,0,167)
 g.addColorStop(0,'#2b4662');g.addColorStop(.85,'#172436');g.addColorStop(1,'#213a46')
 circle(0,0,159,g)
 ctx.save();ctx.rotate(-.27)
 ctx.strokeStyle='#8fdcdb33';ctx.lineWidth=.85
 for(let i=-6;i<=6;i++){
  const a=i*Math.PI/12
  ctx.beginPath();ctx.ellipse(0,159*Math.sin(a),159*Math.cos(a),.3,0,0,2*Math.PI);ctx.stroke()
  if(i>=0){ctx.beginPath();ctx.ellipse(0,0,159*Math.cos(a),159,0,0,2*Math.PI);ctx.stroke()}
 }
 const land=new Path2D('M-108 -37L-77 -58L-34 -57L-19 -37L8 -34L21 -1L44 0L24 25L19 64L-18 110L-36 106L-49 57L-56 17L-81 9L-111 10L-126 -8Z M-83 -66L-83 -83L-64 -95L-72 -109L-44 -99L-31 -119L-9 -143L32 -152L59 -130L80 -122L116 -92L146 -63L140 -21L113 8L107 -6L87 -26L75 -20L61 10L45 -39L35 -28L31 -9L9 -28L6 -46L-20 -56L-21 -81L-37 -72L-32 -54L-53 -73Z M-99 -103L-90 -121L-84 -100L-96 -93Z M28 89L41 58L43 86L34 99Z M-142 10L-120 44L-112 83L-99 103L-117 108L-145 60Z')
 for(let x=-156;x<=156;x+=5)for(let y=-156;y<=156;y+=5){
  const pt=new DOMPoint(x,y).matrixTransform(ctx.getTransform())
  if(x*x+y*y<24500&&ctx.isPointInPath(land,pt.x,pt.y))circle(x,y,1.8,y<0?'#99e5bd':'#6dc6b0')
 }
 ctx.restore()
 ctx.strokeStyle='#caf76288';ctx.lineWidth=1.2;ctx.beginPath();ctx.ellipse(0,0,211,53,-.42,0,Math.PI*2);ctx.stroke()
 for(const [x,y] of [[-72,-80],[86,21],[-147,104],[166,-101]]){
  circle(x,y,13,'#caff6240');circle(x,y,6,'#cbf866');circle(x,y,2,'#192539')
 }
}

