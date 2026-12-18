import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parsePlates,readState,query,phase,phaseText,distance,inspect,speed,periodInput} from '../web/model.mjs';

const csv=readFileSync(new URL('../web/plates.csv',import.meta.url),'utf8');
const plates=parsePlates(csv);
const base=readState('',plates);
test('full published Table A2 joined to the instrument dates',()=>{
  assert.equal(plates.length,19);
  assert.equal(plates[0].date,'1921-12-29');
  assert.equal(plates.at(-1).date,'1939-02-28');
  assert.equal(plates[1].he,194.27);
  assert.equal(plates.find(p=>p.id==='26726').h,-166.59);
  assert.equal(speed(plates.find(p=>p.id==='26236').he),'−167.0');
  assert.equal(speed(plates[1].he),'+194.27');
});
test('March interval preserves the signs and elapsed time',()=>{
  const a=inspect(plates,base).selected;
  const b=inspect(plates,{...base,plate:'7301',view:'published'}).selected;
  assert.equal(a.velocity,200.8);
  assert.equal(b.velocity,-182.6);
  assert.equal(b.x,.771);
  assert.equal((b.time-a.time).toFixed(3),'7.946');
  assert.equal((a.velocity-b.velocity).toFixed(1),'383.4');
});
test('late campaign moves more than early campaign if the trial period changes a little',()=>{
  const {selected:a,meanGap}=inspect(plates,{...base,period:14.4,plate:'A22101'});
  const {selected:b,meanGap:closer}=inspect(plates,{...base,period:14.39625,plate:'A22101'});
  assert.equal(phaseText(a.x),'0.635');assert.equal(phaseText(b.x),'0.748');
  assert.ok(closer<.001 && meanGap>.04);
  assert.equal(phase(plates[0],plates[0],14.4),.297);
  assert.ok(Math.abs(distance(.999,.001)-.002)<1e-10);
  assert.equal(phaseText(.99998),'0.000');
});
test('two channels use identical dates and independent radial velocities',()=>{
  const a=inspect(plates,{...base,plate:'7213',line:'h'});
  const b=inspect(plates,{...base,plate:'7213',line:'he'});
  assert.equal(b.selected.velocity,203.8);assert.equal(a.selected.velocity,93.2);
  assert.equal(a.meanGap,b.meanGap);
  assert.equal(a.selected.trial,b.selected.trial);
});
test('timeline spans dates rather than row numbers',()=>{
  const {points}=inspect(plates,{...base,view:'time'});
  assert.equal(points[0].x,0);assert.equal(points.at(-1).x,1);
  assert.ok(points[10].x < .02 && points[11].x > .85);
});
test('trusted state round trip and rejection of invalid fields',()=>{
  const state={period:14.39625,plate:'A22101',line:'h',view:'published'};
  assert.deepEqual(readState(query(state),plates),state);
  assert.deepEqual(readState('?view=<bad>&period=0&plate=1&line=constructor',plates),base);
  for(const v of ['13.012345','12','17','Infinity','1.4e1','', '14d'])assert.equal(periodInput(v),null);
  for(const v of ['13','16','14.39625'])assert.equal(periodInput(v),+v);
});
test('additional observations are selectable and extend the timeline',()=>{
  const expanded=parsePlates(csv+'X1234,1939-03-01,29323.704,0.815,101.2,93.1\n');
  const s=readState('?plate=X1234&view=time',expanded);
  assert.equal(inspect(expanded,s).selected.x,1);
  assert.equal(inspect(expanded,s).selected.id,'X1234');
});
test('malformed rows, missing channels, duplicate plate IDs and dates fail closed',()=>{
  for(const [a,b] of [['plate,date','plate,time'],['214.8',''],['0.297','1.2'],['6953','7138'],
    ['1922-01-12','1922-02-31'],['23053.838','23104.753'],['194.27','Infinity']])
    assert.throws(()=>parsePlates(csv.replace(a,b)));
});
