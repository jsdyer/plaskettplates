// Settings for this teaching experiment. Times are heliocentric Julian days − 2,400,000.
export const setup = {
  min: 13, max: 16, step: 0.001,
  initial: {period: 14.55, plate: '7282', line: 'he', view: 'trial'},
  hints: [14.4, 14.39625],
  periods: ['trial','published','time'],
  lines: {he:'Helium · He I 4471 Å', h:'Hydrogen · Hγ'},
};

export function parsePlates(csv) {
  const [header, ...data] = csv.trim().split(/\r?\n/);
  if (header !== 'plate,date,hjd_minus_2400000,published_phase,helium_kms,hydrogen_kms' || data.length < 2)
    throw Error('Incomplete plate table');
  const ids = new Set();
  let previous = -Infinity;
  return data.map(row => {
    const fields = row.split(',');
    const [id, date] = fields;
    const [time, published, he, h] = fields.slice(2).map(Number);
    if (fields.length !== 6 || fields.some(v=>!v.trim()) || !/^[A-Z]?\d+$/.test(id) || ids.has(id) ||
        !/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0,10) !== date ||
        ![time,published,he,h].every(Number.isFinite) || time <= previous || published < 0 || published >= 1)
      throw Error('Invalid or out-of-order plate record');
    previous = time;
    ids.add(id);
    return {id, date, time, published, he, h, early:date<'1930'};
  });
}

export function periodInput(s) {
  const n = Number(s);
  return /^\d+(?:\.\d{1,5})?$/.test(s) && n >= setup.min && n <= setup.max ? n : null;
}
export function readState(search, plates) {
  const params = new URLSearchParams(search), defaults = setup.initial;
  const plate = [params.get('plate'), defaults.plate].find(id=>plates.some(p=>p.id===id)) ?? plates[0].id;
  const line = params.get('line'), view = params.get('view');
  return {plate, line:Object.hasOwn(setup.lines, line) ? line : defaults.line,
    view:setup.periods.includes(view) ? view : defaults.view,
    period:periodInput(params.get('period') || '') ?? defaults.period};
}
export function query({view,plate,line,period}) {
  return '?' + new URLSearchParams({view, plate, line, period:period.toFixed(5)});
}

export function phase(p, first, period) {
  const count = first.published + (p.time-first.time)/period;
  return count - Math.floor(count);
}
export function distance(a,b) {
  const d = Math.abs(a-b);
  return Math.min(d,1-d);
}
export function inspect(plates, state) {
  const first = plates[0], last = plates.at(-1);
  const points = plates.map(p=>{
    const trial = phase(p,first,state.period);
    const x = state.view === 'time' ? (p.time-first.time)/(last.time-first.time)
      : state.view === 'published' ? p.published : trial;
    return {...p,trial,x,velocity:p[state.line]};
  });
  return {points, selected:points.find(p=>p.id===state.plate),
    meanGap:points.reduce((sum,p)=>sum+distance(p.trial,p.published),0)/points.length};
}

export const speed = n => (n>0?'+':n<0?'−':'') + Math.abs(n).toFixed(2).replace(/(\.\d)0$/,'$1');
export const phaseText = n => n.toFixed(3)==='1.000'?'0.000':n.toFixed(3);
