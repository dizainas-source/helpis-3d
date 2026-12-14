// The demo shares V5's model, animation tracks, shaders and fallback video.
versions.push({
 ...versions.find(v=>v.id==='v5'),
 id:'v6',
 name:"Demo",
 palette:'agent',
 rearView:false,
 agent:true
});

function createSiteAgent(){
 const panel=$('agent'), nav=$('sections');
 const feedback=$('feedback'), examples=$('examples');
 const actions=Object.fromEntries([...examples.children].map(b=>[b.dataset.action,b]));
 const preview=$('preview'),site=$('sampleSite'),title=$('agentTitle');
 const photos=$('scenery').querySelectorAll('img');
 const content={
  home:['Kalnų takais','Atrask tylius ežerus, kalnų pievas ir takus, kuriais norisi eiti lėtai.'],
  about:['Apie mus','Atrenkame vaizdingus kalnų maršrutus mėgstantiems keliauti savarankiškai.'],
  contacts:['Kontaktai','Pavyzdinis el. paštas – labas@keliones.example']
 };
 const colors=['green','blue','sand','violet','red'];
 let photo=0,color='green',button=false;
 let page='home',scale=100,saved=null,settle,execute;

 function display(on){
  panel.hidden=preview.hidden=!on;
  $('ribbons').toggleAttribute('hidden',!on);
  document.querySelector('main > footer').hidden=on;
  $('theme').hidden=videoMode&&!on;
  if(on){
   if(!$('ribbons').childElementCount)drawWaves($('ribbons'));
   for(const img of photos)if(!img.hasAttribute('src'))img.src='versions/demo/'+img.dataset.photo+'.jpg';
   refresh();
  }else if(saved){
   clearTimeout(settle);clearTimeout(execute);delete preview.dataset.work;
   feedback.textContent='';
  }
 }
 // Restore the viewer's selected pose and diameter when leaving the demo.
 function sync(){
  if(version.agent){
   if(!saved)saved={chosen,paused,size,custom};
   manual=drag=null;
   paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
   Helpis.setState('idle');
  }else if(saved){
   ({size,custom,paused}=saved);
   setMode(saved.chosen);
   saved=null;
   showState();
  }
 }
 function diameter(){
  return Math.round(Math.min(330,stage.clientWidth*.66,stage.clientHeight*.76));
 }
 function refresh(){
  $('demoSize').setAttribute('aria-pressed',String(scale>100));
  site.style.setProperty('--size',scale/100);
  site.dataset.color=color;
  photos.forEach((img,i)=>img.hidden=i!==photo);
  for(const button of nav.children){
   if(button.dataset.page===page)button.setAttribute('aria-current','page');
   else button.removeAttribute('aria-current');
  }
  $('siteTitle').textContent=content[page][0];
  $('siteText').textContent=content[page][1];
  $('sampleButton').hidden=!button;
  $('sampleButton').querySelector('span').textContent=page==='home'?'Sužinoti daugiau':page==='about'?'Susisiekti':'Į pradžią';
  actions.button.querySelector('span').textContent=button?'Pašalink mygtuką':'Pridėk mygtuką';
  actions.button.querySelector('path').setAttribute('d',button?'M4 12h16':'M4 12h16M12 4v16');
  title.textContent='Ką pakeisti?';
 }
 function finish(message){
  clearTimeout(execute);clearTimeout(settle);
  delete preview.dataset.work;
  refresh();
  title.textContent='Atlikta!';
  feedback.textContent=message;
  Helpis.setState('happy');
  settle=setTimeout(()=>{
   title.textContent='Ką pakeisti?';
   feedback.textContent='';
   Helpis.setState('idle');
  },2400);
 }
 function edit(action){
  clearTimeout(settle);clearTimeout(execute);
  title.textContent='Dirbu…';
  feedback.textContent='';
  preview.dataset.work=action;
  Helpis.setState('thinking');
  execute=setTimeout(()=>{
   if(action==='photo'){
    photo=1-photo;
    finish('Pakeičiau pagrindinę nuotrauką.');
   }else if(action==='color'){
    color=colors[(colors.indexOf(color)+1)%colors.length];
    finish('Pakeičiau svetainės spalvą.');
   }else if(action==='button'){
    button=!button;
    finish(button?'Pridėjau mygtuką.':'Pašalinau mygtuką.');
   }
  },850);
 }
 function showPage(id){
  page=id;
  finish('Atverta skiltis „'+nav.querySelector('[data-page="'+page+'"]').textContent+'“.');
 }
 for(const item of nav.children)item.onclick=()=>showPage(item.dataset.page);
 for(const item of examples.children)item.onclick=()=>edit(item.dataset.action);
 $('restartDemo').onclick=()=>{
  page='home';color='green';photo=0;button=false;scale=100;
  finish('Atkūriau pradinę svetainę.');
 };
 $('sampleButton').onclick=()=>showPage(page==='home'?'about':page==='about'?'contacts':'home');
 $('demoSize').onclick=()=>{
  scale=scale===100?120:100;
  finish(scale>100?'Padidinau tekstą.':'Atkūriau teksto dydį.');
 };
 return {display,sync,diameter};
}

// Layer the wave lines behind the actual V5 canvas, with quieter tones near the face.
function drawWaves(svg){
 const ns='http://www.w3.org/2000/svg';
 function el(parent,tag,attributes){
  const item=document.createElementNS(ns,tag);
  for(const [key,value] of Object.entries(attributes))item.setAttribute(key,value);
  parent.append(item);
  return item;
 }
 const defs=el(svg,'defs',{});
 const fade=el(defs,'linearGradient',{id:'waveFill',x1:'0%',x2:'0%',y1:'0%',y2:'100%'});
 for(const [offset,color,opacity] of [[0,'--foam',.85],[.16,'--aqua',.35],[.5,'--wave',.15],[1,'--wave',0]]){
  el(fade,'stop',{offset,'stop-color':'var('+color+')','stop-opacity':opacity});
 }
 const path=t=>'M-40 '+(94+135*t)+' C250 '+(16+265*t)+' 350 '+(330-160*t)+' 694 207 S1140 '+(26+245*t)+' 1480 '+(119+111*t);
 for(const side of [0,1]){
  const group=el(svg,'g',side?{transform:'translate(1440 380) scale(-1 -1)',opacity:.52}:{});
  el(group,'path',{d:path(0)+' L1480 360 H-40 Z',fill:'url(#waveFill)',opacity:.56});
  for(let i=0;i<36;i++){
   el(group,'path',{d:path(i/35),stroke:i<16?'var(--foam)':'var(--lineColor)','stroke-width':i===0?2:1,opacity:i<16?.75-.032*i:.16-.006*(i-16),fill:'none'});
  }
 }
}