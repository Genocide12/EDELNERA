const assert=require('node:assert/strict');
const {fresh,update,snapshot}=require('../lib/books');
const db=fresh(),id='coat-atelier';
function post(kind,qty,amount,sale){
 update(db,{op:'post',kind,id,qty,amount,sale,date:'2026-01-01',note:'test'});
}
assert.throws(()=>post('sale',1,1000));
post('opening',8,10000);
post('buy',2,20000);
assert.equal(db.values[id],120000);
post('sale',4,25000);
assert.equal(db.journal[0].cost,48000);
assert.throws(()=>post('sale',7,10000));
post('refund',1,0,3);
assert.throws(()=>post('refund',4,0,3));
post('loss',1);
post('expense',0,1750);
assert.equal(db.values[id],72000);
assert.equal(db.changes[0].stock,6);
assert.equal(snapshot(db,false).journal,undefined);
assert.equal(snapshot(db,false).values,undefined);
assert.equal(JSON.stringify(snapshot(db,false)).includes('test'),false);
const accounts={};
for(const l of db.journal.flatMap(d=>d.lines)){
 accounts[l.debit]=(accounts[l.debit]||0)+l.sum;
 accounts[l.credit]=(accounts[l.credit]||0)-l.sum;
}
assert.equal(Object.values(accounts).reduce((a,b)=>a+b),0);
assert.equal(accounts.goods,db.values[id]);
assert.equal(accounts.cash,33250);
assert.equal(-accounts.sales-accounts.cogs-accounts.expenses,25250);
console.log('PASS: valuation, purchases, sale, refund limits, write-off, P&L, public fields');
const start=fresh();
const importCosts=rows=>update(start,{op:'batch',rows,date:'2026-01-01'});
const item={id:'inventory-0001',amount:5011};
assert.throws(()=>importCosts([item,item]));
assert.equal(start.journal.length,0);
importCosts([item]);
assert.equal(start.values[item.id],5011);
assert.throws(()=>importCosts([item]));
console.log('PASS: all-or-nothing opening valuation import');
