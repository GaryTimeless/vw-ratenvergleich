async function kiVergleich(cars,signal){
 const woerterbuch={}
 const autos=cars.map(c=>{
  const Gruppen=equipment.vehicles[carId(c)]||{}
  for(const id of Object.values(Gruppen).flat())woerterbuch[id]=equipment.labels[id]
  return {...c,Farbe:lack(c.URL).farbe,Gruppen}
 })
 const r=await fetch('http://127.0.0.1:48673/vergleich',{method:'POST',headers:{'Content-Type':'application/json','X-VW-Vergleich':'1'},body:JSON.stringify({autos,woerterbuch}),signal})
 const {answer,cost,error}=await r.json()
 if(!r.ok)throw Error(error||'KI-Dienst nicht verfügbar.')
 const maps=autos.map(()=>new Map())
 const allowed=autos.map(c=>new Set(Object.values(c.Gruppen).flat()))
 if(!answer?.rows?.length||typeof answer.fazit!=='string')throw Error('KI-Antwort unvollständig.')
 const titles=new Set()
 for(const {title,cells} of answer.rows){
  if(typeof title!=='string'||!title.trim()||titles.has(title)||cells.length!==cars.length)throw Error('Ungültige Vergleichszeilen.')
  titles.add(title)
  cells.forEach(({text,ids},i)=>{
   if(!ids.length)return
   if(!Array.isArray(ids)||ids.some(id=>!allowed[i].has(id))||typeof text!=='string'||!text.trim())throw Error('Quellen der KI nicht eindeutig.')
   maps[i].set(title,{text:text.trim(),ids})
  })
 }
 if(!maps.some(m=>m.size))throw Error('Keine belegten Merkmale.')
 return {sets:maps.map((m,i)=>allowed[i].size?m:null),info:'KI · '+(typeof cost==='number'?cost.toFixed(4)+' USD · ':'')+answer.fazit}
}
