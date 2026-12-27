const fs=require('fs'),path=require('path');
function read(name){return JSON.parse(fs.readFileSync(path.join(__dirname,name+'.json'))).samples}
const source=read('strike'),clap=read('catch');
function scaled(i,key,k){
  const col=j=>k===undefined?source[j][key]:source[j][key][k],base=col(0);
  return (col(i)-base)/(col(source.length-1)-base);
}
const strike=source.map((r,i)=>[scaled(i,'guard',0),scaled(i,'guard',1),scaled(i,'angle'),
  scaled(i,'helmet',0),scaled(i,'helmet',1),scaled(i,'belt',0),scaled(i,'belt',1),scaled(i,'foot')].map(v=>+v.toFixed(6)));
const tracks={strike,catch:clap.map(r=>[r.height,r.closure,r.skew])};
const code='const TRACKS='+JSON.stringify(tracks)+';\n';
fs.writeFileSync(path.join(__dirname,'../src/tracks.js'),code);
const {duel,successEnd}=Function(code+fs.readFileSync(path.join(__dirname,'../src/pose.js'))+'\nreturn {duel,successEnd};')();
const frames=Array.from({length:successEnd+1},(_,i)=>duel((i-102)/60,{breath:i/60+.3,press:-.2}));
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify({fps:60,width:1600,height:900,contactFrame:103,frames},(k,v)=>typeof v==='number'?+v.toFixed(4):v));
for(const f of [0,55,75,89,96,101,102,105]){
  const {a,b,sword}=frames[f];console.log(f,JSON.stringify([a.shoulder,a.near[2],a.head,b.shoulder,b.near[2],sword.tip,sword.contact],(k,v)=>typeof v==='number'?Math.round(v):v));
}
