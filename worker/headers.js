export const contentPolicy="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https: data: blob:; media-src 'self' https://cinema-ccu-display.diosdelcine.chatgpt.site blob:; connect-src 'self' https://cinema-ccu-display.diosdelcine.chatgpt.site https://api.themoviedb.org; frame-src https://www.youtube-nocookie.com; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests";
export function secureResponse(response){
 const headers=new Headers(response.headers);
 headers.set('Content-Security-Policy',contentPolicy);
 headers.set('X-Frame-Options','DENY');
 headers.set('X-Content-Type-Options','nosniff');
 headers.set('Referrer-Policy',headers.get('Cross-Origin-Resource-Policy')==='same-origin'?'no-referrer':'strict-origin-when-cross-origin');
 headers.set('Strict-Transport-Security','max-age=31536000');
 headers.set('Permissions-Policy','camera=(), microphone=(), geolocation=()');
 return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}
