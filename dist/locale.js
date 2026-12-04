import {english} from './english.js';

let lang='pt-BR',observer;
const source=new WeakMap(),attrs=new WeakMap();
const keys=Object.keys(english).sort((a,b)=>b.length-a.length);
const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const lookup=new Map(keys.map(k=>[k.toLocaleLowerCase('pt-BR'),english[k]]));
const fragments=new RegExp('(?<![\\p{L}])(?:'+keys.map(escape).join('|')+')(?![\\p{L}])','giu');
export const language=()=>lang;
export function tr(value){
  if(lang!=='en'||!value)return value;
  if(english[value])return english[value];
  return value.replace(fragments,m=>{
    const v=lookup.get(m.toLocaleLowerCase('pt-BR'));
    return m===m.toUpperCase()?v.toUpperCase():m===m.toLowerCase()?v.toLowerCase():v;
  });
}
function localize(root){
  if(root.nodeType===3){
    const raw=root.nodeValue;if(!raw?.trim()||!/[a-zÀ-ž]/i.test(raw))return;
    const last=source.get(root),pt=last?.shown===raw?last.pt:raw;
    const shown=tr(pt);source.set(root,{pt,shown});if(raw!==shown)root.nodeValue=shown;
    return;
  }
  if(!root.tagName||['SCRIPT','STYLE','CANVAS','KBD'].includes(root.tagName))return;
  let saved=attrs.get(root);
  for(const a of ['aria-label','title','placeholder','alt']){
    const v=root.getAttribute(a);if(!v)continue;
    if(!saved){saved={};attrs.set(root,saved);}
    const pt=saved[a]?.shown===v?saved[a].pt:v,shown=tr(pt);saved[a]={pt,shown};
    if(shown!==v)root.setAttribute(a,shown);
  }
  for(const child of root.childNodes)localize(child);
}
export function setLanguage(value){
  observer?.disconnect();lang=value==='en'?'en':'pt-BR';document.documentElement.lang=lang;
  localize(document.body);
  const change=document.createEvent('Event');change.initEvent('cma-language',false,false);document.dispatchEvent(change);
  if(lang==='en'){
    observer=new MutationObserver(records=>{
      for(const r of records){
        if(r.type==='childList'){for(const n of r.addedNodes)localize(n);}
        else localize(r.target);
      }
    });
    observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['aria-label','title','alt','placeholder']});
  }
}
