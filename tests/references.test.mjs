import test from 'node:test';
import assert from 'node:assert/strict';
import {filmReference,filmAnchor} from '../dist/app/references.js';
test('TMDB numeric IDs link to the exact movie without exposing authentication',()=>{
 const r=filmReference({title:'Diamanti',tmdb:1299046});
 assert.equal(r.url,'https://www.themoviedb.org/movie/1299046?language=es-MX');assert.equal(r.exact,true);assert.equal(r.source,'TMDB');
});
test('Existing IMDb references keep the correct source and never become TMDB IDs',()=>{
 const r=filmReference({tmdb:'https://www.imdb.com/es/title/tt17278206/'});
 assert.equal(r.source,'IMDb');assert.equal(r.url,'https://www.imdb.com/es/title/tt17278206/');
});
test('Missing or malicious references lead only to a clearly labeled encoded TMDB search',()=>{
 for(const tmdb of ['',undefined,'javascript:alert(1)','https://evil.example/','https://www.imdb.com.evil.test/title/tt123/','0','1e9']){
  const r=filmReference({title:'Cine & <Arte>',tmdb});const url=new URL(r.url);
  assert.equal(url.hostname,'www.themoviedb.org');assert.equal(url.pathname,'/search/movie');assert.equal(url.searchParams.get('query'),'Cine & <Arte>');assert.equal(r.exact,false);assert.match(r.label,/Buscar/);
 }
});
test('Anchors keep separate rooms and encode quote characters in user-controlled identifiers',()=>{
 const a=filmAnchor({id:'<x>"',room:'Sala 1'}),b=filmAnchor({id:'<x>"',room:'Sala 2'});
 assert.notEqual(a,b);assert.doesNotMatch(a,/[<>"\s%]/);assert.equal(decodeURIComponent(a),a);
});
