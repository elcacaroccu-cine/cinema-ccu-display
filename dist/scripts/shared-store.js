import {eventYoutubeId} from './event-youtube.js?v=security1';
export const cloud=false,shared=true,tables=['movies','candy','upcoming'];
export const base='https://cinema-ccu-display.diosdelcine.chatgpt.site';
let user=null,members=[],revision=0,cached,expires=0;
const localOrigin=()=>location.origin===base;
async function api(path,body){
 const response=await fetch(base+path,{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});
 const result=await response.json();
 if(body||!response.ok)cached=undefined;
 if(!response.ok)throw Error(result.error||'No se pudo conectar con la cartelera.');return result;
}
export const me=()=>user;
export const accounts=()=>members;
export function logout(){user=null;members=[];cached=undefined}
export async function data(reload=false){
 if(!reload&&cached&&Date.now()<expires)return cached;
 cached=undefined;
 if(localOrigin()){const identity=await api('/api/me');user=identity.user;members=identity.members;expires=Date.now()+60000;}
 const state=await api(user?'/api/admin-state':'/api/state');revision=state.revision;cached=state.data;return cached;
}
export async function write(table,row,remove=false){const r=await api('/api/record',{table,row,remove,revision});revision=r.revision;}
export async function userWrite(rows,remove=false){if(rows.length!==1)throw Error('Agrega un correo a la vez.');await api('/api/members',{...rows[0],remove});await data();}
export function init(){throw Error('Usa Iniciar sesión con ChatGPT.')}
export function login(){location.href='/signin-with-chatgpt?return_to=%2Fadmin%2F'}
export function pinChange(){throw Error('Tu acceso se administra en tu cuenta de ChatGPT.')}
export async function restore(data){const r=await api('/api/restore',{data,revision});revision=r.revision;}
export const history=()=>api('/api/history');
export async function restoreVersion(version){const r=await api('/api/restore',{version,revision});revision=r.revision;}

export async function savePresentation(presentation){const r=await api('/api/presentation',{presentation,revision});revision=r.revision;const saved=await api('/api/admin-state');if(Object.keys(presentation).some(k=>saved.data.presentation?.[k]!==presentation[k]))throw Error('La imagen no coincide con la publicación. Conservamos tu selección: vuelve a publicar.');revision=saved.revision;cached=saved.data;}

export async function saveBranding(branding){
 const change=await api('/api/branding',{branding,revision});
 const saved=await api('/api/admin-state');
 if(saved.revision!==change.revision||JSON.stringify(saved.data.branding)!==JSON.stringify(branding))throw Error('Cambió la configuración. Recarga administración para comprobarla.');
 revision=saved.revision;cached=saved.data;
}
export const uploadEvent=file=>upload('/api/event-upload',file);
export async function uploadImage(kind,file){
 return (await upload('/api/image-upload/'+kind,file)).ref;
}
async function upload(path,file){
 const r=await fetch(base+path,{method:'POST',credentials:'same-origin',headers:{'Content-Type':file.type},body:file});
 const b=await r.json();if(!r.ok)throw Error(b.error||'No se pudo subir el archivo.');return b;
}
export async function saveEvent(event){const r=await api('/api/event',{...event,revision});revision=r.revision;const saved=await api('/api/admin-state');if(saved.data.specialEvent?.active!==event.active||(event.active&&(event.source==='youtube'?saved.data.specialEvent.youtubeId!==eventYoutubeId(event.youtubeUrl):saved.data.specialEvent.key!==event.key)))throw Error('No se pudo verificar el evento.');revision=saved.revision;cached=saved.data;}
