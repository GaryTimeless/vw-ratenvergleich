function matchCar(car,variants){
 const canon=s=>s.toLowerCase().normalize('NFD').replace(/a6 e-tron avant/g,'a6avantetron').replace(/volkswagen/g,'vw').replace(/\+/g,'plus').replace(/[^a-z0-9]/g,'')
 const name=canon(car.name)
 const key=(car.hsnTsn||[car.hsn,car.tsn].join('/')).toUpperCase()
 const hits=variants.filter(x=>x.key?.split(', ').includes(key))
 if(hits.length===1)return hits[0]
 const options=(hits.length?hits:variants).filter(x=>name.startsWith(canon(x.model)))
 .sort((a,b)=>canon(b.model).length-canon(a.model).length)
 const best=options[0]
 if(!best)return
 const tail=name.slice(canon(best.model).length)
 if(/^(?:splus|plus|awd|4motion|gtx|brabus|sportback|tourer|allrad|coupe|max)/.test(tail))return
 if(/id7pro$/.test(canon(best.model))&&tail.startsWith('s'))return
 return best
}
function insured(x,calc){
 const match=matchCar(x,tariffs?.variants||[])
 const own=quotes[x.url]
 const tariff=own||match
 const monthly=tariff?.year>0?tariff.year/12:null
 const total=monthly==null||calc==null?null:monthly+calc
 return {match,tariff,monthly,total,listed:monthly!=null&&x.rate!=null?monthly+x.rate:null}
}
function insuranceCard(card,x){
 const t=x.tariff
 const line=add(card,'p','')
 if(t?.year){
  line.textContent=(quotes[x.url]?'Eigener Eintrag':t.approx?'Näherung':'Modellrichtwert')+' · '+t.provider+' ab '+eu(t.year)+'/Jahr · '+(t.date||tariffs.date)
  if(t.partial)line.textContent+=' · nur eine Schlüsselvariante geprüft'
 }else if(t?.range)line.textContent='CHECK24 je nach Fahrzeugschlüssel · '+t.range.map(y=>eu(y/12)).join(' bis ')+' monatlich'
 else line.textContent='Versicherung offen · keine Summe berechnet'
 if(x.match?.key){
  const a=add(card,'a','Schlüsselvorschlag '+x.match.key+' · '+x.match.model+' ↗')
  a.href=x.match.source;a.target='_blank';a.rel='noopener noreferrer'
 }
 const det=add(card,'details','');add(det,'summary','CHECK24 abgleichen')
 const form=add(det,'form','');form.className='grid'
 const field=(title,value,type='text')=>{
  const label=add(form,'label',title),el=add(label,'input','')
  el.type=type;el.value=value||'';el.required=true;return el
 }
 const code=field('HSN/TSN',quotes[x.url]?.key||x.match?.key?.split(', ')[0]||x.hsnTsn)
 code.pattern='[0-9]{4}/[a-zA-Z0-9]{3}'
 const provider=field('Versicherer',quotes[x.url]?.provider)
 const year=field('Jahresbeitrag €',quotes[x.url]?.year,'number');year.min='0.01';year.step='0.01'
 const profile=field('Profil / Tarif',quotes[x.url]?.profile||'')
 const save=add(form,'button','Lokal speichern')
 const info=add(det,'small','Schlüssel, Fahrzeug, Profil und jährliche Zahlung prüfen. Ein eigener Eintrag gilt nur für dieses Inserat.')
 if(quotes[x.url])add(det,'small',quotes[x.url].key+' · '+quotes[x.url].profile)
 form.onsubmit=e=>{
  e.preventDefault()
  quotes[x.url]={year:Number(year.value),key:code.value.toUpperCase(),provider:provider.value,profile:profile.value,date:new Date().toLocaleDateString('de-DE')}
  localStorage.setItem('kfz:quotes',JSON.stringify(quotes));render()
 }
 if(quotes[x.url])add(det,'button','Eigenen Eintrag entfernen').onclick=()=>{delete quotes[x.url];localStorage.setItem('kfz:quotes',JSON.stringify(quotes));render()}
 if(typeof window.checkTariff==='function'){
  const actions=add(det,'div','');actions.className='row'
  for(const [label,action] of [['1 · Schlüssel eintragen','fill'],['2 · Jahrespreise auslesen','read']]){
   const btn=add(actions,'button',label)
   btn.onclick=async()=>{
    if(!code.reportValidity())return
    btn.disabled=true;info.textContent='CHECK24 wird geprüft …'
    try{
     const result=await window.checkTariff(action,code.value.toUpperCase())
     info.textContent=result.message
     for(const offer of result.offers||[]){
      const select=add(info,'button',offer.label+' · '+eu(offer.year))
      select.onclick=()=>{year.value=offer.year;provider.focus()}
     }
    }catch{info.textContent='CHECK24-Fenster und Anmeldung prüfen.'}
    finally{btn.disabled=false}
   }
  }
 }else{
  const a=add(det,'a','CHECK24 öffnen ↗');a.href='https://www.check24.de/kfz-versicherung/';a.target='_blank';a.rel='noopener noreferrer'
 }
}
