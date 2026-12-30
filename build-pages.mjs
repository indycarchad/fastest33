// Makes a real page for every race, driver, team, family and car number, plus sitemap.xml and robots.txt.
// GitHub runs this after each upload. To run it yourself: node build-pages.mjs   (writes to the _site folder)
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import crypto from 'node:crypto';import{fileURLToPath}from'node:url';
const SITE='https://fastest33.org',here=path.dirname(fileURLToPath(import.meta.url)),out=path.resolve(process.argv[2]||path.join(here,'_site'));
const read=f=>fs.readFileSync(path.join(here,f),'utf8'),shell=read('index.html'),app=read('app.js');
// a stand-in for the browser, just enough to run the site's own code and collect the page it draws
const els=new Map(),mk=()=>{const t={innerHTML:'',textContent:'',value:'',hidden:false,style:{setProperty(){}},dataset:{},children:[],clientWidth:1100,clientHeight:320};
 return new Proxy(t,{get:(o,k)=>k in o?o[k]:k=='getBoundingClientRect'?()=>({left:0,top:0,width:1000,height:300}):k=='closest'||k=='querySelector'?()=>mk():k=='querySelectorAll'?()=>[]:typeof k=='symbol'?undefined:()=>{},set:(o,k,v)=>(o[k]=v,true)})};
const el=s=>{if(!els.has(s))els.set(s,mk());return els.get(s)};
const loc={hash:'#races',pathname:'/',origin:SITE,href:SITE+'/',search:'',replace(){}},doc={querySelector:el,querySelectorAll:()=>[],addEventListener(){},documentElement:{dataset:{}},body:mk(),title:''};
const ctx={document:doc,location:loc,history:{replaceState(){},pushState(){}},localStorage:{getItem:()=>null,setItem(){}},ResizeObserver:class{observe(){}disconnect(){}},MutationObserver:class{observe(){}},scrollTo(){},addEventListener(){},setTimeout,URL,URLSearchParams,console,fetch:async f=>({ok:true,json:async()=>JSON.parse(read(f))})};
ctx.self=ctx.top=ctx.globalThis=ctx;vm.createContext(ctx);vm.runInContext(app,ctx);
for(let i=0;i<200&&!ctx.F33;i++)await new Promise(r=>setTimeout(r,20));
const F=ctx.F33;if(!F)throw new Error('The site code did not start. Check races.json and results.json.');F.full();
const route=h=>{const p=F.PRE.find(p=>h.startsWith(p[0]));return p?(p[2]?`/${p[2]}/${h.slice(p[0].length)}/`:`/${F.PG[p[1]]}/#${h}`):h in F.PG?(F.PG[h]?`/${F.PG[h]}/`:'/'):null};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const links=t=>t.replace(/href="#([^"]+)"/g,(a,h)=>{const r=h=='surprise'?null:route(h.replace(/&#38;|&amp;/g,'&'));return r?`href="${esc(r)}"`:a});
const ver=f=>crypto.createHash('sha1').update(read(f)).digest('hex').slice(0,8);
const [,body]=shell.split('<body>');
const page=(h,file)=>{els.clear();loc.hash='#'+h;const m=F.m;m.innerHTML='';const[k,v]=F.route(h);F.V[k](v);let t=m.innerHTML;
 for(const[s,e]of els)if(s[0]=='#'&&/^#[\w-]+$/.test(s)&&(e.innerHTML||e.textContent))t=t.replace(new RegExp(`(<(\\w+)[^>]*\\bid="${s.slice(1)}"[^>]*>)(</\\2>)`),(a,b,c,d)=>b+(e.innerHTML||esc(e.textContent))+d);
 if(/undefined|NaN/.test(t.replace(/<[^>]+>/g,' ')))throw new Error('Bad text on '+h);
 const[title,desc]=F.meta(k,v),url=SITE+(k=='missing'?'/':route(h)),full=title+(h=='races'?'':' | Fastest 33'),ld=[];
 if(h=='races')ld.push({'@type':'WebSite',name:'Fastest 33',url:SITE+'/',description:desc});
 if(k=='race'){const r=F.races.find(r=>r.year==v),d=new Date(`${r.date.replace(/^(\w+ \d+).*/,'$1')} ${r.year} UTC`);ld.push({'@type':'SportsEvent',name:`${r.year} Indianapolis 500`,sport:'Auto racing',startDate:isNaN(d)?String(r.year):d.toISOString().slice(0,10),location:{'@type':'Place',name:'Indianapolis Motor Speedway',address:'Speedway, Indiana, USA'},description:desc,url})}
 const up={race:['Races','/'],driver:['Drivers','/drivers/'],team:['Teams','/teams/'],family:['Families','/families/'],number:['Car numbers','/car-numbers/']}[k];
 if(up)ld.push({'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:up[0],item:SITE+up[1]},{'@type':'ListItem',position:2,name:title,item:url}]});
 const head=`<!DOCTYPE html>\n<html lang="en" data-root="/"><head><meta charset="utf-8"><title>${esc(full)}</title><meta name="viewport" content="width=device-width,initial-scale=1">${k=='missing'?'<meta name="robots" content="noindex">':`<meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}"><meta property="og:type" content="website"><meta property="og:site_name" content="Fastest 33"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}/share.png"><meta name="twitter:card" content="summary_large_image">`}${ld.length?`<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':ld}).replace(/</g,'\\u003c')}</script>`:''}${(shell.match(/<link rel="stylesheet" href="https:[^>]+>/)||[''])[0]}<link rel="stylesheet" href="/style.css?v=${ver('style.css')}"></head><body>`;
 const b=links(body.replace(/<main id="m">[\s\S]*?<\/main>/,()=>`<main id="m">${t}</main>`)).replace('src="app.js"',`src="/app.js?v=${ver('app.js')}"`);
 const to=path.join(out,file??path.join(route(h).split('#')[0],'index.html'));fs.mkdirSync(path.dirname(to),{recursive:true});fs.writeFileSync(to,head+b);return url};
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
for(const f of['app.js','style.css','races.json','results.json','share.png'])fs.copyFileSync(path.join(here,f),path.join(out,f));
const nums=new Set(JSON.parse(read('results.json')).map(x=>x.no).filter(Boolean));
const all=[...Object.keys(F.PG),...F.races.map(r=>'race-'+r.year).reverse(),...Object.keys(F.D).map(k=>'d-'+k),...Object.keys(F.teamsAll()).map(k=>'team-'+k),...F.fams().map(f=>'family-'+f.k),...[...nums].map(n=>'number-'+n)];
const urls=all.map(h=>page(h));page('missing','404.html');
fs.writeFileSync(path.join(out,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u=>`<url><loc>${esc(encodeURI(u))}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(out,'robots.txt'),`User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
fs.writeFileSync(path.join(out,'CNAME'),SITE.replace('https://','')+'\n');fs.writeFileSync(path.join(out,'.nojekyll'),'');
console.log(`${urls.length} pages written`);
