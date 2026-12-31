function combined(saved){
 const hearts=new Set(read('vw-ratenvergleich:favoriten:v1',[]))
 const map=new Map()
 const put=(x,source,star=false)=>{
  const id=source==='Modell'?source+x.name:x.url?.split('?utm_')[0]||x.name
  const old=map.get(id)
  const note=x.note||old?.note||''
  const row={...old,...x,source:old?.source||source,star:star||old?.star,note}
  row.ez ||= note.match(/EZ (?:\d\d\.)?(\d\d[./]\d{4})/)?.[1]
  row.mileage ??= Number(note.match(/([\d.]+) km ·/)?.[1]?.replaceAll('.','')??NaN)
  if(!Number.isFinite(row.mileage))row.mileage=null
  row.features=[row.features,note].filter(Boolean).join(' ')
  map.set(id,row)
 }
 for(const v of angebote){
  const key=v.URL.split('/').pop()
  const details=Object.values(equipment.vehicles[key]||{}).flat().map(i=>equipment.labels[i]).join(' · ')
  const dist=karlsruheKm[v.Ort.slice(0,5)]
  const car={name:'VW '+v.Modell,url:v.URL,price:v.Kaufpreis,mileage:v.km,dist,equipment:details,type:v.Art==='Lease'?'Leasing':v.Art==='Credit'?'Finanzierung':'Kauf',ez:v.EZ?.split('-').reverse().join('/'),km:Number(v.kmJahr)||null}
  for(const [k,col] of Object.entries({rate:'Rate',down:'Anzahlung',months:'Monate',interest:'Effektivzins',final:'Schlussrate'}))if(v[col]!=null)car[k]=Number(v[col])
  car.note=[v.Ort,v.Händler,v.Neu?'Neuwagen':'EZ '+car.ez,v.km!=null?v.km.toLocaleString('de-DE')+' km':'',v.kWh?v.kWh+' kWh':'',car.km?car.km+' km/Jahr':''].filter(Boolean).join(' · ')
  put(car,'VW',hearts.has(key))
 }
 const origin=x=>x.url?.includes('mobile.de/')?'mobile.de':x.url?.includes('evium.de/')?'EVium':x.url?.includes('volkswagen.de/')?'VW':'Eigene'
 for(const [i,x] of katalog.slice(0,18).entries())put(x,origin(x),i<14&&(local||!saved.seen.includes(x.url)))
 for(const x of data.cars)put(x,origin(x),local&&katalog.slice(0,14).some(c=>c.url===x.url))
 for(const x of saved.cars)put(x,origin(x),true)
 for(const x of technik){
  const base=katalog.slice(18).find(y=>y.name===x.name)
  put({...base,name:x.name,url:x.source,price:x.price,type:'Modellpreis',note:x.description,tech:x},'Modell')
 }
 return [...map.values()]
}
function techInfo(x){
 const t=x.tech||technik.find(z=>norm(z.name)===norm(x.match?.model||x.name))
 if(!t)return ''
 return [t.battery&&t.battery+' kWh',t.boot&&t.boot+' l Kofferraum',t.charge&&t.charge+' kW DC',t.time&&t.time+' min (10–80 %) '+(t.timeNote||''),t.range&&'Autobahn Winter/Sommer '+t.range.join('/')+' km'].filter(Boolean).join(' · ')
}
