'use strict';

const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const icon = id => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
const esc = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let english = new URLSearchParams(location.search).get('lang') === 'en';
const t = (zh,en) => english ? en : zh;

// Previously shared links used anchors on the homepage.
function followLegacyLink() {
  if (document.body.dataset.page !== 'home') return;
  const name = location.hash.slice(1);
  if (name==='about') location.replace('index.html'+location.search);
  if (['research','team','publications','news','photos','contact'].includes(name)) {
    location.replace(name + '.html' + location.search);
  }
}
followLegacyLink();
window.addEventListener('hashchange',followLegacyLink);

const language = $('#language'), menu = $('#menu'), nav = $('#nav');
const pageLinks = $$('a[href]').filter(a => /^[a-z]+\.html(?:\?|$)/.test(a.getAttribute('href')));
const refreshPapers = $('#papers') ? setupPublications() : null;
const pageTitle = document.title;
const phrases = $$('[data-en]').map(el => [el,el.textContent,el.dataset.en]);
const labels = $$('[data-label]').map(el => [el,el.getAttribute('aria-label'),el.dataset.label]);
const portraitAlts = $$('[data-alt]').map(el => [el,el.alt,el.dataset.alt]);
const motion = $('#motion');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
let pausedByUser = false;
function readMotionPreference() {
  try { pausedByUser = sessionStorage.getItem('laser-paused') === '1'; } catch {}
  return !pausedByUser && !reduceMotion.matches;
}
let motionEnabled = readMotionPreference();

function setupPhoton() {
  const light = document.createElement('span');
  light.className = 'photon';
  light.setAttribute('aria-hidden','true');
  let x, y, targetX, targetY, frame, previousTime, idle;

  function hide() {
    cancelAnimationFrame(frame);
    clearTimeout(idle);
    frame = 0;
    x = undefined;
    light.classList.remove('lit');
  }
  function animate(now) {
    const dx = targetX - x, dy = targetY - y;
    const distance = Math.hypot(dx, dy);
    // Time-based easing keeps the same short lag on 60 and 120 Hz displays.
    const k = distance < .4 ? 1 : 1 - Math.exp(-Math.max(1, now - previousTime) / 48);
    previousTime = now;
    x += dx * k;
    y += dy * k;
    light.style.transform = `translate3d(${x}px,${y}px,0) rotate(${Math.atan2(dy,dx)}rad)`;
    light.style.setProperty('--tail', Math.min(1, distance / 65));
    frame = k < 1 ? requestAnimationFrame(animate) : 0;
  }
  function track(event) {
    if (!motionEnabled || event.pointerType !== 'mouse' || event.buttons ||
        event.target.closest('dialog,input,textarea,select,[contenteditable]')) {
      if (x !== undefined) hide();
      return;
    }
    targetX = Math.min(event.clientX + 13, innerWidth - 6);
    targetY = Math.min(event.clientY + 14, innerHeight - 6);
    if (x === undefined) {
      x = targetX;
      y = targetY;
      light.style.transform = `translate3d(${x}px,${y}px,0)`;
      light.style.setProperty('--tail', 0);
      if (!light.isConnected) document.body.append(light);
      light.classList.add('lit');
    }
    if (!frame) {
      previousTime = performance.now();
      frame = requestAnimationFrame(animate);
    }
    clearTimeout(idle);
    idle = setTimeout(hide,650);
  }
  document.addEventListener('pointermove',track,{passive:true});
  document.documentElement.addEventListener('pointerleave',hide);
  document.addEventListener('pointercancel',hide);
  document.addEventListener('pointerdown',hide,{passive:true});
  document.addEventListener('visibilitychange',hide);
  window.addEventListener('blur',hide);
  window.addEventListener('pagehide',hide);
  return hide;
}
const hidePhoton = setupPhoton();
function showMotionLabel() {
  if (!motion) return;
  motion.parentElement.dataset.playing = String(motionEnabled);
  motion.title = motionEnabled ? t('暂停光脉冲与鼠标跟随','Pause light pulses and cursor glow') : t('开启光脉冲与鼠标跟随','Play light pulses and cursor glow');
  motion.setAttribute('aria-label',motion.title);
}
function syncMotion() {
  motionEnabled = readMotionPreference();
  hidePhoton();
  showMotionLabel();
}
reduceMotion.addEventListener('change',syncMotion);
window.addEventListener('pageshow', event => { if (event.persisted) syncMotion(); });
if (motion) {
  motion.onclick = () => {
    motionEnabled = !motionEnabled;
    pausedByUser = !motionEnabled;
    hidePhoton();
    try {
      if (motionEnabled) sessionStorage.removeItem('laser-paused');
      else sessionStorage.setItem('laser-paused','1');
    } catch {}
    showMotionLabel();
  };
  motion.hidden = false;
}
function translate() {
  document.documentElement.lang = t('zh-CN','en');
  document.title = t(pageTitle,$('title').dataset.titleEn);
  phrases.forEach(([element,zh,en]) => element.textContent=t(zh,en));
  labels.forEach(([element,zh,en]) => element.setAttribute('aria-label',t(zh,en)));
  portraitAlts.forEach(([element,zh,en]) => element.alt=t(zh,en));
  language.querySelector('span').textContent=t('EN','中文');
  language.setAttribute('aria-label',t('Switch to English','切换至中文'));
  showMotionLabel();

  for (const link of pageLinks) {
    const [name,search]=link.getAttribute('href').split('?');
    const params=new URLSearchParams(search);
    if(english) params.set('lang','en'); else params.delete('lang');
    link.setAttribute('href',name+(params.toString()?'?'+params:''));
  }
  if(refreshPapers) refreshPapers();
}
function setMenu(open) {
  menu.setAttribute('aria-expanded',String(open));
  nav.classList.toggle('open',open);
}
menu.onclick=()=>setMenu(!nav.classList.contains('open'));
document.addEventListener('click', e=>{if(!menu.contains(e.target)) setMenu(false)});
document.addEventListener('keydown', e=>{
  if(e.key==='Escape' && nav.classList.contains('open')) {setMenu(false);menu.focus()}
});

