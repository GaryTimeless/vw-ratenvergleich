const $=id=>document.getElementById(id)
const key='autoauswahl:v1', hearts='vw-ratenvergleich:favoriten:v1'
const euros=new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'})
const eur=x=>x==null?'–':euros.format(x)
const effective=x=>x.type==='Leasing'&&x.months&&x.rate!=null&&x.down!=null?x.rate+x.down/x.months:null
function read(k,fallback){
 try{return JSON.parse(localStorage.getItem(k))??fallback}
 catch{$('msg').textContent='Speicher nicht verfügbar. Bitte Liste als Datei sichern.';return fallback}
}
let state=read(key,{cars:[],seen:[]}),editing=-1,choices=[]
function commit(){
 try{localStorage.setItem(key,JSON.stringify(state))}
 catch{$('msg').textContent='Änderungen nur vorübergehend. Bitte Liste als Datei sichern.'}
 render()
}
function insert(x){
 if(state.cars.some(y=>x.url?x.url===y.url:JSON.stringify(x)===JSON.stringify(y)))return
 state.cars.push(x)
}
function node(parent,tag,text){
 const e=document.createElement(tag);e.textContent=text;parent.append(e);return e
}
function picker(){
 const ids=new Set(read(hearts,[]))
 const vw=angebote.filter(x=>ids.has(x.URL.split('/').pop())).map(x=>({
 condition:x.Neu?'none':'electric',name:'VW '+x.Modell,url:x.URL,type:x.Art==='Credit'?'Finanzierung':x.Art==='Lease'?'Leasing':'Kauf',
 price:x.Kaufpreis,rate:x.Rate,down:x.Anzahlung,months:x.Monate,km:x.kmJahr,final:x.Schlussrate,interest:x.Effektivzins,
 note:[x.Ort,x.Händler,x.EZ?'EZ '+x.EZ:'Neuwagen',x.km!=null?x.km+' km':'',x.Ratenzahl?x.Ratenzahl+' Raten':'',x.Gesamt?'Gesamt '+eur(x.Gesamt):''].filter(Boolean).join(' · ')
 }))
 choices=[]
 $('pick').replaceChildren()
 for(const [label,cars] of [['VW-Herzen in diesem Browser',vw],['EVium',katalog.filter(x=>x.url.includes('www.evium.de/'))],['VW-Inserate',katalog.filter(x=>x.url.includes('/__app/search/car/')&&!vw.some(v=>v.url===x.url))],['mobile.de',katalog.filter(x=>x.url.includes('m.mobile.de/'))],['Modellpreise',katalog.filter(x=>!x.url.includes('m.mobile.de/')&&!x.url.includes('www.evium.de/')&&!x.url.includes('/__app/search/car/'))]]){
  const g=document.createElement('optgroup');g.label=label
  for(const x of cars)if(!state.cars.some(y=>y.url===x.url))g.append(new Option(x.name+' · '+eur(x.price)+(x.rate?' · '+eur(x.rate)+'/Monat':''),choices.push(x)-1))
  if(g.children.length)$('pick').append(g)
 }
 preview()
}
function preview(){
 const x=choices[$('pick').value]
 $('preview').textContent=x?[x.note,x.rate?x.type+' · '+eur(x.rate)+'/Monat · '+eur(x.down)+' vorab · '+x.months+' Monate · '+(x.km?x.km+' km/Jahr':'km/Jahr offen'):''].filter(Boolean).join(' · '):'Alle Angebote übernommen.'
 $('take').disabled=!x
}
function condition(x){
 if(x.condition)return x.condition
 if(x.url?.includes('evium.de/')||x.note?.includes('EZ '))return 'electric'
 return 'none'
}
function estimate(x){
 if(x.rate!=null||!x.price||condition(x)==='none')return
 return adac(x.price,Number(x.term||60),Number(x.down??Math.max(0,x.price-50000)),condition(x)==='electric')
}
function render(){
 $('list').replaceChildren()
 $('count').textContent=state.cars.length===1?'1 Favorit':state.cars.length+' Favoriten'
 const sort=$('sort').value,value=x=>Number((sort==='effective'?effective(x):sort==='rate'?(x.rate??estimate(x)?.rate):x[sort])??Infinity)
 for(const x of [...state.cars].sort((a,b)=>sort?value(a)-value(b):0)){
  const a=node($('list'),'article',''),info=node(a,'div','')
  const loan=estimate(x)
  node(info,'small',loan?'ADAC · Beispiel mit Schlussrate':x.type)
  node(info,'h2',x.name)
  fahrzeugFoto(info,x.url)
  node(info,'p',x.note||'')
  const actions=node(info,'div','');actions.className='line'
  if(x.url){const link=node(actions,'a','Quelle ↗');link.href=x.url;link.target='_blank';link.rel='noopener noreferrer'}
  node(actions,'button','Bearbeiten').onclick=()=>edit(state.cars.indexOf(x))
  const remove=node(actions,'button','Entfernen');remove.className='remove'
  remove.onclick=()=>{if(confirm(x.name+' aus den Favoriten entfernen?')){state.cars.splice(state.cars.indexOf(x),1);commit()}}
  const nums=node(a,'div','');nums.className='numbers'
  function cell(label,text){const div=node(nums,'div','');node(div,'small',label);node(div,'strong',text)}
  cell('Kaufpreis',eur(x.price))
  if(loan){
   cell('ADAC / Monat',eur(loan.rate))
   cell('Anzahlung',eur(loan.down))
   cell('Laufzeit',loan.months+' Monate')
   cell('Schlussrate',eur(loan.final))
   cell('Effektivzins',loan.interest.toLocaleString('de-DE')+' %')
   cell('Gesamt inkl. Anzahlung',eur(loan.total))
   cell('Monatsraten',loan.months-1)
  }else if(x.rate==null&&condition(x)!=='none'&&x.price){
   node(info,'p','ADAC-Beispiel nicht berechenbar. Kreditbetrag 2.500 bis 50.000 €, größer als die Schlussrate. Anzahlung prüfen.')
  }else if(x.type!=='Kauf'||x.rate!=null){
   cell('Rate / Monat',eur(x.rate))
   cell(x.type==='Leasing'?'Sonderzahlung':'Anzahlung',eur(x.down))
   cell('Laufzeit',x.months?x.months+' Monate':'–')
   cell('km pro Jahr',x.km?Number(x.km).toLocaleString('de-DE'):'–')
   if(x.type==='Leasing'){
    cell('Inkl. Sonderzahlung / Monat',eur(effective(x)))
    if(effective(x)!=null)cell('Raten + Sonderzahlung',eur(effective(x)*x.months))
   }else{
    cell('Schlussrate',eur(x.final))
    if(x.interest!=null)cell('Effektivzins',Number(x.interest).toLocaleString('de-DE')+' %')
   }
  }
 }
 picker()
}
function edit(i){
 editing=i
 const f=$('form');f.reset()
 if(i>=0)f.elements.condition.value=condition(state.cars[i])
 for(const [k,v] of Object.entries(state.cars[i]||{}))if(f.elements.namedItem(k))f.elements.namedItem(k).value=v??''
 $('editor').showModal()
}
function clean(obj){
 const x={}
 for(const input of $('form').elements){
  if(!input.name)continue
  const v=obj[input.name]
  if(v==null||v==='')continue
  x[input.name]=input.type==='number'?Number(v):String(v).trim()
  if(input.type==='number'&&(!Number.isFinite(x[input.name])||x[input.name]<Number(input.min)))throw Error('Zahl prüfen')
 }
 if(!x.name||!['Kauf','Finanzierung','Leasing'].includes(x.type)||(x.url&&new URL(x.url).protocol!=='https:'))throw Error('Modell, Vertragsart und Link prüfen')
 return x
}
$('form').onsubmit=e=>{
 e.preventDefault()
 try{
  const x=clean(Object.fromEntries(new FormData(e.target)))
  if(x.url&&state.cars.some((y,i)=>i!==editing&&y.url===x.url))throw Error('Dieses Inserat ist bereits gespeichert.')
  if(editing<0)insert(x);else state.cars[editing]=x
  $('editor').close();commit()
 }catch(err){alert(err.message)}
}
$('cancel').onclick=()=>$('editor').close()
$('add').onclick=()=>edit(-1)
$('pick').onchange=preview
$('take').onclick=()=>{insert(choices[$('pick').value]);commit()}
$('sort').onchange=render
$('save').onclick=()=>{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify(state.cars,null,2)],{type:'application/json'}))
 link.download='Auto-Favoriten.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
}
$('load').onchange=async e=>{
 try{const items=JSON.parse(await e.target.files[0].text()).map(clean);items.forEach(insert);commit()}
 catch{alert('Bitte eine gültige Favoriten-Datei wählen.')}
 e.target.value=''
}
window.addEventListener('storage',e=>{if(e.key===key){state=read(key,state);render()}if(e.key===hearts)picker()})
function start(){
 if(location.hash==='#evium'){
  for(const x of katalog.slice(0,14))if(!state.seen.includes(x.url)){insert(x);state.seen.push(x.url)}
  commit()
 }else render()
}
window.onhashchange=start
start()
