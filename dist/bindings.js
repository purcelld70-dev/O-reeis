export const defaultBindings=Object.freeze({
  forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',sprint:'ShiftLeft',
  jump:'Space',crouch:'KeyC',light:'KeyF',interact:'KeyE',photo:'KeyR',
  dossier:'KeyJ',map:'KeyM',door:'KeyQ',cameras:'KeyV',nightVision:'KeyN',
});
export const actionLabels={
  forward:'Andar para frente',back:'Andar para trás',left:'Esquerda',right:'Direita',sprint:'Correr',
  jump:'Pular',crouch:'Agachar',light:'Lanterna',interact:'Interagir / esconder',
  photo:'Fotografar',dossier:'Evidências',map:'Mapa',door:'Porta da diretoria',cameras:'Câmeras',nightVision:'Filmadora de visão noturna',
};
export const keyName=code=>({
  ShiftLeft:'Shift',ShiftRight:'Shift dir.',ControlLeft:'Ctrl',ControlRight:'Ctrl dir.',Space:'Espaço',
  ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Backquote:'`',Minus:'−',Equal:'=',BracketLeft:'[',BracketRight:']',
  Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',Backslash:'\\',Enter:'Enter',Backspace:'Backspace',
}[code]||code?.replace(/^(Key|Digit|Numpad)/,'')||'—');
export const validBinding=code=>/^(Key[A-Z]|Digit[05-9]|Numpad[0-9]|Arrow(Up|Down|Left|Right)|Space|Shift(Left|Right)|Control(Left|Right)|Comma|Period|Minus|Equal|Bracket(Left|Right)|Semicolon|Quote|Slash|Backslash|Backquote)$/.test(code);
export function savedBindings(record){
  const result={...defaultBindings};
  if(!record||typeof record!=='object')return result;
  // Old saves can already use N for another action. Keep their custom layout.
  if(!record.nightVision&&Object.values(record).includes(result.nightVision)){
    result.nightVision=['KeyB','KeyG','KeyH','KeyI','KeyU','KeyY','KeyT','KeyO','KeyP','KeyX','KeyZ','KeyK','KeyL','Digit9','Digit8','Digit7','Digit6','Digit5'].find(code=>!Object.values(record).includes(code));
  }
  const candidate=Object.fromEntries(Object.keys(result).map(key=>[key,validBinding(record[key])?record[key]:result[key]]));
  return new Set(Object.values(candidate)).size===Object.keys(candidate).length?candidate:result;
}
export function bind(bindings,action,code){
  const conflict=Object.keys(bindings).find(name=>name!==action&&bindings[name]===code);
  if(conflict)bindings[conflict]=bindings[action];
  bindings[action]=code;
}