window.addEventListener('resize',()=>{if(innerWidth>730)setMenu(false)});
language.onclick=()=>{
  english=!english;
  const url=new URL(location.href);
  if(english) url.searchParams.set('lang','en'); else url.searchParams.delete('lang');
  try { history.replaceState(null,'',url) } catch {}
  translate();
};

const dialog=$('#cite'), toast=$('#toast');
let timer;
function feedback(message){
  clearTimeout(timer);
  (dialog?.open?dialog:document.body).append(toast);
  toast.textContent=message;toast.hidden=false;
  timer=setTimeout(()=>toast.hidden=true,2200);
}
async function copyText(text) {
  let success=false;
  try { await navigator.clipboard.writeText(text); success=true; }
  catch {
    const area=document.createElement('textarea');
    area.value=text;
    (dialog?.open?dialog:document.body).append(area);
    area.select();
    try { success=document.execCommand('copy'); } catch {}
    area.remove();
  }
  feedback(success?t('已复制到剪贴板','Copied to clipboard'):t('请选中文字后手动复制','Please select the text and copy it manually.'));
}

function setupPublications() {
  const query=$('#query');
  const jump=$('#jump');
  jump.onchange=()=>location.assign(address(Number(jump.value)));
  const params=new URLSearchParams(location.search);
  const pageSize=8;
  const topics=$$('[data-filter]').map(b=>b.dataset.filter);
  let filter=topics.includes(params.get('topic'))?params.get('topic'):'all';
  let page=Math.max(1,parseInt(params.get('page'),10)||1);
  let filtered=[],citation;
  query.value=params.get('q')||'';
  // Search across all records from the initial selection. Topic filters narrow the results.
  const normalize = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[-‐‑‒–—]/g,' ').toLowerCase();
  const keywords = {
    vcsel:'面发射 垂直腔 VCSEL', vecsel:'面发射 垂直外腔 VECSEL',
    qd:'量子点 激光器 qd', quantum:'量子点 激光器 量子光源 压缩光 量子噪声 quantum light sources squeezed light qd',
    other:'其他 other'
  };
  const types = {
    article:['期刊论文','Journal'], conference:['会议论文','Conference'], preprint:['预印本','Preprint']
  };
  const index = publications.map(p=>normalize([
    p.title,p.titleZh,p.journal,p.journalZh,p.year,p.onlineYear,p.citation,...p.authors,...(p.authorsZh||[]),
    p.doi,p.cover,p.preprint,p.preprintTitle,p.url, ...types[p.type || 'article'],
    p.abstractOnly?'会议摘要 abstract':'',
    /mode.lock|comb/i.test(p.title)?'锁模 光梳 光频梳 comb':'',
    /light.emitting diode|QLED/i.test(p.title)?'发光器件 二极管 LED':'',
    /quantum.dot|QLED/i.test(p.title)?'量子点 QD':'',
    keywords[p.topic],'丁时浩 Shihao Ding'
  ].join(' ')));
  function matches(p) {
    if(filter==='all') return true;
    if(filter==='qd' && p.topic==='quantum') return true;
    if(filter==='other' && p.topic==='vecsel') return true;
    return p.topic===filter;
  }
  function countPapers() {
    const counts = {article:0,conference:0,preprint:0};
    for(const p of filtered) counts[p.type||'article']++;
    const n=filtered.length;
    $('#count').textContent=t('共 '+n+' 条',n+(n===1?' record':' records'));
    const parts = [
      counts.article && t('期刊 '+counts.article,counts.article+' journal '+(counts.article===1?'article':'articles')),
      counts.conference && t('会议 '+counts.conference,counts.conference+' conference '+(counts.conference===1?'record':'records')),
      counts.preprint && t('预印本 '+counts.preprint,counts.preprint+' preprint'+(counts.preprint===1?'':'s'))
    ].filter(Boolean);
    $('#breakdown').textContent=parts.length>1?parts.join(' · '):'';
  }
  function paperHTML(p) {
    const local = !english && !!p.titleZh;
    const title=local?p.titleZh:p.title;
    const authors=(local?p.authorsZh:p.authors).map(a=>/^(Shi-?hao Ding|丁时浩)$/.test(a)?'<strong>'+esc(a)+'</strong>':esc(a)).join(local?'、':', ');
    const journal=local?p.journalZh:p.journal;
    const url=esc(p.url || 'https://doi.org/'+encodeURI(p.doi));
    const link=p.type==='preprint'?'arXiv':p.doi?'DOI':p.abstractOnly?t('摘要','Abstract'):'HAL';
    const label=p.abstractOnly?t('会议摘要','Abstract'):t(...types[p.type||'article']);
    let extra='';
    if (p.onlineYear) extra=' · '+t(p.onlineYear+' 年在线发表','Online '+p.onlineYear);
    if (p.cover) extra=' · <a href="https://doi.org/'+esc(p.cover)+'" target="_blank" rel="noopener">'+t('期刊封面','Journal cover')+'</a>';
    if (p.preprint) extra=' · <a href="https://arxiv.org/abs/'+esc(p.preprint)+'" target="_blank" rel="noopener">arXiv:'+esc(p.preprint)+'</a>';
    return '<article class="paper"><div class="paper-date"><time>'+p.year+'</time><small>'+label+'</small></div>'+
      '<div lang="'+(local?'zh-CN':'en')+'"><h2><a href="'+url+'" rel="noopener" target="_blank">'+esc(title)+'</a></h2>'+
      '<p class="authors">'+authors+'</p><p class="journal"><em>'+esc(journal)+'</em>'+
      (p.citation?' '+esc(p.citation):'')+' ('+p.year+')'+extra+'</p></div>'+
      '<div class="paper-actions"><a href="'+url+'" rel="noopener" target="_blank" aria-label="'+link+' '+esc(p.doi||title)+'">'+link+' '+icon('out')+'</a>'+
      '<button data-bib="'+publications.indexOf(p)+'" aria-label="'+t('引用 ','Cite ')+esc(title)+'">'+icon('doc')+' BibTeX</button></div></article>';
  }

  function address(n) {
    const search=new URLSearchParams();
    if(filter!=='all') search.set('topic',filter);
    if(query.value.trim()) search.set('q',query.value.trim());
    if(n>1) search.set('page',n);
    if(english) search.set('lang','en');
    return 'publications.html'+(search.toString()?'?'+search:'');
  }
  function updatePager(last) {
    const pager=$('#pagination');
    jump.hidden=pager.hidden=last<=1;
    jump.replaceChildren();
    if(pager.hidden) {pager.replaceChildren();return}
    for(let n=1;n<=last;n++) {
      jump.add(new Option(t('第 '+n+' / '+last+' 页','Page '+n+' / '+last),n,false,n===page));
    }
    const link=(n,label,kind='')=>'<a href="'+esc(address(n))+'" class="'+kind+'"'+
      (page===n?' aria-current="page"':'')+' aria-label="'+t('第 '+n+' 页','Page '+n)+'">'+label+'</a>';
    const items=[];
    if(page>1) items.push(link(page-1,icon('arrow'),'prev'));
    for(let n=1;n<=last;n++) {
      if(last>6 && n!==1 && n!==last && Math.abs(page-n)>1) {
        if(n===2||n===last-1) items.push('<span>…</span>');
      } else items.push(link(n,n));
    }
    if(page<last) items.push(link(page+1,icon('arrow'),'next'));
    pager.innerHTML=items.join('');
  }
  function showPapers() {
    query.placeholder=t('搜索题名、作者、期刊或年份','Title, author, journal or year');
    const terms=normalize(query.value.trim()).split(/\s+/);
    filtered=publications.filter((p,i)=>matches(p) && terms.every(term=>index[i].includes(term)));
    $$('.filters button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.filter===filter)));
    countPapers();
    $('#export').hidden=filtered.length===0;
    const last=Math.max(1,Math.ceil(filtered.length/pageSize));
    page=Math.min(page,last);
    const first=(page-1)*pageSize;
    $('#papers').innerHTML=filtered.slice(first,first+pageSize).map(paperHTML).join('') ||
      '<p class="empty">'+t('未找到匹配论文。','No matching papers.')+'<button class="link" id="reset">'+t('清除筛选','Clear filters')+'</button></p>';
    updatePager(last);
  }
  function selectFilter(value,resetSearch=false) {
    filter=value;
    page=1;
    if(resetSearch) query.value='';
    showPapers();
    try { history.replaceState(null,'',address(page)) } catch {}
  }
  $$('[data-filter]').forEach(b=>b.onclick=()=>selectFilter(b.dataset.filter));
  query.addEventListener('input',()=>selectFilter(filter));
  function citationKey(p) {
    const id=p.doi?.split('/').pop() || (p.abstractOnly?'LPHYS':p.url.split('/').pop());
    return normalize(p.authors[0].split(' ').at(-1)+p.year+id).replace(/[^a-z0-9]/g,'');
  }
  function makeBib(p) {
    const type=({conference:'inproceedings',preprint:'misc'})[p.type] || 'article';
    const safe=s=>String(s).replaceAll('₂','2').replaceAll('‐','-').replace(/[%&#_$]/g,m=>'\\'+m);
    const fields={title:'{'+safe(p.title)+'}',author:safe(p.authors.join(' and ')),year:p.year};
    if(type==='misc'){
      Object.assign(fields,{archivePrefix:'arXiv',eprint:p.citation,primaryClass:'physics.optics'});
    }else{
      fields[type==='article'?'journal':'booktitle']=safe(p.journal);
      const parts=p.citation.match(/^(?:Proc\. SPIE )?(\d+)(?:\(([^)]+)\))?,\s*(.+)$/);
      if(parts){
        fields.volume=parts[1];
        if(parts[2] && type==='inproceedings') fields.note='Issue '+parts[2];
        else if(parts[2]) fields.number=parts[2];
      }
      const pages=parts?parts[3]:p.citation;
      if(pages) fields.pages=pages.replace(/–/g,'--');
      if (p.abstractOnly) fields.note='Conference abstract';
      if (p.preprint) Object.assign(fields,{archivePrefix:'arXiv',eprint:p.preprint});
    }
    if(p.doi) fields.doi=p.doi;
    if(p.url) fields.url=p.url;
    return '@'+type+'{'+citationKey(p)+',\n'+Object.entries(fields).map(([k,v])=>'  '+k+' = {'+v+'}').join(',\n')+'\n}';
  }
  function download(papers) {
    const blob=new Blob([papers.map(makeBib).join('\n\n')+'\n'],{type:'application/x-bibtex;charset=utf-8'});
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob);
    a.download='shihao-ding-'+(papers.length===1?citationKey(papers[0]):filter)+'.bib';
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),1500);
  }
  $('#papers').onclick=e=>{
    const btn=e.target.closest('[data-bib]');
    if(btn){
      citation=publications[Number(btn.dataset.bib)];
      $('#bib').textContent=makeBib(citation);
      dialog.showModal();
    }
    if(e.target.closest('#reset'))selectFilter('all',true);
  };
  $('#copy-bib').onclick=()=>copyText(makeBib(citation));
  $('#save-bib').onclick=()=>download([citation]);
  $('#export').onclick=()=>download(filtered);
  return showPapers;
}

