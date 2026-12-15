export function mediaSignature(bytes,type){
 const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes),ascii=(start,end)=>String.fromCharCode(...b.slice(start,end));
 if(type==='image/png')return b.length>=33&&[137,80,78,71,13,10,26,10].every((n,i)=>b[i]===n)&&ascii(12,16)==='IHDR';
 if(type==='image/jpeg')return b.length>=12&&b[0]===255&&b[1]===216&&b[2]===255&&b[b.length-2]===255&&b[b.length-1]===217;
 if(type==='image/webp')return b.length>=20&&ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP'&&['VP8 ','VP8L','VP8X'].includes(ascii(12,16));
 if(type==='video/mp4')return b.length>=24&&ascii(4,8)==='ftyp'&&/^(isom|iso[2-9]|mp4[12]|avc1|M4V |dash)/.test(ascii(8,12));
 if(type==='video/webm')return b.length>=16&&[26,69,223,163].every((n,i)=>b[i]===n)&&ascii(0,Math.min(b.length,4096)).includes('webm');
 return false;
}
