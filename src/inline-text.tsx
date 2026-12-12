import {Code,Formula,StudyCopy} from './rich';

function tableCells(line:string){
 const row=line.trim();
 if(!row.startsWith('|')||!row.endsWith('|'))return [];
 return row.slice(1,-1).split(/(?<!\\)\|/).map(cell=>cell.trim().replaceAll('\\|','|'));
}

function SourceTable({header,rows}:{header:string[];rows:string[][]}){
 return <div className="mastery-table source-table"><table><thead><tr>
  {header.map((cell,i)=><th scope="col" key={i}><StudyCopy value={cell}/></th>)}
 </tr></thead><tbody>{rows.map((row,i)=><tr key={i}>
  {row.map((cell,j)=><td key={j}><StudyCopy value={cell}/></td>)}
 </tr>)}</tbody></table></div>;
}

function asciiTable(text:string){
 const border=/^\s*\+(?:[-=]{3,}\+){2,}\s*$/;
 const lines=text.trim().split('\n');
 if(!border.test(lines[0])||!border.test(lines.at(-1)??''))return;
 const groups:string[][]=[];
 let current:string[]|undefined;
 for(const line of lines.slice(1)){
  if(border.test(line)){if(current)groups.push(current);current=undefined;continue;}
  const cells=tableCells(line);
  if(cells.length<2||current&&cells.length!==current.length)return;
  current=current?current.map((cell,i)=>[cell,cells[i]].filter(Boolean).join('\n')):cells;
 }
 const [header,...rows]=groups;
 if(rows.length&&rows.every(row=>row.length===header.length))return {header,rows};
}

function SourceProse({text}:{text:string}){
 const lines=text.split('\n');
 const blocks=[];
 let prose:string[]=[];
 function flush(){
  if(prose.some(line=>line.trim()))blocks.push(<div className="inline-prose" key={blocks.length}><StudyCopy value={prose.join('\n')}/></div>);
  prose=[];
 }
 for(let i=0;i<lines.length;i++){
  const header=tableCells(lines[i]);
  const divider=tableCells(lines[i+1]??'');
  if(header.length<2||divider.length!==header.length||!divider.every(cell=>/^:?-{3,}:?$/.test(cell))){
   prose.push(lines[i]);
   continue;
  }
  flush();
  const rows:string[][]=[];
  i++;
  while(i+1<lines.length){
   const row=tableCells(lines[i+1]);
   if(row.length!==header.length)break;
   rows.push(row);
   i++;
  }
  blocks.push(<SourceTable header={header} rows={rows} key={blocks.length}/>);
 }
 flush();
 return <>{blocks}</>;
}

export function InlineText({text}:{text:string}){
 return <div className="inline-text">{text.split(/(\x60{3}[^\n]*\n[\s\S]*?\x60{3}|\$\$[\s\S]+?\$\$)/g).filter(Boolean).map((part,i)=>{
  const code=part.match(/^\x60{3}([^\n]*)\n([\s\S]*?)\x60{3}$/);
  if(code){
   const table=!code[1].trim()&&asciiTable(code[2]);
   return table?<SourceTable {...table} key={i}/>:<Code value={code[2].trimEnd()} language={code[1].trim()||undefined} key={i}/>;
  }
  if(part.startsWith('$$')&&part.endsWith('$$'))return <Formula value={part.slice(2,-2)} key={i}/>;
  const readable=part.replace(/!\[([^\]]*)\]\([^)]+\)/g,'$1').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/https?:\/\/[^\s)<>]+/g,'');
  return <SourceProse text={readable} key={i}/>;
 })}</div>;
}
