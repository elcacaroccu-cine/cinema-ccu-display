for(const select of document.querySelectorAll('select[name="idKind"]')){
 const input=select.form.elements.idValue;
 const sync=()=>{
  input.value='';
  input.disabled=select.value==='known';
  input.required=!input.disabled;
  input.closest('label').hidden=input.disabled;
  input.maxLength=select.value==='curp'?18:32;
  input.minLength=select.value==='curp'?18:1;
 };
 select.addEventListener('change',sync);
 window.addEventListener('pageshow',sync);
 sync();
}
