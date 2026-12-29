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
function card(x){
 const credit=x.Art==='Credit'
 const label=credit?'Finanzierung':x.Art==='Lease'?'Leasing':'Rate fehlt'
 const item=(k,v)=>'<div><small>'+k+'</small>'+v+'</div>'
 return `<article><button type="button" class="heart" data-id="${carId(x)}" aria-label="Favorit für ${esc(x.Modell)} in ${esc(x.Ort)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3 12C-2 5 7-1 12 6 17-1 26 5 21 12Z"/></svg></button><details><summary>
 <div><b>${esc(x.Modell)}</b><small>${esc(x.Ort)}</small></div>
 <div><small>${label} / Monat</small><strong class="rate">${eur(x.Rate)}</strong></div>
 ${item(credit?'Anzahlung':'Sonderzahlung',eur(x.Anzahlung))}
 ${credit?item('Schlussrate',eur(x.Schlussrate)):item('Gesamt',eur(x.Gesamt))}
 <div class="term"><small>${x.Monate?x.Monate+' Monate':'Laufzeit offen'}</small>${num(x.kmJahr)} km/Jahr</div></summary>
 <section class="more">${item('Händler',esc(x.Händler))}${item('Erstzulassung',x.EZ.split('-').reverse().join('/'))}${item('Kilometerstand',num(x.km)+' km')}${item('Akku',num(x.kWh)+' kWh')}
 ${item('Kaufpreis',eur(x.Kaufpreis))}${item('Anzahl der Raten',num(x.Ratenzahl))}${credit?item('Effektiver Jahreszins',num(x.Effektivzins)+' %')+item('Gesamt inkl. Anzahlung',eur(x.Gesamt)):''}
 <a href="${x.URL}" target="_blank" rel="noopener noreferrer">VW-Inserat öffnen ↗</a></section></details></article>`
}
let rows=[],shown=0
function more(){
 $('results').insertAdjacentHTML('beforeend',rows.slice(shown,shown+40).map(card).join(''))
 syncHearts()
 shown+=40
 $('next').hidden=shown>=rows.length
}
function render(){
 const m=$('model').value,t=$('type').value,s=$('sort').value,k=s.replace('-',''),q=$('city').value.trim().toLowerCase()
 const ok=(id,v)=>$(id).value===''||(v!=null&&+v<=+$(id).value)
 rows=angebote.filter(x=>(!$('saved').checked||favorites.has(carId(x)))&&(!$('region').checked||x.regional)&&(!m||(['4','7','T'].includes(m)?x.Modell.startsWith(m==='T'?'ID.7 Tourer':'ID.'+m):x.Modell===m))&&(!t||t===x.Art)&&ok('down',x.Anzahlung)&&ok('rate',x.Rate)&&(x.Ort+' '+x.Händler).toLowerCase().includes(q))
 rows.sort((a,b)=>a[k]==null||b[k]==null?Number(a[k]==null)-Number(b[k]==null):(a[k]-b[k])*(s.startsWith('-')?-1:1))
 $('count').textContent=rows.length+(rows.length===1?' Angebot':' Angebote')
 $('results').textContent=rows.length?'':$('saved').checked&&$('total').textContent==='(0)'?'Noch keine Favoriten. Deaktiviere „Nur Favoriten“ und tippe bei einem Fahrzeug auf das Herz.':'Keine passenden Angebote. Erhöhe die Preisgrenze oder setze die Filter zurück.'
 shown=0
 more()
}
$('filters').onsubmit=e=>e.preventDefault()
document.addEventListener('input',render)
$('filters').onreset=()=>setTimeout(render,0)
$('next').onclick=more
render()
