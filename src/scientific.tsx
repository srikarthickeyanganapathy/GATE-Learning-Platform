import {useState} from 'react';
import {X,Calculator} from 'lucide-react';
import {
 addDependencies, combinationsDependencies, cosDependencies, create, divideDependencies,
 evaluateDependencies, log10Dependencies, logDependencies, multiplyDependencies, permutationsDependencies,
 piDependencies, powDependencies, sinDependencies, sqrtDependencies, subtractDependencies, tanDependencies,
 unaryMinusDependencies, unaryPlusDependencies
} from 'mathjs/number';
const math=create({
 addDependencies, combinationsDependencies, cosDependencies, divideDependencies, evaluateDependencies,
 log10Dependencies, logDependencies, multiplyDependencies, permutationsDependencies, piDependencies,
 powDependencies, sinDependencies, sqrtDependencies, subtractDependencies, tanDependencies,
 unaryMinusDependencies, unaryPlusDependencies
});
const keys=['sin(','cos(','tan(','log10(','log(','2^','sqrt(','pi','^','(',')','/','7','8','9','*','4','5','6','-','1','2','3','+','0','.','combinations(','permutations(', ',', 'Clear','⌫','='];
export default function Scientific({close}:{close:()=>void}){
 const [expression,set]=useState(''),[result,setResult]=useState(''),[degrees,setDegrees]=useState(false);
 function solve(){
  try{
   if(!/^[0-9.\s+*/^(),A-Za-z-]{1,200}$/.test(expression))throw new Error();
   const transformed=degrees?expression.replace(/\b(sin|cos|tan)\(/g,(_,n)=>n+'d('):expression;
   const x=math.evaluate(transformed,{sind:(n:number)=>Math.sin(n*Math.PI/180),cosd:(n:number)=>Math.cos(n*Math.PI/180),tand:(n:number)=>Math.tan(n*Math.PI/180)});
   if(typeof x!=='number'||!Number.isFinite(x))throw new Error();
   setResult(String(Number(x.toPrecision(12))));
  }catch{setResult('Invalid expression');}
 }
 return <div className="panel calculator" role="dialog" aria-label="Scientific calculator"><div className="row-between"><h3><Calculator size={18}/> Scientific calculator</h3><button className="icon-btn" onClick={close} aria-label="Close calculator"><X size={19}/></button></div><input aria-label="Calculator expression" value={expression} onChange={e=>set(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')solve();}}/><output aria-live="polite">{result||'0'}</output><button className="btn outline small" onClick={()=>setDegrees(!degrees)}>{degrees?'DEG':'RAD'}</button><div className="calc-grid">{keys.map(k=><button key={k} className={'btn '+(k==='='?'primary':'outline')} onClick={()=>k==='='?solve():k==='Clear'?(set(''),setResult('')):k==='⌫'?set(expression.slice(0,-1)):set(expression+k)}>{({'combinations(':'nCr','permutations(':'nPr','log10(':'log','log(':'ln','2^':'2ˣ','sqrt(':'√'} as Record<string,string>)[k]??k.replace('(','').replace(/^$/,'(')}</button>)}</div></div>;
}