const viewer=$('#viewer');
const figures={
  device:{doi:'10.1063/5.0320935',ref:'S. Ding et al.',part:'Fig. 1(a)',panel:'structure',
    zh:'耦合腔 VCSEL 的结构与显微照片', en:'Coupled-mesa VCSEL structure and micrographs'},
  comb:{panel:'comb',
    zh:'量子点锁模激光器的光梳谱',en:'Optical frequency comb of a mode-locked quantum dot laser'},
  quantum:{zh:'载流子自旋选择与偏振压缩光发射',en:'Carrier spin selection and polarized squeezed light emission'}
};
$$('#research .art[data-figure]').forEach(button=>button.onclick=()=>{
  const key=button.dataset.figure;
  const fig=figures[key];
  const image=button.querySelector('img');
  $('#figure-title').textContent=t(fig.zh,fig.en);
  $('#panel').className=fig.panel||key;
  $('#panel img').src=image.src;
  $('#panel img').alt=image.alt;
  $('#source').hidden=!fig.doi;
  $('#viewer .credit').hidden=!fig.doi;
  if(fig.doi){
    const paper=publications.find(p=>p.doi===fig.doi);
    $('#source').href='https://doi.org/'+fig.doi;
    $('#source span').textContent=fig.ref+', '+(paper?paper.journal+' '+paper.citation+' ('+paper.year+')':fig.doi)+', '+fig.part;
  }
  viewer.showModal();
  viewer.scrollTop=0;
});
const gallery=$('#gallery-view');
if(gallery) {
  const shots=$$('.gallery figure');
  const albums=$$('[data-album]');
  let selected=shots, current=0;
  for(const button of albums) button.onclick=()=>{
    albums.forEach(b=>b.setAttribute('aria-pressed',String(button===b)));
    selected=shots.filter(figure=>button.dataset.album==='all'||figure.dataset.group===button.dataset.album);
    shots.forEach(figure=>figure.hidden=!selected.includes(figure));
  };
  function present(n){
    current=(n+selected.length)%selected.length;
    const figure=selected[current];
    $('#gallery-title').textContent=figure.querySelector('.shot-title').textContent;
    const image=figure.querySelector('.shot').cloneNode(true);
    image.querySelectorAll('img').forEach(i=>i.loading='eager');
    $('.enlarged').replaceChildren(image);
    const details=figure.querySelector('figcaption').cloneNode(true);
    details.querySelector('.photo-note').hidden=false;
    $('.photo-details').replaceChildren(...details.childNodes);
    $('.photo-controls').hidden=selected.length<2;
    $('#photo-count').textContent=(current+1)+' / '+selected.length;
  }
  for(const shot of shots) shot.querySelector('button').onclick=()=>{
    present(selected.indexOf(shot));
    gallery.showModal();
  };
  $('#prev').onclick=()=>present(current-1);
  $('#next').onclick=()=>present(current+1);
  gallery.addEventListener('keydown',event=>{
    if(event.key==='ArrowRight') present(current+1);
    if(event.key==='ArrowLeft') present(current-1);
  });
}
for(const box of [dialog,viewer,gallery].filter(Boolean)){
  box.querySelector('.dismiss').onclick=()=>box.close();
  box.onclick=e=>{
    if(e.target!==box)return;
    const r=box.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close();
  };
}
const copyMail=$('#copy-mail');
if(copyMail) copyMail.onclick=()=>copyText($('.address a').textContent);
$('#year').textContent=new Date().getFullYear();
translate();
