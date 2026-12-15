// Isolated preview: fresh synthetic data in memory. Never connects to D1/R2.
import {startSandbox} from './ops/sandbox.mjs';
const port=Number((process.argv.includes('--port')?process.argv[process.argv.indexOf('--port')+1]:process.env.PORT)||3000);
const preview=await startSandbox({fixture:true,fixtureAdmin:process.argv.includes('--fixture-admin'),port,host:process.env.SITES_MANAGED_LINUX_CONTAINER==='1'?'0.0.0.0':'127.0.0.1'});
console.log('ENSAYO FICTICIO · '+preview.url+' · Sin conexión a producción');
process.on('SIGINT',async()=>{await preview.close();process.exit(0)});
