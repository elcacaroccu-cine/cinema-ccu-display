// Referencias revisadas el 28 de diciembre de 2026. Sin horarios ni disponibilidad en tiempo real.
export const lugares=[
 ["Restaurantes","Fuego de Leña · CCU","Vía Atlixcáyotl 2299, edificio Norte 1","ChIJnSUSP6bHz4UR-D2jGzmb61A"],
 ["Restaurantes","RendezVous · CCU","Vía Atlixcáyotl 2299, edificio Sur 1, planta baja",""],
 ["Restaurantes","Shirushi · CCU","Vía Atlixcáyotl 2299, Complejo Cultural Universitario",""],
 ["Café","Café Aguirre CCU","Interior del Complejo Cultural Universitario","ChIJq30fP6THz4URsQiSgNCLWn8"],
 ["Gasolineras","Shell","Calle Neptuno 7, Reserva Territorial Atlixcáyotl","ChIJ7Zt7uWDHz4URSFQIwf2B9SM"],
 ["Gasolineras","Mobil","Blvd. Municipio Libre 1830, Universidades","ChIJ8cmj3gm_z4URtuD5WcF3o8A"],
 ["Farmacias","Farmacias Fleming · CCU","Cúmulo de Virgo, junto al CCU","ChIJzxNNikHHz4URL3YSdmrwpQE"],
 ["Farmacias","Farmacias del Ahorro · La Noria","Circuito Juan Pablo II 1936, La Noria","ChIJARqahzPHz4URc_YzwqJKXis"],
 ["Hospitales","Hospital Puebla","Privada de las Ramblas 4, Angelópolis","ChIJDRl173bHz4URd-FNOWOQTd4"],
 ["Cajeros y bancos","Cajero HSBC","Cúmulo de Virgo 34","ChIJO3XWOELHz4URSTEsNRIzvHk"],
 ["Cajeros y bancos","Cajero BBVA","Vía Atlixcáyotl 2301","ChIJVSZ0vmnHz4URWAyB_ifB78Q"],
 ["Cajeros y bancos","Banco BBVA","Vía Atlixcáyotl 1909","ChIJYSbkUUfHz4URxObANBMreKc"],
 ["Compras","OXXO Cascada","Vía Atlixcáyotl 2301 y Cúmulo de Virgo","ChIJ5S7pHbbHz4URrs9CFUUM8Ds"],
 ["Compras","Walmart","Vía Atlixcáyotl 1504","ChIJA_LSskDHz4UR47FOMqX6zOM"],
 ["Compras","Soriana Híper Angelópolis","Blvd. del Niño Poblano, Centro Comercial Angelópolis","ChIJf7jD-jjHz4URilQaKt4mETI"],
 ["Transporte","Parada Cúmulo de Virgo · CCU","Cúmulo de Virgo, Complejo Cultural Universitario","ChIJNYuah0HHz4URGQlnsovwbx0"],
 ["Transporte","Paradero universitario STU · CCU","Cúmulo de Virgo s/n · Consulta los requisitos de la BUAP","ChIJn0KMFrTHz4URihEc3HQj-cQ"],
 ["Estacionamiento","Estacionamiento CCU","Complejo Cultural Universitario, Reserva Territorial Atlixcáyotl","ChIJSzR3kkPHz4URmvAVq2A-vyQ"],
 ["Hospedaje","Hilton Garden Inn Puebla Angelópolis","Vía Atlixcáyotl 2528",""],
 ["Hospedaje","Wyndham Puebla Angelópolis","Av. Zeta del Cochero 403",""],
 ["Libros y papelería","Librería Universitaria BUAP","Complejo Cultural Universitario, Cúmulo de Virgo 34","ChIJ_5BAR0LHz4URRbzZqxz2ezI"],
 ["Libros y papelería","Hiperlumen","Osa Mayor 2902, local 2","ChIJK2M0ZznHz4URJv9aPGhb874"]
];
export const ccu='Complejo Cultural Universitario BUAP, Vía Atlixcáyotl 2299, Puebla, México';
export function direccion(lugar){
 if(!lugar)return ccu;
 const [,nombre,domicilio]=lugar;
 return nombre+', '+domicilio.split(' · ')[0]+', Puebla, México';
}
export function plataforma(ua,touch=0){
 if(/Android/i.test(ua))return 'android';
 if(/iPhone|iPad|iPod/i.test(ua)||(/Macintosh/.test(ua)&&touch>1))return 'ios';
 return 'web';
}
export function buscarMapa(lugar,sistema){
 const query=encodeURIComponent(direccion(lugar));
 if(sistema==='android')return 'geo:0,0?q='+query;
 if(sistema==='ios')return 'https://maps.apple.com/?q='+query;
 return 'https://www.google.com/maps/search/?api=1&query='+query;
}
export function ruta(lugar,origenCCU=false,sistema='web'){
 const destination=direccion(lugar),id=lugar?.[3];
 if(sistema==='ios'){
  const params=new URLSearchParams({daddr:destination});
  if(origenCCU)params.set('saddr',ccu);
  return 'https://maps.apple.com/?'+params;
 }
 const p=new URLSearchParams({api:'1',destination});
 if(id)p.set('destination_place_id',id);
 if(origenCCU)p.set('origin',ccu);
 return 'https://www.google.com/maps/dir/?'+p.toString();
}
