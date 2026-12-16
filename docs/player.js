'use strict';
const $=id=>document.getElementById(id);
const model='0x3165ad535cfde975687fcb1999a7b6f8e9b1c6d0';
const rpc=['https://ethereum-rpc.publicnode.com','https://eth.drpc.org','https://rpc.mevblocker.io'];
const cuts=[
 ['Calculator Blues','#ff6844','#ffcb63',102,45],
 ['Dinner with Friends','#a6ca66','#ffcf81',88,41],
 ['I Do Reflection','#b49bee','#f7a58d',112,43],
 ['Paper Roast','#68c9ce','#f7d676',96,38]
];
const rate=24000,tau=2*Math.PI;
let index=0,record,claims,answer,steps,pcm,context,source,started,offset=0,version=0,spin=0;
const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const seedOf=c=>(8453000000000000n+BigInt(record.chain)*1000000n+BigInt(c[1])).toString();
const word=n=>BigInt(n).toString(16).padStart(64,'0');
const dataFor=(text,seed)=>'0xdc39e370'+word(64)+word(seed)+word(text.length)+Array.from(new TextEncoder().encode(text),n=>n.toString(16).padStart(2,'0')).join('').padEnd(64,'0');
function unpack(hex,prompt,seed){
 if(!/^0x[0-9a-f]{384,4096}$/i.test(hex))throw Error();
 const val=k=>BigInt('0x'+hex.slice(2+2*k,66+2*k));
 function field(k){
  const pos=32+Number(val(k)),len=Number(val(pos));
  if(!Number.isInteger(len)||len>512||len<1||2+2*(pos+32+len)>hex.length)throw Error();
  return new TextDecoder().decode(Uint8Array.from({length:len},(_,i)=>parseInt(hex.slice(66+2*(pos+i),68+2*(pos+i)),16)));
 }
 if(val(0)!==32n||val(96)!==BigInt(seed)||field(32)!==prompt)throw Error();
 return field(64);
}
async function replay(prompt,seed){
 for(const host of rpc){
  try{
   const call=async(method,params)=>{
    const res=await fetch(host,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(6000),credentials:'omit'});
    if(!res.ok)throw Error();
    return (await res.json()).result;
   };
   if(BigInt(await call('eth_chainId',[]))!==1n)continue;
   const hex=await call('eth_call',[{to:model,data:dataFor(prompt,seed),gas:'0x1000000'},'latest']);
   return {reply:unpack(hex,prompt,seed),host:new URL(host).hostname};
  }catch{}
 }
 throw Error('No response');
}
// One bar per claim. Rotate the first claim to change both the arrangement and the model seed.
function compose(){
 const [, , ,tempo,root]=cuts[index],unit=Math.round(rate*30/tempo),scale=[0,3,5,7,10,12,15,17,19,22];
 const length=unit*8*claims.length;
 const l=new Float32Array(length),r=new Float32Array(length);
 const hz=n=>440*2**((n-69)/12);
 let random=Number(BigInt(seedOf(claims[0]))%2147483647n);
 const noise=()=>((random=(Math.imul(random,1664525)+1013904223)>>>0)/2147483648)-1;
 function hit(start,seconds,pan,fn){
  const count=Math.floor(seconds*rate);
  for(let n=0;n<count;n++){
   const k=(start+n)%length, v=fn(n/rate)*Math.min(1,(count-n)/120,n/35);
   l[k]+=v*(1-pan); r[k]+=v*(1+pan);
  }
 }
 steps=[];
 let cursor=0;
 claims.forEach((claim,bar)=>{
  const id=claim[1],bass=root-12+[0,5,7,3][id%4];
  for(let s=0;s<8;s++){
   const k=(8*bar+s)*unit+(s%2?Math.floor(unit*.07):0);
   const ch=answer[cursor++%answer.length],tone=(ch.charCodeAt(0)+id)%scale.length;
   const rest=ch===' ',long=/[.?!]/.test(ch);
   steps.push(rest?0:1+tone);
   if(!rest){
    const freq=hz(root+12+scale[tone]),pan=.35*Math.sin(s+bar),life=long?1.5:.68;
    hit(k,life,pan,t=>.122*Math.exp(-t*5/life)*(Math.sin(tau*freq*t+.65*Math.sin(2*tau*freq*t)*Math.exp(-t*13))+.15*Math.sin(tau*freq*3*t)));
    hit(k+Math.round(unit*1.5),.55,-pan,t=>.032*Math.exp(-t*8)*Math.sin(tau*freq*t));
   }
   if(s===0||s===4||s===3+(id%3)){
    const f=hz(bass+(s===4?12:0));
    hit(k,.55,0,t=>.215*Math.exp(-6*t)*(Math.sin(tau*f*t)+.21*Math.sin(tau*2*f*t)));
   }
   if(s===0||s===4||s===7&&id%2)hit(k,.27,0,t=>.38*Math.exp(-14*t)*Math.sin(tau*(49*t+2.3*(1-Math.exp(-45*t)))));
   if(s===2||s===6)hit(k,.19,-.1,t=>.115*(noise()+.4*Math.sin(tau*178*t))*Math.exp(-22*t));
   if(s%2||(id>>s)&1){
    let prev=0;
    hit(k,.09,.22,t=>{const x=noise(),v=x-prev;prev=x;return .044*v*Math.exp(-56*t)});
   }
  }
 });
 pcm=[l,r];for(const c of pcm)for(let k=0;k<length;k++)c[k]=Math.tanh(c[k]*1.3)*.95;
}
function wav(){
 const size=pcm[0].length*4,buf=new ArrayBuffer(44+size),v=new DataView(buf);
 const u16=(i,n)=>v.setUint16(i,n,true),u32=(i,n)=>v.setUint32(i,n,true);
 const str=(i,s)=>[...s].forEach((a,j)=>v.setUint8(i+j,a.charCodeAt(0)));
 str(0,'RIFF');u32(4,size+36);str(8,'WAVEfmt ');u32(16,16);u16(20,1);u16(22,2);
 u32(24,rate);u32(28,rate*4);u16(32,4);u16(34,16);str(36,'data');u32(40,size);
 for(let i=0;i<pcm[0].length;i++)for(let c=0;c<2;c++)v.setInt16(44+4*i+2*c,Math.round(pcm[c][i]*32767),true);
 return new Blob([buf],{type:'audio/wav'});
}
const lengthSec=()=>pcm[0].length/rate;
const position=()=>source?(context.currentTime-started+offset)%lengthSec():offset;
function stop(){
 if(source){offset=position();source.stop();source.disconnect();source=null}
 cancelAnimationFrame(spin);document.body.classList.remove('playing');
 $('play').textContent='▶';$('play').setAttribute('aria-label','Play loop');
}
function start(){
 if(source)return;
 context??=new AudioContext();context.resume();
 const b=context.createBuffer(2,pcm[0].length,rate);
 pcm.forEach((x,i)=>b.copyToChannel(x,i));
 source=context.createBufferSource();source.buffer=b;source.loop=true;source.connect(context.destination);
 started=context.currentTime;source.start(0,offset);
 document.body.classList.add('playing');$('play').textContent='Ⅱ';$('play').setAttribute('aria-label','Pause loop');draw();
}
function jump(t){
 const resume=!!source;stop();offset=t%lengthSec();if(resume)start();else draw();
}
let lastBar=-1;
function draw(){
 const t=position(),ratio=t/lengthSec(),b=Math.floor(ratio*claims.length);
 $('time').textContent=clock(t)+' / '+clock(lengthSec());
 $('seek').value=Math.floor(1000*ratio);
 if(b!==lastBar){
  lastBar=b;
  Array.from($('pattern').children).forEach((node,i)=>node.classList.toggle('on',i===b));
  $('bar').textContent='Claim #'+claims[b][0];
 }
 if(source)spin=requestAnimationFrame(draw);
}
function art(){
 const parts=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" aria-hidden="true">'];
 for(let i=0;i<32;i++){
  const h=steps[i%steps.length];
  parts.push('<rect x="95" y="'+(5+h*4)+'" width="10" height="'+(80-h*4)+'" rx="5" transform="rotate('+i*11.25+' 100 100)" fill="'+(i%4?'#191a19':'var(--c)')+'"/>');
 }
 $('art').innerHTML=parts.join('')+'</svg>';
}
function render(){
 compose();art();lastBar=-1;offset=0;
 $('quote').textContent='“'+answer+'”';
 $('pattern').replaceChildren();
 claims.forEach((claim,i)=>{
  const button=document.createElement('button'),notes=document.createElement('span');
  for(const n of steps.slice(8*i,8*i+8)){
   const line=document.createElement('b');line.style.height=(n?10+n*4:2)+'px';notes.append(line);
  }
  button.append(notes,String(claim[0]));button.setAttribute('aria-label','Cue claim '+claim[0]);
  button.onclick=()=>jump((i+.001)*lengthSec()/claims.length);
  $('pattern').append(button);
 });
 const seed=seedOf(claims[0]);
 $('proof').textContent=['Base bounty '+record.id+' / contract ID '+record.chain,'Source https://indexer.poidh.xyz/api/v1/bounties/8453/'+record.id,'Claim IDs on Base '+claims.map(x=>x[1]).join(', '),'Ethereum mainnet '+model,'Seed '+seed,'Prompt '+record.prompt,'Reply '+answer,'eth_call data '+dataFor(record.prompt,seed)].join('\n');
 try{history.replaceState(null,'','#'+record.id+'-'+claims[0][0])}catch{} draw();
}
function load(i){
 const resume=!!source;stop();version++;index=(i+tracks.length)%tracks.length;
 record=tracks[index];claims=record.claims.slice();answer=record.reply;
 const [name,c,d,tempo]=cuts[index];
 document.documentElement.style.setProperty('--c',c);document.documentElement.style.setProperty('--d',d);
 $('name').textContent=name;$('heard').textContent=record.prompt;
 $('origin').textContent='poidh #'+record.id+' ↗';$('origin').href='https://poidh.xyz/base/bounty/'+record.id;
 $('bar').href=$('origin').href;$('origin').title=record.title;$('count').textContent='Record 0'+(index+1)+' / 04';
 $('side').textContent='PF 0'+(index+1);$('rpm').textContent='33⅓ RPM';
 $('bpm').textContent=tempo+' BPM';
 $('seed').replaceChildren(...claims.map((x,j)=>new Option('#'+x[0],j)));
 $('verify').disabled=false;$('seed').disabled=false;
 $('status').textContent='Saved from Ethereum • Select another claim for a live remix.';
 Array.from($('crate').children).forEach((el,j)=>el.setAttribute('aria-pressed',j===index));
 render();if(resume)start();
}
async function live(i){
 const rev=++version,original=claims[0],selected=record.claims[i],seed=seedOf(selected);
 $('status').textContent='Reading ChatEVM on Ethereum mainnet…';
 $('seed').disabled=$('verify').disabled=true;
 try{
  const result=await replay(record.prompt,seed);
  if(version!==rev)return;
  if((selected===original&&answer!==result.reply)||(i===0&&record.reply!==result.reply))throw Error('Mismatch');
  if(original!==selected){
   const resume=!!source;stop();answer=result.reply;claims=record.claims.slice(i).concat(record.claims.slice(0,i));render();
   if(resume)start();
  }
  $('status').textContent=(original===selected?'Live replay matched':'New melody')+' • '+result.host+' • Seed '+seed;
 }catch(e){
  if(version!==rev)return;
  $('seed').value=record.claims.indexOf(original);
  $('status').textContent=(e.message==='Mismatch'?'Reply differs.':'RPC unavailable.')+' Kept the previous record. Try replay again later.';
 }finally{if(version===rev)$('seed').disabled=$('verify').disabled=false}
}
$('verify').onclick=()=>live(+$('seed').value);
$('seed').onchange=() =>live(+$('seed').value);
$('play').onclick=()=>source?stop():start();
$('seek').oninput=e=>jump(+e.target.value/1000*lengthSec());
$('next').onclick=()=>load(index+1);$('prev').onclick=()=>load(index-1);
$('save').onclick=()=>{
 const link=document.createElement('a');link.href=URL.createObjectURL(wav());
 link.download='proof-fm-'+record.id+'-'+claims[0][0]+'.wav';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
};
$('share').onclick=async()=>{
 try{await navigator.clipboard.writeText(location.href);$('share').textContent='Copied!';setTimeout(()=>$('share').textContent='Copy link',1800)}
 catch{window.prompt('Copy this link',location.href)}
};

for(const [i,t] of tracks.entries()){
 const btn=document.createElement('button'),tag=document.createElement('small');
 tag.textContent='0'+(i+1)+' / #'+t.id;btn.append(tag,cuts[i][0]);btn.title=t.title;btn.onclick=()=>load(i);$('crate').append(btn);
}
const [id,first]=location.hash.slice(1).split('-').map(Number);
load(Math.max(0,tracks.findIndex(t=>t.id===id)));
const choice=claims.findIndex(c=>c[0]===first);
if(choice>0){$('seed').value=choice;live(choice)}

