for(const x of angebote){
 x.Distanz=karlsruheKm[x.Ort.slice(0,5)]
 if(x.Neu||x.Rate!=null)continue
 const loan=adac(x.Kaufpreis,60,Math.max(0,x.Kaufpreis-50000))
 if(loan)Object.assign(x,{Art:'Credit',Beispiel:true,Rate:loan.rate,Anzahlung:loan.down,Schlussrate:loan.final,Monate:loan.months,Ratenzahl:loan.months-1,Effektivzins:loan.interest,Gesamt:loan.total})
}
const $=id=>document.getElementById(id)
const money=new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'})
const eur=v=>v==null?'–':money.format(v)
const esc=v=>String(v??'–').replaceAll('&','&amp;').replaceAll('<','&lt;')
const num=v=>v==null?'–':Number(v).toLocaleString('de-DE')
for(const m of [...new Set(angebote.map(x=>x.Modell))].sort())$('model').add(new Option(m,m))
const storageKey='vw-ratenvergleich:favoriten:v1'
const carId=x=>x.URL.split('/').pop()
function readSaved(){
 try{
  return new Set(JSON.parse(localStorage.getItem(storageKey)||'[]'))
 }catch{
  warnStorage()
  return new Set()
 }
}
function warnStorage(){
 $('notice').textContent='Speichern im Browser nicht möglich. Änderungen gelten nur bis zum Neuladen.'
}
let favorites=readSaved()
function syncHearts(){
 $('total').textContent='('+angebote.filter(x=>favorites.has(carId(x))).length+')'
 for(const button of document.querySelectorAll('.heart')){
  button.setAttribute('aria-pressed',favorites.has(button.dataset.id))
 }
}
function updateSaved(){
 if($('saved').checked)render()
 else syncHearts()
}
window.addEventListener('storage',event=>{
 if(event.key===storageKey||event.key===null){
  favorites=readSaved()
  updateSaved()
 }
})
$('results').addEventListener('click',event=>{
 const button=event.target.closest('.heart')
 if(!button)return
 const id=button.dataset.id
 if(favorites.has(id))favorites.delete(id)
 else favorites.add(id)
 try{
  localStorage.setItem(storageKey,JSON.stringify([...favorites]))
  $('notice').textContent=''
 }catch{warnStorage()}
 updateSaved()
})
const normalize=s=>s.toLowerCase().replace(/anhängerkupplung|anhaengerkupplung/g,'ahk').replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[^a-z0-9]/g,'')
const terms=equipment.labels.map(text=>{
 let value=normalize(text)
 if(/anhaenge(rvorrichtung|vorrichtung|rkupplung|kupplung)/.test(value)&&!/vorbereitung/.test(value))value+=' ahk anhaengerkupplung'
 if(value.includes('headupdisplay'))value+=' hud'
 if(value.includes('areaview'))value+=' 360kamera'
 if(/vordersitze.*beheizbar/.test(value))value+=' sitzheizung'
 return value
})
const index=new Map(angebote.map(x=>[carId(x),Object.values(equipment.vehicles[carId(x)]||{}).flat().map(i=>terms[i]).join('|')]))
const splitFeatures=()=>$('features').value.split(',').map(s=>s.trim()).filter(Boolean)
let active=[]
for(const title of ['Wärmepumpe','AHK','Head-up-Display','Panoramadach','Area View']){
 const btn=document.createElement('button')
 btn.textContent=title
 btn.onclick=()=>{
  const keys=splitFeatures(),pos=keys.findIndex(x=>normalize(x)===normalize(title))
  if(pos<0)keys.push(title)
  else keys.splice(pos,1)
  $('features').value=keys.join(', ')
  render()
 }
 $('quick').append(btn)
}
function featurePanel(id){
 const groups=equipment.vehicles[id]
 if(!groups)return 'Keine Ausstattungsangaben verfügbar.'
 return ['Sonderausstattung','Serienausstattung','Weitere Ausstattung','Ausstattung','Inseratstitel'].filter(k=>groups[k]).map(k=>{
  const items=groups[k],matches=i=>active.some(t=>terms[i].includes(t))
  const open=items.some(matches)
  return `<button aria-expanded="${open}">${k} (${items.length})</button><ul ${open?'':'hidden'}>${items.map(i=>`<li class="${matches(i)?'match':''}">${esc(equipment.labels[i])}</li>`).join('')}</ul>`
 }).join('')
}
$('results').addEventListener('toggle',event=>{
 const d=event.target
 if(!d.open)return
 const panel=d.querySelector('.equip')
 if(panel&&!panel.childElementCount)panel.innerHTML=featurePanel(panel.dataset.id)
},true)
$('results').addEventListener('click',event=>{
 const btn=event.target.closest('.equip button')
 if(!btn)return
 const list=btn.nextElementSibling
 list.hidden=!list.hidden
 btn.setAttribute('aria-expanded',!list.hidden)
})
function card(x){
 const credit=x.Art==='Credit'
 const label=x.Beispiel?'ADAC-Beispiel':credit?'Finanzierung':x.Art==='Lease'?'Leasing':'Rate fehlt'
 const item=(k,v)=>'<div><small>'+k+'</small>'+v+'</div>'
 return `<article><button type="button" class="heart" data-id="${carId(x)}" aria-label="Favorit für ${esc(x.Modell)} in ${esc(x.Ort)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3 12C-2 5 7-1 12 6 17-1 26 5 21 12Z"/></svg></button><details><summary>
 <div><b>${esc(x.Modell)}</b><small>${esc(x.Ort)} · ${x.Distanz==null?'Entfernung offen':'ca. '+Math.round(x.Distanz)+' km ab Karlsruhe'}</small><span class="kind${x.Neu?' new':''}">${x.Neu?'Neuwagen':'Gebraucht · EZ '+x.EZ.split('-').reverse().join('/')}</span></div>
 <div><small>${label} / Monat${credit&&x.Effektivzins!=null?" · "+num(x.Effektivzins)+" % eff.":""}</small><strong class="rate">${eur(x.Rate)}</strong></div>
 ${item(credit?'Anzahlung':'Sonderzahlung',eur(x.Anzahlung))}
 ${credit?item('Schlussrate',eur(x.Schlussrate)):item('Gesamt',x.Art==='Lease'&&Math.abs(+x.Anzahlung+x.Ratenzahl*x.Rate-x.Gesamt)>1?'Bei VW prüfen':eur(x.Gesamt))}
 <div class="term"><small>${x.Monate?x.Monate+' Monate':'Laufzeit offen'}</small>${x.Beispiel?'ohne km-Vorgabe':num(x.kmJahr)+' km/Jahr'}</div></summary>
 <section class="more">${item('Händler',esc(x.Händler))}${item('Erstzulassung',x.Neu?'Neuwagen':x.EZ.split('-').reverse().join('/'))}${item('Kilometerstand',x.km==null?'–':num(x.km)+' km')}${item('Akku',x.kWh==null?'–':num(x.kWh)+' kWh')}
 ${item('Kaufpreis',eur(x.Kaufpreis))}${item('Anzahl der Raten',num(x.Ratenzahl))}${credit?item('Effektiver Jahreszins',num(x.Effektivzins)+' %')+item('Gesamt inkl. Anzahlung',eur(x.Gesamt)):''}
 <a href="${x.URL}" target="_blank" rel="noopener noreferrer">VW-Inserat öffnen ↗</a><div class="equip" data-id="${carId(x)}"></div></section></details></article>`
}
let rows=[],shown=0
function more(){
 $('results').insertAdjacentHTML('beforeend',rows.slice(shown,shown+40).map(card).join(''))
 const added=[...$('results').querySelectorAll('article')].slice(shown)
 added.forEach((a,i)=>fahrzeugFoto(a.querySelector('summary div'),rows[shown+i].URL,true))
 syncHearts()
 shown+=40
 $('next').hidden=shown>=rows.length
}
function render(){
 const m=$('model').value,t=$('type').value,s=$('sort').value,k=s.replace('-',''),q=$('city').value.trim().toLowerCase()
 const radius=Number($('radius').value)
 $('distanceNote').textContent='Luftlinie ab Karlsruhe · '+(radius?'bis '+radius+' km':'alle Entfernungen')
 const ok=(id,v)=>$(id).value===''||(v!=null&&+v<=+$(id).value)
 active=splitFeatures().map(normalize).filter(Boolean)
 for(const btn of $('quick').children)btn.setAttribute('aria-pressed',active.includes(normalize(btn.textContent)))
 const condition=$('filters').elements.condition.value
 rows=angebote.filter(x=>normalize(lack(x.URL).farbe||"").includes(normalize($("paint").value.trim()))&&(!radius||x.Distanz<=radius)&&(condition==='all'||x.Neu===(condition==='new'))&&active.every(t=>index.get(carId(x)).includes(t))&&(!$('saved').checked||favorites.has(carId(x)))&&(!$('region').checked||x.regional)&&(!m||(['3','4','7','T'].includes(m)?x.Modell.startsWith(m==='T'?'ID.7 Tourer':'ID.'+m):x.Modell===m))&&(!t||t===x.Art)&&ok('down',x.Anzahlung)&&ok('rate',x.Rate)&&(x.Ort+' '+x.Händler).toLowerCase().includes(q==='karlsruhe'?'':q))
 rows.sort((a,b)=>a[k]==null||b[k]==null?Number(a[k]==null)-Number(b[k]==null):(a[k]-b[k])*(s.startsWith('-')?-1:1))
 $('count').textContent=rows.length+(rows.length===1?' Angebot':' Angebote')
 $('results').textContent=rows.length?'':$('saved').checked&&$('total').textContent==='(0)'?'Noch keine Favoriten. Deaktiviere „Nur Favoriten“ und tippe bei einem Fahrzeug auf das Herz.':'Keine passenden Angebote. Erhöhe die Preisgrenze oder setze die Filter zurück.'
 shown=0
 more()
}
if(location.hash==='#neo')$('model').value='3'
window.addEventListener('hashchange',()=>{
 $('model').value=location.hash==='#neo'?'3':''
 render()
})
$('model').addEventListener('change',()=>{
 if(location.hash==='#neo'||$('model').value==='3')history.replaceState(null,'',location.pathname+location.search+($('model').value==='3'?'#neo':''))
})
$('filters').onsubmit=e=>e.preventDefault()
$('city').addEventListener('input',()=>{
 if($('city').value.trim().toLowerCase()==='karlsruhe'&&!$('radius').value)$('radius').value='150'
})
const kmParam=new URLSearchParams(location.search).get('km')
if(kmParam)$('radius').value=kmParam
document.addEventListener('input',render)
$('filters').onreset=()=>{
 if(location.hash==='#neo')history.replaceState(null,'',location.pathname+location.search)
 setTimeout(render,0)
}
$('next').onclick=more
render()
