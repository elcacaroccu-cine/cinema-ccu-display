// Only check format. Never return, persist or log the number.
export function idFields(reuse=false){
 return '<fieldset><legend>Identificación de ensayo</legend><label>Tipo de identificación<select name="idKind" required>'+
 '<option value="">Elige una opción</option><option value="worker">Número de trabajador</option>'+
 '<option value="student">Matrícula</option><option value="curp">CURP</option>'+
 (reuse?'<option value="known">Ya registrada en otra sede</option>':'')+
 '</select></label><label>Identificador ficticio<input name="idValue" type="text" autocomplete="off" required maxlength="32" spellcheck="false"></label>'+
 '<small>Usa solo datos ficticios. El número se descarta al guardar. No otorga acceso.</small></fieldset>';
}
export function idKindOf(data,known,validate){
 const {idKind:kind,idValue:value}=data;
 if(kind==='known'&&known&&!value)return known;
 validate(['worker','student','curp'].includes(kind)&&typeof value==='string','Elige una identificación e indica su valor ficticio.');
 const text=value.trim();
 validate(kind==='curp'?/^[a-zA-Z0-9]{18}$/.test(text):/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,31}$/.test(text),
  kind==='curp'?'Usa 18 letras o números de ensayo.':'Revisa el identificador ficticio.');
 return kind;
}
