import {normalizeDigits,convertLand} from './recipes';
export type CalculatorKind='land'|'gst'|'emi';
/** GST result = total inclusive of tax, given pre-tax principal. EMI uses annual % and term in months. */
export function calculate(tool:CalculatorKind,amount:number|string,rate:number|string,months:number|string=0):number{
 const a=Number(normalizeDigits(String(amount))),b=Number(normalizeDigits(String(rate))),c=Number(normalizeDigits(String(months)));
 if(![a,b,c].every(Number.isFinite)||a<0||b<0||c<0||a>1e10||b>1e7||c>1200)throw Error('invalidInput');
 if(tool==='land'){if(!b)throw Error('invalidInput');return convertLand(a,'bigha','m2',b,1);}
 if(tool==='gst'){if(b>100)throw Error('invalidInput');return a*(1+b/100);}
 if(tool==='emi'){if(!c||!Number.isInteger(c)||b>100)throw Error('invalidInput');const r=b/1200;return r===0?a/c:a*r/(1-Math.pow(1+r,-c));}
 throw Error('invalidInput');
}
export function age(date:string,now=new Date()):number{
 const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(normalizeDigits(date));if(!m)throw Error('invalidInput');const y=+m[1],mo=+m[2],d=+m[3];const birth=new Date(y,mo-1,d);
 if(y<1900||birth.getFullYear()!==y||birth.getMonth()!==mo-1||birth.getDate()!==d||birth>now)throw Error('invalidInput');
 return now.getFullYear()-y-(now.getMonth()<mo-1||(now.getMonth()===mo-1&&now.getDate()<d)?1:0);
}
