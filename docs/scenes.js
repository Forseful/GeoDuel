// Пейзажи рисуются сразу, даже когда сеть недоступна.
function landscape(c){
 let seed=c.code.charCodeAt(0)*133+c.code.charCodeAt(1)
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const colors={
 snow:['#3986c9','#ffd5bf','#938fc1','#385893','#153355'],
 city:['#f57856','#ffdc95','#d37265','#873f59','#442842'],
 forest:['#3b9baf','#ffedb9','#64a9a0','#28787c','#0c444f'],
 desert:['#e55f4d','#ffe99a','#ec8548','#be4735','#722636'],
 island:['#18a5d6','#ccf5d6','#57b5a9','#0d878a','#064053']
 }[c.scene]
 const [sky,haze,far,mid,ink]=colors
 let s='<svg class="art" viewBox="0 0 640 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
 s+='<defs><linearGradient id="sky'+c.code+'" x2="0" y2="1"><stop stop-color="'+sky+'"/><stop offset=".62" stop-color="'+haze+'"/></linearGradient></defs><rect width="640" height="540" fill="url(#sky'+c.code+')"/>'
 const path=(d,col)=>s+='<path d="'+d+'" fill="'+col+'"/>'
 const rect=(x,y,w,h,col)=>s+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+col+'"/>'
 const sun=c.code==='jp'?425:214
 s+='<circle cx="'+sun+'" cy="151" r="63" fill="#ffefbc"/>'
 for(let i=0;i<18;i++)rect(rand()*600-40,65+rand()*169,20+rand()*140,1+rand()*5,'#fff7dd55')
 function ridge(y,h,col){
 let d='M0 540'
 for(let x=0;x<=660;x+=20)d+=' L'+x+' '+(y-h*(.42+.37*Math.sin(x/73+y)+rand()*.36))
 path(d+'V540Z',col)
 }
 ridge(310,105,far)
 if(c.scene==='snow'){
 path('M-80 345 Q130 281 280 118 L320 118 Q450 268 740 325Z',mid)
 path('M149 232L280 118H320L425 214L349 173L361 200L314 156L306 177L285 152L232 211L244 177Z','#fff1e0')
 path('M297 137L181 298H58L215 211L186 244Z','#f0b3c05c')
 }
 ridge(338,72,mid)
 rect(0,320,640,220,c.scene==='desert'?far:mid)
 for(let i=0;i<115;i++)rect(rand()*640,320+rand()*147,rand()*86,rand()*3,'#ffecb447')
 if(c.scene==='city'){
 for(let i=-5;i<670;i+=28){
 let y=218+rand()*85
 rect(i,y,30,330-y,rand()>.5?mid:far)
 path('M'+i+' '+y+'l15 -10 15 10Z',ink)
 for(let j=y+10;j<320;j+=16)for(let k=4;k<26;k+=10)rect(i+k,j,5,10,ink)
 }
 for(let i=0;i<3;i++){
 let x=317+i*55,y=i===1?162:193
 rect(x,y,56,310-y,'#c4674c')
 path('M'+x+' '+y+' q0 -32 28 -49 q28 17 28 49Z',ink)
 rect(x+27,y-64,2,20,ink)
 for(let j=0;j<4;j++)rect(x+5+j*13,y+10,7,29,mid)
 }
 rect(487,127,33,177,mid);rect(483,106,41,26,'#ffe0a2')
 path('M483 106L503 47L524 106Z',ink)
 for(let j=0;j<4;j++)rect(488+j*9,111,5,18,ink)
 }
 if(c.code==='jp'){
 rect(122,109,4,236,ink)
 for(let i=0;i<5;i++){
 let y=170+i*37,w=47+i*9
 rect(124-w/2,y,w,42,'#ba4435')
 for(let j=0;j<6;j++)rect(128-w/2+j*w/6,y,5,40,ink)
 path('M'+(124-w)+' '+y+'q'+w/2+' 8 '+w+' -32q'+w/2+' 40 '+w+' 32l-12 11h-'+(2*w-24)+'Z',ink)
 }
 for(let i=0;i<220;i++){
 let x=rand()*230,y=rand()*92-x*.24
 s+='<circle cx="'+x+'" cy="'+y+'" r="'+(4+rand()*14)+'" fill="'+(rand()>.5?'#ffbdcc':'#e98ca8')+'"/>'
 }
 }
 if(c.scene==='desert')path('M0 390L207 164L349 343L447 222L650 408Z',mid)
 if(c.scene==='island'||c.scene==='forest')for(let i=0;i<48;i++){
 let x=rand()*640,y=285+rand()*55
 path('M'+x+' '+y+'l18 -'+(rand()*75+12)+' 18 92Z',ink)
 }
 ridge(488,123,ink)
 for(let i=0;i<7;i++){
 let x=220+rand()*180,y=50+rand()*64
 s+='<path d="M'+x+' '+y+'q6 -1 10 5q2 -6 9 -7" stroke="'+ink+'" fill="none" stroke-width="2"/>'
 }
 return s+'</svg>'
}

async function photo(card,c){
 const pic=card.querySelector('.photo')
 const direct={jp:'1493976040374-85c8e12f0c0e',it:'1516483638261-f4dbaf036963'}
 if(direct[c.code]){
   pic.src='https://images.unsplash.com/photo-'+direct[c.code]+'?auto=format&fit=crop&w=1100&q=85'
   pic.onload=()=>pic.style.opacity=1
   pic.onerror=()=>wikiPhoto(card,c,pic)
 }else wikiPhoto(card,c,pic)
}
async function wikiPhoto(card,c,pic){
 try{
 const endpoint='https://en.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(c.photo.replaceAll(' ','_'))
 const r=await fetch(endpoint,{signal:AbortSignal.timeout(6000)})
 if(!r.ok)return
 const page=await r.json()
 const url=page.thumbnail?.source
 if(!url?.startsWith('https://upload.wikimedia.org/')||url.includes('.svg'))return
 pic.onerror=null
 pic.onload=()=>{if(!card.contains(pic))return;pic.style.opacity=1;card.dataset.credit=url.split('/').slice(-2,-1)[0]}
 pic.src=url
 }catch{}
}
