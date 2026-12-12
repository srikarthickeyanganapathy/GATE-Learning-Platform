import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
import {readFile,appendFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {createCanvas} from '@napi-rs/canvas';
import {getDocument} from 'pdfjs-dist/legacy/build/pdf.mjs';

const project=fileURLToPath(new URL('../',import.meta.url));
const output=resolve(project,'.workspace-index','ocr-pages.jsonl');
const index=JSON.parse(await readFile(resolve(project,'.workspace-index','pdf-index.json'),'utf8'));
const saved=new Set((await readFile(output,'utf8').catch(()=> '')).split('\n').filter(Boolean).map(row=>{
 const {path,page}=JSON.parse(row);return path+':'+page;
}));
const bridge=String.raw`
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null=[Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime]
$null=[Windows.Graphics.Imaging.SoftwareBitmap,Windows.Graphics.Imaging,ContentType=WindowsRuntime]
$null=[Windows.Media.Ocr.OcrEngine,Windows.Media.Ocr,ContentType=WindowsRuntime]
$null=[Windows.Media.Ocr.OcrResult,Windows.Media.Ocr,ContentType=WindowsRuntime]
$null=[Windows.Globalization.Language,Windows.Globalization,ContentType=WindowsRuntime]
$asTask=[System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {$_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Length -eq 1 -and $_.GetParameters()[0].ParameterType.Name -like 'IAsyncOperation*'} | Select-Object -First 1
function Await-Value($operation,[type]$resultType) {
 $job=$asTask.MakeGenericMethod($resultType).Invoke($null,@($operation))
 $job.GetAwaiter().GetResult()
}
$engine=[Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language]::new('en-US'))
if($null -eq $engine){throw 'English Windows OCR is unavailable.'}
while($line=[Console]::ReadLine()){
 $image=$null
 $stream=$null
 try{
  $memory=[System.IO.MemoryStream]::new([Convert]::FromBase64String($line))
  $stream=[System.IO.WindowsRuntimeStreamExtensions]::AsRandomAccessStream($memory)
  $decoder=Await-Value ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
  $image=Await-Value ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
  $result=Await-Value ($engine.RecognizeAsync($image)) ([Windows.Media.Ocr.OcrResult])
  [Console]::WriteLine((@{text=$result.Text} | ConvertTo-Json -Compress))
 }catch{[Console]::WriteLine((@{error=$_.Exception.Message} | ConvertTo-Json -Compress))}
 finally{if($image){$image.Dispose()}; if($stream){$stream.Dispose()}}
}
`;
if(process.platform!=='win32')throw new Error('This script uses the locally installed Windows OCR engine.');
const engine=spawn('powershell.exe',['-NoProfile','-EncodedCommand',Buffer.from(bridge,'utf16le').toString('base64')],{windowsHide:true,stdio:['pipe','pipe','inherit']});
const replies=createInterface({input:engine.stdout})[Symbol.asyncIterator]();
let done=0,failures=0;
try{
 for(const doc of index.documents){
  const missing=doc.pages.flatMap((body,i)=>body.replace(/\s/g,'').length<10&&!saved.has(doc.path+':'+(i+1))?[i+1]:[]);
  if(!missing.length)continue;
  const filepath=resolve(project,'../GATE',doc.path);
  const task=getDocument({data:new Uint8Array(await readFile(filepath)),verbosity:0});
  try{
   const pdf=await task.promise;
   for(const pageNumber of missing){
    try{
     const page=await pdf.getPage(pageNumber);
     const unit=page.getViewport({scale:1});
     const viewport=page.getViewport({scale:Math.min(1.8,1800/Math.max(unit.width,unit.height))});
     const canvas=createCanvas(Math.ceil(viewport.width),Math.ceil(viewport.height));
     await page.render({canvas,canvasContext:canvas.getContext('2d'),viewport}).promise;
     const drained=engine.stdin.write(canvas.toBuffer('image/png').toString('base64')+'\n');
     if(!drained)await once(engine.stdin,'drain');
     const result=await replies.next();
     if(result.done)throw new Error('Windows OCR process ended.');
     const {text,error}=JSON.parse(result.value);
     if(error)throw new Error(error);
     await appendFile(output,JSON.stringify({path:doc.path,page:pageNumber,text})+'\n');
     page.cleanup();done++;
     if(done%40===0)console.log('OCR processed '+done+' pages');
    }catch(error){failures++;if(failures<=3)console.warn(doc.path,pageNumber,error.message);}
   }
  }finally{await task.destroy();}
 }
}finally{engine.stdin.end();engine.kill();}
console.log(JSON.stringify({previous:saved.size,processed:done,failures}));

