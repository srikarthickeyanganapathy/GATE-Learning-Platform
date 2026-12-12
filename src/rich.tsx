import katex from 'katex';
import hljs from 'highlight.js/lib/core';
import c from 'highlight.js/lib/languages/c';
import sql from 'highlight.js/lib/languages/sql';
import x86asm from 'highlight.js/lib/languages/x86asm';
import 'katex/dist/katex.min.css';
hljs.registerLanguage('c',c);
hljs.registerLanguage('sql',sql);
hljs.registerLanguage('x86asm',x86asm);
export function Code({value,language='plaintext'}:{value:string;language?:string}){
 return <pre className="code"><code>{hljs.getLanguage(language)?<span dangerouslySetInnerHTML={{__html:hljs.highlight(value,{language}).value}}/>:value}</code></pre>;
}
export function Formula({value}:{value:string}){
 return <div className="formula" dangerouslySetInnerHTML={{__html:katex.renderToString(value,{throwOnError:false,trust:false,displayMode:true})}}/>;
}
export function StudyCopy({value}:{value:string}){
 return <span className="study-copy">{value.split(/(\$\$[\s\S]+?\$\$|\$[^\r\n$]+?\$|`[^`\r\n]+`|\*\*[^*\r\n]+\*\*)/g).map((part,i)=>{
  if(part.startsWith('$$')&&part.endsWith('$$'))return <span className="study-math" key={i} dangerouslySetInnerHTML={{__html:katex.renderToString(part.slice(2,-2),{throwOnError:false,trust:false,displayMode:true})}}/>;
  if(part.startsWith('$')&&part.endsWith('$')&&part.length>2)return <span key={i} dangerouslySetInnerHTML={{__html:katex.renderToString(part.slice(1,-1),{throwOnError:false,trust:false})}}/>;
  if(part.startsWith('`')&&part.endsWith('`')&&part.length>2)return <code key={i}>{part.slice(1,-1)}</code>;
  if(part.startsWith('**')&&part.endsWith('**')&&part.length>4)return <strong key={i}>{part.slice(2,-2)}</strong>;
  return part;
 })}</span>;
}
