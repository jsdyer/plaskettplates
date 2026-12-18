import {setup, parsePlates, readState, query, inspect, periodInput, speed, phaseText} from './model.mjs';

const el = id => document.getElementById(id);
const put = (id,value) => {el(id).textContent = value;};
const date = p => new Date(p.date+'T00:00Z').toLocaleDateString('en-GB',
  {day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const svg = el('chart');
const svgNode = (tag,attrs,text) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg',tag);
  for (const [k,v] of Object.entries(attrs)) node.setAttribute(k,v);
  if (text !== undefined) node.textContent = text;
  return node;
};

function chart({points, selected}, state) {
  // Scale by the local width, leaving type at a readable size on phones.
  const w = Math.max(svg.clientWidth,220), h = svg.clientHeight, x0=42, y0=33;
  const graphWidth = w-x0-15, graphHeight = h-y0-43;
  const x = f=>x0+f*graphWidth, y=v=>y0+graphHeight*(250-v)/500;
  const time = state.view==='time', first = points[0], end = points.at(-1);
  const axis = {fill:'currentColor','font-size':12};
  const caption = (a,b,t,anchor='start')=>svg.append(svgNode('text',{...axis,x:a,y:b,'text-anchor':anchor},t));
  const guide = (a,b,c,d,bold=false)=>svg.append(svgNode('line',{x1:a,y1:b,x2:c,y2:d,class:bold?'zero':'grid'}));
  svg.setAttribute('viewBox','0 0 '+w+' '+h);
  svg.replaceChildren();
  caption(1,16,'km/s');
  caption(w-1,16,time?'Observation date':state.view==='trial'?'Trial phase':'Published phase','end');
  for(const v of [-200,-100,0,100,200]){
    caption(x0-6,y(v)+4,v>0?'+'+v:String(v).replace('-','−'),'end');
    guide(x0,y(v),x(1),y(v),v===0);
  }
  if (time) {
    // Position Jan 1 ticks by elapsed days in the observation interval.
    const ms = d=>Date.parse(d+'T00:00Z');
    const start = ms(first.date), span = ms(end.date)-start;
    for(let yr=1922; yr<=1939; yr+=w>420?3:5){
      const k=(ms(yr+'-01-01')-start)/span;
      if(k<0||k>1) continue;
      guide(x(k),y0,x(k),y(-250));
      caption(x(k),h-23,yr,'middle');
    }
    if(w>320) caption(x(.45),y(0)-9,'No plates here in A2','middle');
  }else for(const k of [0,.25,.5,.75,1]){
    guide(x(k),y0,x(k),y(-250));
    caption(x(k),h-23,k,'middle');
  }
  caption(x(.5),h-4,time?'Observation year':'Fraction of one orbit','middle');
  const spots = [];
  for(const p of [...points.filter(p=>p!==selected),selected]){
    const cx=x(p.x), cy=y(p.velocity);
    spots.push({cx,cy,id:p.id});
    const group=svgNode('g',{transform:'translate('+cx+' '+cy+')','data-id':p.id,class:p.early?'early':'late'});
    group.append(svgNode('title',{},'Plate '+p.id+' · '+date(p)+' · '+speed(p.velocity)+' km/s'));
    if(p===selected) group.append(svgNode('circle',{r:10.7,class:'halo'}));
    group.append(svgNode(p.early?'circle':'path',{...(p.early?{r:5.6}:{d:'M0 -7 7 0 0 7 -7 0Z'}),class:'dot'}));
    svg.append(group);
  }
  return spots;
}

function run(plates) {
  let state=readState(location.search, plates), sample, spots;
  function select(id) {
    state.plate=id;
    render();
  }
  el('line').replaceChildren(...Object.entries(setup.lines).map(([k,v])=>new Option(v,k)));
  el('selected').replaceChildren(...plates.map(p=>new Option(p.id+' · '+date(p),p.id)));
  put('coverage',plates.length+' plates · '+plates[0].date.slice(0,4)+'–'+plates.at(-1).date.slice(0,4));
  put('min',setup.min+' d');put('max',setup.max+' d');
  Object.assign(el('slider'),{min:setup.min,max:setup.max,step:'0.00001'});
  for(const n of setup.hints){
    const b=document.createElement('button');
    b.textContent=n+' days';
    b.onclick=()=>setPeriod(n);
    el('hints').append(b);
  }
  const log=plates.map(p=>{
    const tr=document.createElement('tr');
    tr.id='plate-'+p.id;
    const th=document.createElement('th'), b=document.createElement('button');
    th.scope='row'; b.textContent=p.id; b.onclick=()=>{select(p.id);focusLab();};
    th.append(b);tr.append(th);
    for(const display of [p.date,speed(p.he),speed(p.h),'',phaseText(p.published),p.time.toFixed(3)]){
      const td=document.createElement('td');
      td.textContent=display;
      tr.append(td);
    }
    el('rows').append(tr);
    return tr;
  });
  function redraw(){spots=chart(sample,state);}
  function render(typing=false){
    sample=inspect(plates,state);
    const {points,selected:p,meanGap}=sample;
    const i=points.indexOf(p);
    put('status','');
    el('period-error').hidden=true;
    el('period').removeAttribute('aria-invalid');
    if(!typing) el('period').value=state.period.toFixed(5);
    el('slider').value=state.period;
    el('slider').setAttribute('aria-valuetext',state.period+' days');
    el('less').disabled=state.period<=setup.min;
    el('more').disabled=state.period>=setup.max;
    document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===state.view));
    el('controls').hidden=state.view!=='trial';
    el('note').hidden=state.view==='trial';
    put('note',state.view==='published'
      ?'Each plate sits at its published position in the orbit. Look for two groups of points on opposite sides of zero velocity.'
      :'The plates fall into two short observing intervals. The long gap belongs to this selection. Use the arrows to step through crowded dates.');
    el('line').value=state.line;
    el('selected').value=state.plate;
    el('prev').disabled=i===0;
    el('next').disabled=i===plates.length-1;
    put('position',(i+1)+' / '+plates.length);
    put('which','Plate '+p.id+' · '+setup.lines[state.line]);
    put('velocity',speed(p.velocity));
    put('direction',p.velocity>0?'Receding along our line of sight':p.velocity<0?'Approaching along our line of sight':'Zero radial velocity');
    el('mark').style.left=((p.velocity+250)/5)+'%';
    put('trial',phaseText(p.trial));put('paper',phaseText(p.published));
    put('time',p.time.toFixed(3));put('he',speed(p.he)+' km/s');put('h',speed(p.h)+' km/s');
    put('caution',p.id==='7302'?'Davidge flags this plate’s poor signal. Treat this reading with care.':'');
    put('active','Plate '+p.id+' · '+date(p)+' · '+speed(p.velocity)+' km/s');
    const gap=(100*meanGap).toFixed(2);
    put('result',state.view==='trial'?'Mean gap from the published phases at '+state.period+' days is '+gap+'% of a cycle.'
      :state.view==='published'?'Plate '+p.id+' has published phase '+phaseText(p.published)+'. Your '+state.period+'-day trial gives '+phaseText(p.trial)+'.'
      :date(p)+' · '+(p.time-plates[0].time).toFixed(3)+' days since the first measurement.');
    put('chart-description',setup.lines[state.line]+' radial velocities by '+(state.view==='time'?'year':'orbital phase')+
      '. Highlighted plate '+p.id+' measures '+speed(p.velocity)+' km/s. The table below lists every point.');
    el('row-link').href='#plate-'+p.id;
    el('permalink').href=query(state);
    for(let j=0;j<points.length;j++){
      log[j].cells[4].textContent=phaseText(points[j].trial);
      log[j].classList.toggle('current',i===j);
    }
    redraw();
  }
  function setPeriod(value){
    state.period=Number(Math.max(setup.min,Math.min(setup.max,value)).toFixed(5));
    render();
  }
  function focusLab(){
    el('lab').scrollIntoView({block:'start'});
    document.querySelector('[data-view][aria-pressed=true]').focus({preventScroll:true});
  }
  document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{
    state.view=b.dataset.view;render();
  });
  document.querySelectorAll('[data-demo]').forEach(b=>b.onclick=()=>{
    const options={
      march:{view:'published',plate:'7282',line:'he'},
      gas:{view:'published',plate:'7213',line:'h'},
      last:{view:'trial',plate:plates.at(-1).id,line:'he',period:setup.hints[0]},
    };
    Object.assign(state,options[b.dataset.demo]);render();focusLab();
  });
  el('slider').oninput=e=>setPeriod(Number(e.target.value));
  el('less').onclick=()=>setPeriod(state.period-setup.step);
  el('more').onclick=()=>setPeriod(state.period+setup.step);
  el('period').oninput=e=>{
    const value=periodInput(e.target.value);
    if(value===null){
      el('period-error').hidden=false; e.target.setAttribute('aria-invalid','true');
      put('period-error','Enter '+setup.min+'–'+setup.max+' days with up to five decimal places. Plot keeps '+state.period+' days.');
      return;
    }
    state.period=value;render(true);
  };
  el('period').onkeydown=e=>{
    if(e.key==='Enter'||e.key==='Escape')render();
    if(e.key==='ArrowUp'||e.key==='ArrowDown'){
      e.preventDefault();setPeriod(state.period+(e.key==='ArrowUp'?1:-1)*setup.step);
    }
  };
  el('line').onchange=e=>{state.line=e.target.value;render();};
  el('selected').onchange=e=>select(e.target.value);
  el('prev').onclick=()=>select(plates[el('selected').selectedIndex-1].id);
  el('next').onclick=()=>select(plates[el('selected').selectedIndex+1].id);
  el('reset').onclick=()=>{state=readState('',plates);render();focusLab();};
  el('copy').onclick=async()=>{
    try{await navigator.clipboard.writeText(el('permalink').href);put('status','View link copied.');}
    catch{put('status','Copy the address from “Open view”.');}
  };
  el('row-link').onclick=()=>{el('plates').open=true;};
  svg.onclick=e=>{
    const box=svg.getBoundingClientRect(), dist=q=>Math.hypot(q.cx-e.clientX+box.left,q.cy-e.clientY+box.top);
    const nearest=spots.slice().sort((a,b)=>dist(a)-dist(b))[0];
    if(dist(nearest)<17)select(nearest.id);
  };
  document.querySelectorAll('a[href="#plates"]').forEach(link=>{
    if(link!==el('row-link'))link.onclick=()=>{el('plates').open=true;};
  });
  el('lab').hidden=false;
  el('experiments').hidden=false;
  if (location.hash==='#plates')el('plates').open=true;
  render();
  new ResizeObserver(redraw).observe(svg);
  const row=log.find(r=>'#'+r.id===location.hash);
  if(row){el('plates').open=true;row.scrollIntoView();}
  else if(['#plates','#sources','#method'].includes(location.hash))el(location.hash.slice(1)).scrollIntoView();
}

fetch('./plates.csv').then(response=>{
  if(!response.ok)throw Error('Plate data unavailable');
  return response.text();
}).then(csv=>run(parsePlates(csv))).catch(error=>{
  el('warning').hidden=false;
  console.error(error);
});
