import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
export function localDb(){
  const db=new DatabaseSync(':memory:');for(const f of ['0000_ranked.sql','0001_live_rooms.sql'])db.exec(fs.readFileSync(new URL('../drizzle/'+f,import.meta.url),'utf8'));
  function query(sql,args=[]){return {bind(...values){return query(sql,values)},async first(){return db.prepare(sql).get(...args)||null},async all(){return {results:db.prepare(sql).all(...args)}},async run(){let r=db.prepare(sql).run(...args);return {meta:{changes:Number(r.changes)}}}}}
  return {prepare:query};
}
