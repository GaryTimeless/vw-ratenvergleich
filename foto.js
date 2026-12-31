function lack(url){
 try{
  const u=new URL(url)
  const id=u.hostname.endsWith('.mobile.de')?u.searchParams.get('id'):decodeURIComponent(u.pathname.split('/').pop()).replace(/\.app$/,'')
  return bilddaten[id]||{}
 }catch{return {}}
}
function fahrzeugFoto(parent,url,compact=false){
 const {farbe,bild,art}=lack(url)
 if(!farbe&&!bild)return
 const box=document.createElement('div')
 box.className='lackfoto'
 if(bild&&bild.startsWith('https://')){
  const img=document.createElement('img')
  img.alt=(art==='render'?'Konfiguratorbild':'Inseratsfoto')+(farbe?' · '+farbe:'')
  img.referrerPolicy='no-referrer'
  img.loading='lazy'
  img.style.cssText='display:block;width:100%;max-width:'+(compact?160:300)+'px;aspect-ratio:4/3;object-fit:contain;background:#f5f7fa;border-radius:10px;margin:6px 0'
  img.onerror=()=>{img.remove();if(box.lastChild)box.lastChild.textContent=farbe||''}
  img.src=bild
  box.append(img)
 }
 const text=document.createElement('small')
 text.textContent=[farbe,art==='render'?'Konfiguratorbild':''].filter(Boolean).join(' · ')
 box.append(text)
 parent.append(box)
}
function modellFoto(parent,key){
 const credit=bildquellen[key]
 if(!credit)return
 const img=document.createElement('img')
 img.src='https://garytimeless.github.io/elektroauto-website/assets/'+encodeURIComponent(key)+'.webp'
 img.loading='lazy'
 img.alt='Modellabbildung'
 img.style.cssText='max-width:100%;width:300px;border-radius:10px;display:block'
 const source=document.createElement('small')
 source.textContent='Modellabbildung · '
 for(const [text,href] of [[credit.photoCredit||'Bildquelle',credit.photoOrigin],[credit.licenseName,credit.licenseUrl]]){
  if(!text||!href)continue
  const link=document.createElement('a')
  link.textContent=text+' '
  link.href=href
  link.target='_blank';link.rel='noopener noreferrer'
  source.append(link)
 }
 img.onerror=()=>{img.remove();source.remove()}
 parent.append(img,source)
}
