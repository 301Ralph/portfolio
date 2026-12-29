'use strict';
const $ = (selector, root=document) => root.querySelector(selector);
const all = (selector, root=document) => Array.from(root.querySelectorAll(selector));
const narrow = matchMedia('(max-width: 780px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const nav = $('#nav-links');
const menu = $('#mobile-menu-btn');
const navbar = $('#navbar');
const tabs = all('.choices a');
const panels = all('.panels article');
const videos = all('video');
const modal = $('#project-modal');
const chat = $('#chatbot-window');
const sections = all('main > section');

function toggleMenu(open) {
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  $('path',menu).setAttribute('d',open ? 'M5 5 19 19M5 19 19 5' : 'M3 7h18M3 16h18');
}
menu.onclick = () => toggleMenu(menu.getAttribute('aria-expanded')!=='true');
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) toggleMenu(false);
});
document.addEventListener('focusin',e => {
  if (!nav.contains(e.target) && !menu.contains(e.target)) toggleMenu(false);
});
document.addEventListener('keydown',e => {
  if (e.key==='Escape' && menu.getAttribute('aria-expanded')==='true') {
    toggleMenu(false);
    menu.focus();
  }
});
matchMedia('(max-width:940px)').addEventListener('change',()=>toggleMenu(false));
function markActive() {
  const section = sections.findLast(el=>el.getBoundingClientRect().top < navbar.offsetHeight + innerHeight*.22);
  const id = section?.id==='other-projects' ? 'projects' : section?.id;
  for (const a of all('a',nav)) {
    if (a.hash==='#'+id) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  }
}
addEventListener('scroll',markActive,{passive:true});
addEventListener('resize',markActive);
markActive();
if ('IntersectionObserver' in window && !reduced.matches) {
  const observer = new IntersectionObserver(entries=>{
    for (const {target,isIntersecting} of entries) {
      if (!isIntersecting) continue;
      if (!target.matches(':target') && !target.contains(document.activeElement)) target.classList.add('reveal');
      observer.unobserve(target);
    }
  });
  sections.slice(1).forEach(section=>observer.observe(section));
}

// Each preview has one video instance shared between its card and case study.
for (const video of videos) {
  const wrap = video.parentElement;
  const button = $('.watch',wrap);
  const fallback = $('.fallback',wrap);
  video.controls=false;
  button.hidden=false;
  const reset = () => {
    video.controls=false;
    button.hidden=false;
  };
  button.onclick=async () => {
    button.hidden=true;
    video.controls=true;
    video.focus({preventScroll:true});
    try {await video.play()} catch { /* Native playback controls remain available. */ }
  };
  video.onplay=()=>videos.forEach(other=>{if(other!==video)other.pause()});
  video.onended=()=>{video.currentTime=0;reset()};
  video.onerror=()=>{button.hidden=true;fallback.hidden=false;video.controls=false};
}

function selectWork(id, scroll=false) {
  const selected = panels.find(p=>p.id===id);
  if (!selected) return;
  panels.forEach(p=>{
    p.hidden=p!==selected;
    if (p.hidden) $('video',p)?.pause();
  });
  tabs.forEach(tab=>{
    if(tab.hash==='#'+id) tab.setAttribute('aria-current','true');
    else tab.removeAttribute('aria-current');
  });
  if (scroll) {
    const target=narrow.matches ? selected : $('#other-projects');
    target.scrollIntoView({block:'start'});
  }
}
document.body.classList.add('enhanced');
selectWork('waterhaus');
const fromHash=()=>selectWork(location.hash.slice(1),true);
fromHash();
addEventListener('hashchange',fromHash);
tabs.forEach(tab=>{
  tab.addEventListener('click',event=>{
    if(event.ctrlKey||event.shiftKey||event.metaKey||event.altKey)return;
    event.preventDefault();
    if(location.hash!==tab.hash) history.pushState(null,'',tab.hash);
    selectWork(tab.hash.slice(1),true);
  });
});
const months = ['January','March','May','July'];
const measurements = all('#measurements button');
measurements.forEach((button,i)=>{
  button.onclick=()=>{
    measurements.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    $('#reading').value=months[i]+' · '+button.dataset.height+' cm';
  };
});

