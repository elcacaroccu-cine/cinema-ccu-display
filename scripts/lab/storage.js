// D1 batches are transactional. A fresh operation tag gates every dependent
// statement, even when an optimistic update matches zero rows.
const labSchema=[
 'CREATE TABLE IF NOT EXISTS lab_v1(owner TEXT PRIMARY KEY,rev INTEGER NOT NULL,payload TEXT NOT NULL)',
 `CREATE TABLE IF NOT EXISTS lab_head(owner TEXT PRIMARY KEY,seq INTEGER NOT NULL,
 shared INTEGER NOT NULL,feed INTEGER NOT NULL,tag TEXT NOT NULL,body TEXT NOT NULL)`,
 `CREATE TABLE IF NOT EXISTS lab_venue(owner TEXT NOT NULL,alias TEXT NOT NULL,
 ordinal INTEGER NOT NULL,changed INTEGER NOT NULL,published INTEGER NOT NULL,
 body TEXT NOT NULL,PRIMARY KEY(owner,alias))`,
 `CREATE TABLE IF NOT EXISTS lab_report(owner TEXT NOT NULL,alias TEXT NOT NULL,
 slot TEXT NOT NULL,day TEXT NOT NULL,run TEXT NOT NULL,body TEXT NOT NULL,
 PRIMARY KEY(owner,alias,slot))`,
 'CREATE INDEX IF NOT EXISTS lab_period ON lab_report(owner,day,alias)',
 'CREATE INDEX IF NOT EXISTS lab_site_period ON lab_report(owner,alias,day)',
 'CREATE INDEX IF NOT EXISTS lab_run ON lab_report(owner,alias,run)'
];
const labStale='La cartelera cambió desde otra ventana. Actualiza la página antes de volver a editar.';
function labBody(data){
 const body=JSON.stringify(data);
 requireLab(new TextEncoder().encode(body).length<=400000,'Se alcanzó la capacidad de esta sección del ensayo.',413);
 return body;
}
function splitLab({sites,offers,grants,shows,attendance=[],...common}){
 const units=new Map(sites.map((site,ordinal)=>[site.alias,{alias:site.alias,ordinal,
  data:{site,offers:[],grants:[],shows:[]}}]));
 requireLab(units.size===sites.length,'Hay sedes duplicadas.',409);
 const proposal=new Map(),permit=new Map();
 for(const o of offers){
  const u=units.get(o.alias);
  u.data.offers.push(o);proposal.set(o.id,u);
 }
 for(const g of grants){
  const u=proposal.get(g.offer);
  u.data.grants.push(g);permit.set(g.id,u);
 }
 for(const x of shows)permit.get(x.grant).data.shows.push(x);
 for(const r of attendance)requireLab(units.has(r.alias),'Informe sin sede.',409);
 return {common,units,attendance};
}
function venueWrite(db,owner,tag,units){
 const rows=units.map(({alias,ordinal,data})=>({alias,ordinal,body:labBody(data)}));
 return db.prepare(`INSERT INTO lab_venue(owner,alias,ordinal,changed,published,body)
 SELECT owner,json_extract(value,'$.alias'),json_extract(value,'$.ordinal'),seq,seq,json_extract(value,'$.body')
 FROM lab_head,json_each(?) WHERE owner=? AND tag=?
 ON CONFLICT(owner,alias) DO UPDATE SET changed=excluded.changed,published=excluded.published,body=excluded.body`)
 .bind(JSON.stringify(rows),owner,tag);
}
function reportWrite(db,owner,tag,records,replace=false){
 const rows=records.map(r=>({alias:r.alias,slot:obsKey(r),day:r.date,run:r.run,body:labBody(r)}));
 return db.prepare(`INSERT INTO lab_report(owner,alias,slot,day,run,body)
 SELECT owner,json_extract(value,'$.alias'),json_extract(value,'$.slot'),json_extract(value,'$.day'),
 json_extract(value,'$.run'),json_extract(value,'$.body')
 FROM lab_head,json_each(?) WHERE owner=? AND tag=?`+
 (replace?' ON CONFLICT(owner,alias,slot) DO UPDATE SET body=excluded.body':'')).bind(JSON.stringify(rows),owner,tag);
}
async function initLab(db,owner,today,sample){
 await db.batch(labSchema.map(sql=>db.prepare(sql)));
 const legacy=await db.prepare('SELECT rev,payload FROM lab_v1 WHERE owner=?').bind(owner).first();
 const rev=legacy?.rev??1,tag=crypto.randomUUID();
 const state=legacy?JSON.parse(legacy.payload):sample?obsExample(today):initial(today);
 const {common,units,attendance}=splitLab(prepareCatalogs(state));
 const statements=[db.prepare('INSERT OR IGNORE INTO lab_head(owner,seq,shared,feed,tag,body) VALUES(?,?,?,?,?,?)')
  .bind(owner,rev,rev,rev,tag,labBody(common)),venueWrite(db,owner,tag,[...units.values()])];
 if(attendance.length)statements.push(reportWrite(db,owner,tag,attendance));
 await db.batch(statements);
}
async function labClock(db,owner,alias,today,sample){
 const read=()=>db.prepare(`SELECT h.shared,h.feed,v.published${sample?",json_extract(h.body,'$.sampleEnd') AS sampleEnd":''} FROM lab_head h
 LEFT JOIN lab_venue v ON h.owner=v.owner AND v.alias=? WHERE h.owner=?`).bind(alias,owner).first();
 let clock;
 try{clock=await read()}catch(e){if(!String(e).includes('no such table'))throw e}
 if(!clock){await initLab(db,owner,today,sample);clock=await read()}
 return clock;
}
async function readLab(db,owner,{alias='',reports}={}){
 const queries=[db.prepare('SELECT seq,shared,feed,body FROM lab_head WHERE owner=?').bind(owner),
  db.prepare('SELECT alias,published,changed,body FROM lab_venue WHERE owner=?'+(alias?' AND alias=?':'')+' ORDER BY ordinal')
   .bind(owner,...(alias?[alias]:[]))];
 if(reports){
  const {site,run,start,end}=reports;
  const sql='SELECT body FROM lab_report WHERE owner=?';
  queries.push(run?db.prepare(sql+' AND alias=? AND run=?').bind(owner,site,run):
   db.prepare(sql+' AND day BETWEEN ? AND ?'+(site?' AND alias=?':'')).bind(owner,start,end,...(site?[site]:[])));
 }
 const [heads,venues,rows]=await db.batch(queries);
 const head=heads.results[0],s={...JSON.parse(head.body),sites:[],offers:[],grants:[],shows:[]};
 for(const row of venues.results){
  const u=JSON.parse(row.body);
  s.sites.push(u.site);
  for(const key of ['offers','grants','shows'])s[key].push(...u[key]);
 }
 if(rows)s.attendance=rows.results.map(r=>JSON.parse(r.body));
 return {rev:head.seq,changed:venues.results[0]?.changed,s:prepareCatalogs(s),clock:{shared:head.shared,feed:head.feed,published:venues.results[0]?.published}};
}
const localActions=new Set(['attendance','show','remove','accept','decline','recall','license','revoke','room','pauseRoom','pauseSite']);
// seq orders commits, but a venue form is invalidated only by its own or a shared edit.
async function commitLab(db,owner,s,p,record){
 const tag=crypto.randomUUID(),local=localActions.has(p.op),expected=Number(p.rev);
 const {common,units}=splitLab(s);
 const guard=local?
  'shared<=? AND EXISTS(SELECT 1 FROM lab_venue v WHERE v.owner=lab_head.owner AND v.alias=? AND v.changed<=?)':
  'seq=?';
 const updates=['seq=seq+1','tag=?'],args=[tag];
 if(!record)updates.push('feed=seq+1');
 if(!local){updates.push('shared=seq+1','body=?');args.push(labBody(common))}
 const statements=[db.prepare('UPDATE lab_head SET '+updates.join(',')+' WHERE owner=? AND '+guard)
  .bind(...args,owner,...(local?[expected,p.alias,expected]:[expected]))];
 if(record){
  statements.push(db.prepare(`UPDATE lab_venue SET changed=(SELECT seq FROM lab_head WHERE owner=?)
   WHERE owner=? AND alias=? AND EXISTS(SELECT 1 FROM lab_head WHERE owner=? AND tag=?)`)
   .bind(owner,owner,p.alias,owner,tag),reportWrite(db,owner,tag,[record],true));
 }else statements.push(venueWrite(db,owner,tag,local?[units.get(p.alias)]:[...units.values()]));
 addIconChanges(db,owner,tag,p,statements);
 addCoverChanges(db,owner,tag,p,statements);
 const [result]=await db.batch(statements);
 requireLab(result.meta.changes===1,labStale,409);
}
