// Outbound references never expose the administrator's TMDB token.
export function filmReference(movie){
 const value=String(movie.tmdb??'').trim();
 if(/^[1-9]\d{0,11}$/.test(value))return {url:'https://www.themoviedb.org/movie/'+value+'?language=es-MX',label:'Explorar ficha en TMDB',source:'TMDB',exact:true};
 if(/^https:\/\/(?:www\.)?imdb\.com\/(?:[a-z]{2}\/)?title\/tt\d+\/?$/.test(value))return {url:value,label:'Explorar ficha en IMDb',source:'IMDb',exact:true};
 // A title search is clearly labeled: it is not a verified movie match.
 return {url:'https://www.themoviedb.org/search/movie?query='+encodeURIComponent(String(movie.title||'').trim()),label:'Buscar esta película en TMDB',source:'TMDB',exact:false};
}
export function filmAnchor(movie){
 const identity=JSON.stringify([String(movie.id??movie.title),String(movie.room||'')]);
 return 'pelicula-'+Array.from(identity,char=>char.codePointAt(0).toString(16)).join('-');
}
