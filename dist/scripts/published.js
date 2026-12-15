import {publicSnapshot} from '../app/catalog.js';
export {publicSnapshot};

// Compatibility for callers that only need the first public catalog.
export async function publishedData(fetcher=fetch){
 return (await publicSnapshot({fetcher})).data;
}