const studies={
  filepop:[
    'Frontend developer · React, TypeScript, Vite, FFmpeg.wasm, PDF.js and pdf-lib',
    'Converting a video or merging PDFs often means uploading a private file to a website. I wanted a single workspace that could handle these jobs locally.',
    'I moved media processing into a Web Worker so the interface stays responsive during conversion. I used PDF.js for page previews and pdf-lib to assemble selected pages.',
    'A user can drop in a file, see compatible tools, preview the result and download it. The recent files list clears on reload. Direct links are fetched separately when the user chooses that option.'
  ],
  waterhaus:[
    'Full-stack developer · PHP, MySQL, Bootstrap and JavaScript',
    'A customer wants to schedule water refills, while staff need to see what to prepare, when to dispatch it and which orders have been paid.',
    'I built separate customer and staff workflows around shared order records. Role-based access limits who can update inventory, handle payments and dispatch orders.',
    'Customers can arrange recurring deliveries and follow an order’s status. The staff dashboard brings order processing, stock and reporting together. The video shows the storefront with sample products and prices.'
  ],
  visitors:[
    'Backend developer · PHP, MySQL, HTML, CSS and JavaScript',
    'Casa Hacienda de Tejeros needed a way to replace paper sign-ins with records staff could retrieve and maintain.',
    'I worked on server-side input validation and the database operations for creating, reading, updating and removing visitor entries. I also diagnosed issues reported during day-to-day use.',
    'The form captures the visitor’s details and purpose of visit. Staff can work with a structured log. The video uses a fictional name and stops before photo capture or submission.'
  ],
  'little-steps':[
    'Team lead and full-stack developer · PHP, MySQL, HTML, CSS and JavaScript',
    'A single height entry tells only part of a child’s growth story. The team needed a way to store repeat measurements and retrieve earlier entries.',
    'I led the team, designed the database structure and built the PHP routines for adding, retrieving, correcting and removing records.',
    'Little Steps brings a child’s growth entries together over time. The interactive example here uses fictional measurements to explain the idea and was created specifically for this portfolio.'
  ]
};
let restoreMedia;
all('[data-study]').forEach(button=>{
  button.onclick=()=>{
    const id=button.dataset.study;
    const source=document.getElementById(id);
    const [role,...paragraphs]=studies[id];
    $('#modal-project-title').textContent=$('h3',source).textContent;
    $('#responsibility').textContent=role;
    $('#study').replaceChildren();
    paragraphs.forEach((text,i)=>{
      const title=document.createElement('h3');
      title.textContent=['The problem','What I built','How it works'][i];
      const p=document.createElement('p');
      p.textContent=text;
      $('#study').append(title,p);
    });
    for (const [selector,match] of [['#modal-live-link','a[href^="https://filepop-"]'],['#modal-github-link','a[href^="https://github.com/"]']]) {
      const anchor=$(selector);
      const link=$(match,source);
      anchor.hidden=!link;
      if(link) anchor.href=link.href;
      else anchor.removeAttribute('href');
    }
    const media=$('.movie, #sample',source);
    const space=document.createElement('div');
    space.style.height=media.offsetHeight+'px';
    media.before(space);
    videos.forEach(v=>v.pause());
    $('#modal-image-container').append(media);
    restoreMedia=()=>{
      $('video',media)?.pause();
      space.replaceWith(media);
      button.focus({preventScroll:true});
    };
    button.focus({preventScroll:true});
    modal.showModal();
    $('.scroll',modal).scrollTop=0;
  };
});
modal.onclose=()=>{restoreMedia?.();restoreMedia=null};
for(const dialog of [modal,chat]) {
  $('.close',dialog).onclick=()=>dialog.close();
  dialog.onclick=e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  };
}
const log=$('#chat-messages');
const question=$('#chat-input');
$('#chatbot-button').onclick=()=>{
  videos.forEach(v=>v.pause());
  chat.showModal();
  question.focus();
};
function addLine(text, who) {
  const item=document.createElement('p');
  item.textContent=text;
  item.className=who;
  log.append(item);
  log.scrollTop=log.scrollHeight;
  return item;
}
const quickAnswers={
  Projects:'Ralph built Filepop and De Chavez Waterhaus, led the Little Steps team and worked on Visitor’s Log. Start with Featured Projects to try the demos.',
  Skills:'Ralph works with React, TypeScript, PHP, Laravel, MySQL and browser media tools. See Tech Stack for more.',
  Experience:'Ralph worked at Astro Robotics as a Robot Operator and at Casa Hacienda de Tejeros as an IT intern.',
  Contact:'Use the form in Let’s talk to reach Ralph, or connect with him on LinkedIn.'
};
let busy=false;
async function ask(text) {
  if(!text||busy)return;
  busy=true;
  const controls=all('#questions button, #chat-send');
  controls.forEach(c=>c.disabled=true);
  addLine(text,'visitor');
  const answer=addLine('Looking that up…','reply');
  try {
    const res=await fetch('/api/assistant',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({message:text}),signal:AbortSignal.timeout(9000)
    });
    if(!res.ok)throw Error();
    const result=await res.json();
    if(!result.reply)throw Error();
    answer.textContent=result.reply;
  } catch {
    answer.textContent=Object.hasOwn(quickAnswers,text)?quickAnswers[text]:'Chat is unavailable. Try a suggested question or use the contact form.';
  } finally {
    busy=false;
    controls.forEach(c=>c.disabled=false);
    log.scrollTop=log.scrollHeight;
  }
}
all('#questions button').forEach(b=>b.onclick=()=>{question.focus();ask(b.textContent)});
$('#chat-form').onsubmit=e=>{
  e.preventDefault();
  if(busy)return;
  const text=question.value.trim();
  question.value='';
  question.focus();
  ask(text);
};

