// ZIP32 with UTF-8 names. CRC supplied in the local and central headers. No network.
export async function makeArchive(records){
 const blocks=[],central=[],enc=new TextEncoder(),dec=new TextDecoder();
 const lut=Array.from({length:256},(_,c)=>{for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);return c});
 const crc=bytes=>{let c=-1;for(const b of bytes)c=(c>>>8)^lut[(c^b)&255];return (c^-1)>>>0};
 const le=(...values)=>{
  const bytes=new Uint8Array(values.reduce((n,v)=>n+(Array.isArray(v)?4:2),0));
  let i=0;
  for(const v of values)if(Array.isArray(v)){new DataView(bytes.buffer).setUint32(i,v[0],true);i+=4}
  else{new DataView(bytes.buffer).setUint16(i,v,true);i+=2}
  return bytes;
 };
 let offset=0;
 for(const {name,bytes} of records){
  const path=enc.encode(name);
  const common=le(20,2048,0,0,33,[crc(bytes)],[bytes.length],[bytes.length],path.length,0);
  const local=new Blob([le([0x04034b50]),common,path,bytes]);
  central.push(new Blob([le([0x02014b50],20),common,le(0,0,0,[0],[offset]),path]));
  blocks.push(local);
  offset+=local.size;
  if(offset>=0xffffffff||central.length>=65535)throw Error('Se excedió el límite de ZIP32.');
 }
 const directory=new Blob(central);
 const zip=new Blob([...blocks,directory,le([0x06054b50],0,0,central.length,central.length,[directory.size],[offset],0)],{type:'application/zip'});
 if(zip.size>=0xffffffff)throw Error('El archivo es demasiado grande.');
 const read=async i=>{
  const start=blocks.slice(0,i).reduce((n,b)=>n+b.size,0);
  const header=new DataView(await zip.slice(start,start+30).arrayBuffer());
  const n=header.getUint16(26,true),size=header.getUint32(22,true);
  if(header.getUint32(0,true)!==0x04034b50||dec.decode(await zip.slice(start+30,start+30+n).arrayBuffer())!==records[i].name)throw Error('Cabecera de archivo incorrecta.');
  const bytes=new Uint8Array(await zip.slice(start+30+n,start+30+n+size).arrayBuffer());
  if(crc(bytes)!==header.getUint32(14,true))throw Error('Falló la verificación de bytes.');
  return bytes;
 };
 return {zip,read};
}
