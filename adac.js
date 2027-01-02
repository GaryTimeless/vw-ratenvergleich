// Vergleichsannahmen aus dem ADAC-Rechner, 30.12.2026.
// Schlussrate in % des Nettodarlehens, letzter Monat statt regulärer Rate.
const balloons={25:65,37:60,49:50,60:40,61:40,73:40}
function adac(price,months=60,down=0,green=true){
 const credit=price-down
 const final=Math.round(credit*balloons[months])/100
 if(!(credit>=2500&&credit<=50000&&final>0&&final<credit))return null
 const interest=green?5.99:6.49
 const i=Math.expm1(Math.log1p(interest/100)/12)
 const payment=(credit-final/(1+i)**months)*i/(1-(1+i)**(1-months))
 return {rate:Math.round(payment*100)/100,down,months,interest,final,total:payment*(months-1)+final+down}
}