const form=$('#contact-form');
const fields=all('[required]',form);
const errors=$('#errors');
const statusLine=$('#form-status');
const intro=statusLine.textContent;
const send=$('#send');
const labels={name:'Enter your name.',email:'Enter a valid email address.',message:'Write a message.'};
form.noValidate=true;
function validate() {
  errors.replaceChildren();
  for(const f of fields) {
    const valid=f.value.trim() && f.validity.valid && (f.type!=='email'||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value));
    const note=labels[f.id];
    $('#'+f.id+'-error').textContent=valid?'':note;
    f.setAttribute('aria-invalid',String(!valid));
    if(valid) continue;
    const link=document.createElement('a');
    link.href='#'+f.id;
    link.textContent=note;
    errors.append(link);
  }
  errors.hidden=!errors.childElementCount;
  if(!errors.hidden) {
    errors.prepend('Please check the following fields.');
    errors.focus();
  }
  return errors.hidden;
}
form.oninput=e=>{
  const field=e.target;
  $('#char-count').textContent=$('#message').value.length+' / 1500';
  if(field.matches('[required]')){
    field.removeAttribute('aria-invalid');
    $('#'+field.id+'-error').textContent='';
    $('a[href="#'+field.id+'"]',errors)?.remove();
    if(!errors.childElementCount)errors.hidden=true;
  }
  if(!send.disabled)statusLine.textContent=intro;
};
async function copy(text,output,ok) {
  try {
    await navigator.clipboard.writeText(text);
    output.textContent=ok;
  } catch {
    output.textContent='Select this text to copy it manually. '+text;
  }
}
$('#copy-message').onclick=()=>{
  const values=fields.map(field=>field.value.trim()).filter(Boolean);
  if(values.length)copy(values.join('\n'),statusLine,'Message copied. You can paste it into a LinkedIn message.');
  else {$('#message').focus();statusLine.textContent='Write a message to copy first.'}
};
form.onsubmit=async event=>{
  event.preventDefault();
  if(send.disabled||!validate()||form.elements._honey.value)return;
  const data=Object.fromEntries(new FormData(form));
  fields.forEach(f=>f.readOnly=true);
  send.disabled=true;
  form.setAttribute('aria-busy','true');
  statusLine.textContent='Sending your message…';
  const revealStatus=()=>{
    const rect=send.getBoundingClientRect();
    if(rect.top>0&&rect.top<innerHeight&&statusLine.getBoundingClientRect().bottom>innerHeight){
      statusLine.scrollIntoView({block:'nearest'});
    }
  };
  revealStatus();
  const progress=setTimeout(()=>{
    statusLine.textContent='Still sending. You can copy your message while you wait.';
    revealStatus();
  },9000);
  let problem='Delivery could not be confirmed.';
  try {
    const res=await fetch(form.action,{
      method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},
      body:JSON.stringify(data),signal:AbortSignal.timeout(22000)
    });
    if(res.status===429)problem=Number(res.headers.get('Retry-After'))<=10
      ?'Please wait ten seconds before trying again.'
      :'Please wait a few minutes before trying again.';
    if(res.status===400)problem='Check your details and use no more than three links.';
    if(!res.ok||(await res.json()).success!==true)throw Error();
    form.reset();
    $('#char-count').textContent='0 / 1500';
    statusLine.textContent='Thanks! Your message was submitted.';
  } catch {
    statusLine.textContent=problem+' Your message is still here. ';
    const fallback=document.createElement('a');
    fallback.href=$('#contact a[href*="linkedin.com"]').href;
    fallback.target='_blank';
    fallback.rel='noopener noreferrer';
    fallback.textContent='Contact Ralph on LinkedIn';
    statusLine.append(fallback);
  } finally {
    clearTimeout(progress);
    fields.forEach(f=>f.readOnly=false);
    send.disabled=false;
    form.removeAttribute('aria-busy');
    revealStatus();
  }
};
