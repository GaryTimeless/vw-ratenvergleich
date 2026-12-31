;(()=>{
 const dlg=$('cmp'),pick=$('cmpPick'),grid=$('matrix')
 let cars=[],chosen=new Set()
 const add=(parent,tag,text='')=>{
  const e=document.createElement(tag);e.textContent=text;parent.append(e);return e
 }
 let result=null,active=null,raw=false
 function resetKI(){
  active?.abort()
  active=result=null
  raw=false
  $('kiInfo').textContent=''
  $('askKI').disabled=false
  $('rawCmp').hidden=true
 }
 async function startKI(){
  const selected=cars.filter(c=>chosen.has(carId(c)))
  if(selected.length<2||active)return
  resetKI()
  const run=active=new AbortController()
  $('askKI').disabled=true
  $('kiInfo').textContent='KI vergleicht '+selected.length+' Inserate über OpenRouter … Bis dahin siehst du die lokale Tabelle.'
  draw()
  try{
   const data=await kiVergleich(selected,AbortSignal.any([run.signal,AbortSignal.timeout(110000)]))
   if(active!==run)return
   result=data
   $('rawCmp').hidden=false
   $('rawCmp').textContent='Alle VW-Daten'
   $('kiInfo').textContent=data.info
   draw()
  }catch(e){
   if(active===run)$('kiInfo').textContent='Lokale Tabelle · '+(e instanceof TypeError?'Mac-Dienst nicht erreichbar. Lokalen Netzwerkzugriff im Browser erlauben.':e.message)
  }finally{
   if(active===run){active=null;$('askKI').disabled=false}
  }
 }
 $('askKI').onclick=startKI
 $('rawCmp').onclick=()=>{
  raw=!raw
  $('rawCmp').textContent=raw?'Zur KI-Tabelle':'Alle VW-Daten'
  $('kiInfo').textContent=raw?'Lokale Tabelle · vollständige VW-Liste':result.info
  draw()
 }
 dlg.addEventListener('close',resetKI)
 function draw(){
  const selected=cars.filter(c=>chosen.has(carId(c)))
  $('askKI').hidden=selected.length<2
  $('choose').textContent='Auswahl ('+selected.length+'/'+cars.length+')'
  grid.replaceChildren()
  if(selected.length<2){
   $('summaryCmp').textContent=cars.length<2?'Markiere mindestens zwei Fahrzeuge mit dem Herz auf der VW-Seite.':'Wähle mindestens zwei Fahrzeuge aus.'
   return
  }
  const ai=result&&!raw
  const sets=ai?result.sets:selected.map(c=>{
   const groups=equipment.vehicles[carId(c)]||{}
   const ids=new Set(Object.entries(groups).filter(([name])=>name!=='Inseratstitel').flatMap(([,items])=>items))
   if(!ids.size)return null
   const map=new Map()
   for(const id of ids){
    const raw=equipment.labels[id]
    const [title,value]=Object.hasOwn(zuordnung,raw)?zuordnung[raw]:[raw,'']
    if(!map.has(title))map.set(title,{ids:[],values:new Set()})
    const cell=map.get(title)
    cell.ids.push(id)
    if(value)cell.values.add(value)
   }
   for(const cell of map.values())cell.text=[...cell.values].sort().join(' · ')||'✓'
   return map
  })
  const known=sets.filter(Boolean)
  const search=$('findFeature').value.split(',').map(normalize).filter(Boolean)
  const mode=$('mode').value
  const items=[...new Set(known.flatMap(s=>[...s.keys()]))].map(title=>{
   const cells=known.map(s=>s.get(title))
   const count=cells.filter(Boolean).length
   const diff=new Set(cells.map(c=>c?.text)).size>1
   const matches=!search.length||search.some(q=>normalize(title).includes(q)||cells.some(c=>c&&
    (normalize(c.text).includes(q)||c.ids.some(id=>terms[id].includes(q)))))
   return {title,count,diff,matches}
  }).filter(({count,diff,matches})=>matches&&(mode==='all'||mode==='diff'&&diff||
    mode==='only'&&count===1&&known.length===sets.length||mode==='same'&&!diff&&count===sets.length))
    .sort((a,b)=>ai?0:a.count-b.count||a.title.localeCompare(b.title,'de'))
  $('summaryCmp').textContent=items.length+' Merkmale · '+known.length+' von '+sets.length+' Ausstattungslisten verfügbar'
  const table=add(grid,'table'),head=add(add(table,'thead'),'tr')
  add(head,'th','Fahrzeug / Inserat')
  selected.forEach((c,i)=>{
   const th=add(head,'th'),link=add(th,'a',(i+1)+'. '+c.Modell)
   link.href=c.URL;link.target='_blank';link.rel='noopener noreferrer'
   add(th,'small',c.Ort)
   add(th,'small',eur(c.Rate)+' / Monat')
  })
  const body=add(table,'tbody')
  function row(title,values){
   const tr=add(body,'tr');add(tr,'th',title)
   values.forEach(v=>add(tr,'td',v))
   return tr
  }
  for(const {title,count} of items){
   const unique=!ai&&count===1&&known.length===sets.length
   const tr=row(title,sets.map(s=>!s?'?':s.has(title)?s.get(title).text+(unique?' · nur hier':''):'–'))
   sets.forEach((s,i)=>{
    const cell=s?.get(title),td=tr.cells[i+1]
    td.className=cell?unique?'yes only':'yes':'missing'
    if(cell&&$('original').checked)for(const id of cell.ids){
     if(ai||cell.ids.length>1||equipment.labels[id]!==title)add(td,'small',equipment.labels[id])
    }
   })
  }
  for(const [name,get] of [
   ['Kaufpreis',x=>eur(x.Kaufpreis)],['Farbe',x=>lack(x.URL).farbe||'–'],
   ['EZ',x=>x.Neu?'Neuwagen':x.EZ?.split('-').reverse().join('/')||'–'],
   ['Kilometerstand',x=>x.km==null?'–':num(x.km)+' km'],['Akku',x=>x.kWh?num(x.kWh)+' kWh':'–'],
   ['Ab Karlsruhe',x=>x.Distanz==null?'–':Math.round(x.Distanz)+' km'],
   ['Vertrag',x=>x.Beispiel?'ADAC-Beispiel':x.Art==='Credit'?'Finanzierung':x.Art==='Lease'?'Leasing':'–'],
   ['Produkt',x=>x.Produkt||'–'],['Rate',x=>eur(x.Rate)],['Anzahl Raten',x=>x.Ratenzahl??'–'],
   ['Effektivzins',x=>x.Effektivzins!=null?num(x.Effektivzins)+' %':'–'],['km/Jahr',x=>x.kmJahr??'–'],['Gesamtbetrag',x=>eur(x.Gesamt)],
   ['Einmalzahlung',x=>eur(x.Anzahlung)],['Monate',x=>x.Monate||'–'],['Schlussrate',x=>x.Art==='Lease'?'entfällt':eur(x.Schlussrate)]
  ]){
   const values=selected.map(get)
   if(!search.length&&(mode==='all'||mode==='diff'&&new Set(values).size>1))row(name,values)
  }
  if(!items.length)add(grid,'p','Keine passenden Ausstattungsmerkmale in dieser Ansicht.')
  grid.scrollTop=grid.scrollLeft=0
 }
 function init(){
  resetKI()
  cars=angebote.filter(x=>favorites.has(carId(x)))
  chosen=new Set(cars.map(carId))
  pick.replaceChildren()
  for(const c of cars){
   const label=add(pick,'label'),cb=add(label,'input')
   cb.type='checkbox';cb.checked=true
   cb.onchange=()=>{resetKI();chosen[cb.checked?'add':'delete'](carId(c));draw()}
   label.append(c.Modell+' · '+c.Ort+' · '+eur(c.Rate)+' · '+eur(c.Kaufpreis))
  }
  draw()
 }
 $('choose').onclick=()=>{pick.hidden=!pick.hidden;$('choose').setAttribute('aria-expanded',!pick.hidden)}
 $('compare').onclick=()=>{
  pick.hidden=true;$('choose').setAttribute('aria-expanded','false')
  $('mode').value='diff';$('findFeature').value=''
  init();dlg.showModal();startKI()
 }
 $('cmpClose').onclick=()=>dlg.close()
 $('original').onchange=draw
 $('mode').onchange=draw
 $('findFeature').oninput=e=>{e.stopPropagation();draw()}
 dlg.addEventListener('input',e=>e.stopPropagation())
 window.addEventListener('storage',e=>{if(dlg.open&&(!e.key||e.key===storageKey))init()})
})()
