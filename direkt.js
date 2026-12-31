;(()=>{
 const dlg=$('cmp'),pick=$('cmpPick'),grid=$('matrix')
 let cars=[],chosen=new Set()
 const add=(parent,tag,text='')=>{
  const e=document.createElement(tag);e.textContent=text;parent.append(e);return e
 }
 function draw(){
  const selected=cars.filter(c=>chosen.has(carId(c)))
  $('choose').textContent='Auswahl ('+selected.length+'/'+cars.length+')'
  grid.replaceChildren()
  if(selected.length<2){
   $('summaryCmp').textContent=cars.length<2?'Markiere mindestens zwei Fahrzeuge mit dem Herz auf der VW-Seite.':'Wähle mindestens zwei Fahrzeuge aus.'
   return
  }
  const sets=selected.map(c=>{
   const groups=equipment.vehicles[carId(c)]||{}
   const ids=new Set(Object.entries(groups).filter(([name])=>name!=='Inseratstitel').flatMap(([,items])=>items))
   return ids.size?ids:null
  })
  const known=sets.filter(Boolean)
  const search=$('findFeature').value.split(',').map(normalize).filter(Boolean)
  const mode=$('mode').value
  const items=[...new Set(known.flatMap(s=>[...s]))].map(id=>({id,count:known.filter(s=>s.has(id)).length}))
    .filter(({id,count})=> (!search.length||search.some(q=>terms[id].includes(q)))&&
     (mode==='all'||mode==='diff'&&count<known.length||mode==='only'&&count===1&&known.length===sets.length||mode==='same'&&count===sets.length))
    .sort((a,b)=>a.count-b.count||equipment.labels[a.id].localeCompare(equipment.labels[b.id],'de'))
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
  for(const {id,count} of items){
   const unique=count===1&&known.length===sets.length
   const tr=row(equipment.labels[id],sets.map(s=>!s?'?':s.has(id)?unique?'✓ nur hier':'✓':'–'))
   sets.forEach((s,i)=>tr.cells[i+1].className=s?.has(id)?unique?'yes only':'yes':'missing')
  }
  for(const [name,get] of [
   ['Kaufpreis',x=>eur(x.Kaufpreis)],['Farbe',x=>lack(x.URL).farbe||'–'],
   ['EZ',x=>x.Neu?'Neuwagen':x.EZ?.split('-').reverse().join('/')||'–'],
   ['Kilometerstand',x=>x.km==null?'–':num(x.km)+' km'],['Akku',x=>x.kWh?num(x.kWh)+' kWh':'–'],
   ['Ab Karlsruhe',x=>x.Distanz==null?'–':Math.round(x.Distanz)+' km'],
   ['Vertrag',x=>x.Beispiel?'ADAC-Beispiel':x.Art==='Credit'?'Finanzierung':x.Art==='Lease'?'Leasing':'–'],
   ['Einmalzahlung',x=>eur(x.Anzahlung)],['Monate',x=>x.Monate||'–'],['Schlussrate',x=>x.Art==='Lease'?'entfällt':eur(x.Schlussrate)]
  ]){
   const values=selected.map(get)
   if(!search.length&&(mode==='all'||mode==='diff'&&new Set(values).size>1))row(name,values)
  }
  if(!items.length)add(grid,'p','Keine passenden Ausstattungsmerkmale in dieser Ansicht.')
  grid.scrollTop=grid.scrollLeft=0
 }
 function init(){
  cars=angebote.filter(x=>favorites.has(carId(x)))
  chosen=new Set(cars.map(carId))
  pick.replaceChildren()
  for(const c of cars){
   const label=add(pick,'label'),cb=add(label,'input')
   cb.type='checkbox';cb.checked=true
   cb.onchange=()=>{chosen[cb.checked?'add':'delete'](carId(c));draw()}
   label.append(c.Modell+' · '+c.Ort+' · '+eur(c.Rate)+' · '+eur(c.Kaufpreis))
  }
  draw()
 }
 $('choose').onclick=()=>{pick.hidden=!pick.hidden;$('choose').setAttribute('aria-expanded',!pick.hidden)}
 $('compare').onclick=()=>{
  pick.hidden=true;$('choose').setAttribute('aria-expanded','false')
  $('mode').value='diff';$('findFeature').value=''
  init();dlg.showModal()
 }
 $('cmpClose').onclick=()=>dlg.close()
 $('mode').onchange=draw
 $('findFeature').oninput=e=>{e.stopPropagation();draw()}
 dlg.addEventListener('input',e=>e.stopPropagation())
 window.addEventListener('storage',e=>{if(dlg.open&&(!e.key||e.key===storageKey))init()})
})()
