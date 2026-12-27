// Проверка игры без сети и браузера.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const elements={},storage={}
function element(){
 return {dataset:{},children:[],classList:{add(){}},style:{},setAttribute(){},insertAdjacentHTML(){},
 querySelector:element,showModal(){this.open=true},close(){this.open=false;this.onclose?.()},
 focus(){},value:'',append(...els){this.children.push(...els)},replaceChildren(){this.children=[]}}
}
const context={
 document:{getElementById:id=>elements[id]??=element(),querySelectorAll:()=>[],addEventListener(){},createElement:element,createTextNode:String},
 localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v},performance,assert,Option:class {},
 matchMedia:()=>({matches:true}),console,storage,URL,URLSearchParams,AbortController,setTimeout,clearTimeout,fetch:async()=>{throw Error('offline')}
}
const files=['data','scenes','metrics','game'].map(n=>fs.readFileSync('docs/'+n+'.js','utf8'))
const code=process.argv[2]?fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0]:files.join('\n')
vm.runInNewContext(code+`
assert.equal(countries.length,150)
assert.equal(new Set(countries.map(c=>c.code)).size,150)
assert.equal(categories.length,9)
assert.equal(builtins.length,40)
assert.equal(visible.length,40)
assert.equal($('levels').children.length,4)
let count=0
for(const key of builtins){
 const m=metrics[key]
 assert.equal(countries.filter(c=>Number.isFinite(c[key])).length,m.count)
 assert(m.source.includes('wikipedia.org/w/index.php?oldid='))
 assert(shapes[m.icon])
 let gap=Infinity
 for(level=0;level<4;level++){
  const group=pairsFor(key,level)
  assert(group.length>=10);assert(group[0].gap<=gap)
  gap=group.at(-1).gap
  selected=key;start()
  const seen=new Set()
  for(let n=0;n<10;n++){
   assert.equal(metric,key)
   const id=pair.map(c=>c.code).sort().join('')
   assert(!seen.has(id));seen.add(id)
   const before=score
   assert(pair.every(c=>Number.isFinite(c[metric])))
   assert.notEqual(pair[0][metric],pair[1][metric])
   answer(Number(pair[0][metric]<pair[1][metric]));answer(1)
   assert.ok(score>before);assert.equal(lives,3)
   advance();count++
  }
 }
}
level=1;menu()
for(const [q,key] of [['Количество островов','isles'],['ОБЪЁМ ВЫПЛАВКИ СТАЛИ','steel'],['чай','tea']]){
 $('query').value=q;$('query').oninput()
 assert.equal(selected,key)
}
$('query').value='экспорт кофе';$('query').oninput()
assert($('begin').disabled)
$('reset').onclick()
assert.equal(visible.length,40)
$('categories').children.find(b=>b.textContent==='Спорт').onclick()
assert.equal(visible.length,3);start()
const drawn=new Set()
for(let i=0;i<3;i++){
 drawn.add(metric);assert.equal(metrics[metric].category,'Спорт')
 answer(Number(pair[0][metric]>pair[1][metric]));advance()
}
assert.equal(drawn.size,3);assert.equal(lives,0);assert(modal.open)
$('resume').onclick();assert.equal(lives,3)
console.log(count,'проверенных раундов, фильтры, итог игры и повторный запуск — ОК')
`,context)
