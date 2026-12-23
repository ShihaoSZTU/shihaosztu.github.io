'use strict';

const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const icon = id => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
const esc = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let english = new URLSearchParams(location.search).get('lang') === 'en';
const t = (zh,en) => english ? en : zh;
let filter = 'all', visible = 8, filtered = [], citation;
const language = $('#language'), menu = $('#menu'), nav = $('#nav'), query = $('#query');
const pageTitle = document.title;
const phrases = $$('[data-en]').map(el => [el,el.textContent,el.dataset.en]);
const labels = $$('[data-label]').map(el => [el,el.getAttribute('aria-label'),el.dataset.label]);
const portraitAlts = $$('[data-alt]').map(el => [el,el.alt,el.dataset.alt]);
function translate() {
  document.documentElement.lang = t('zh-CN','en');
  document.title = t(pageTitle,'Shihao Ding | Semiconductor Lasers and Quantum Optics | SZTU');
  phrases.forEach(([element,zh,en]) => element.textContent=t(zh,en));
  labels.forEach(([element,zh,en]) => element.setAttribute('aria-label',t(zh,en)));
  portraitAlts.forEach(([element,zh,en]) => element.alt=t(zh,en));
  language.querySelector('span').textContent=t('EN','中文');
  language.setAttribute('aria-label',t('Switch to English','切换至中文'));
  query.placeholder=t('搜索题名、作者、期刊或年份','Title, author, journal or year');
  showPapers();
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
const anchors = $$('nav a');
const sections = anchors.map(link => $(link.hash));
function currentSection() {
  if(window.innerHeight+window.scrollY >= document.documentElement.scrollHeight - 3) return sections.length-1;
  return Math.max(0,sections.findLastIndex(section=>section.getBoundingClientRect().top<=$('header').offsetHeight+90));
}
let current = -1;
function highlightNav() {
  const index=currentSection();
  if(index===current) return;
  current=index;
  anchors.forEach((a,i)=>i===index ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'));
}
window.addEventListener('scroll',highlightNav,{passive:true});
window.addEventListener('resize',()=>{if(innerWidth>850)setMenu(false);highlightNav()});
window.addEventListener('load',highlightNav);
language.onclick=()=>{
  const section=sections[currentSection()];
  const offset=section.getBoundingClientRect().top;
  english=!english;
  const url=new URL(location.href);
  if(english) url.searchParams.set('lang','en'); else url.searchParams.delete('lang');
  try { history.replaceState(null,'',url) } catch {}
  translate();
  window.scrollBy({top:section.getBoundingClientRect().top-offset,behavior:'instant'});
  highlightNav();
};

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
    '<div lang="'+(local?'zh-CN':'en')+'"><h3><a href="'+url+'" rel="noopener" target="_blank">'+esc(title)+'</a></h3>'+
    '<p class="authors">'+authors+'</p><p class="journal"><em>'+esc(journal)+'</em>'+
    (p.citation?' '+esc(p.citation):'')+' ('+p.year+')'+extra+'</p></div>'+
    '<div class="paper-actions"><a href="'+url+'" rel="noopener" target="_blank" aria-label="'+link+' '+esc(p.doi||title)+'">'+link+' '+icon('out')+'</a>'+
    '<button data-bib="'+publications.indexOf(p)+'" aria-label="'+t('引用 ','Cite ')+esc(title)+'">'+icon('doc')+' BibTeX</button></div></article>';
}
function showPapers() {
  const terms=normalize(query.value.trim()).split(/\s+/);
  filtered=publications.filter((p,i)=>matches(p) && terms.every(term=>index[i].includes(term)));
  $$('.filters button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.filter===filter)));
  countPapers();
  $('#export').hidden=filtered.length===0;
  $('#papers').innerHTML=filtered.slice(0,visible).map(paperHTML).join('') ||
    '<p class="empty">'+t('未找到匹配论文。','No matching papers.')+'<button class="link" id="reset">'+t('清除筛选','Clear filters')+'</button></p>';
  const more=$('#more');
  more.hidden=filtered.length<=visible;
  more.innerHTML=t('展开全部 '+filtered.length+' 条','Show all '+filtered.length+' records')+icon('down');
}
function selectFilter(value,resetSearch=false) {
  filter=value;
  visible=8;
  if(resetSearch)query.value='';
  showPapers();
}
$$('[data-filter]').forEach(b=>b.onclick=()=>selectFilter(b.dataset.filter));
$$('[data-topic]').forEach(a=>a.onclick=()=>selectFilter(a.dataset.topic,true));
$('#all-link').onclick=()=>selectFilter('all',true);
query.addEventListener('input',()=>selectFilter(filter));
$('#more').onclick=()=>{
  const old=visible;
  visible=filtered.length;
  showPapers();
  $$('.paper h3 a')[old]?.focus({preventScroll:true});
};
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
const dialog=$('#cite'), toast=$('#toast');
let timer;
function feedback(message){
  clearTimeout(timer);
  (dialog.open?dialog:document.body).append(toast);
  toast.textContent=message;toast.hidden=false;
  timer=setTimeout(()=>toast.hidden=true,2200);
}
async function copyText(text) {
  let success=false;
  try { await navigator.clipboard.writeText(text); success=true; }
  catch {
    const area=document.createElement('textarea');
    area.value=text;
    (dialog.open?dialog:document.body).append(area);
    area.select();
    try { success=document.execCommand('copy'); } catch {}
    area.remove();
  }
  feedback(success?t('已复制到剪贴板','Copied to clipboard'):t('请选中文字后手动复制','Please select the text and copy it manually.'));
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
const viewer=$('#viewer');
const figures={
  device:{doi:'10.1063/5.0320935',ref:'S. Ding et al.',part:'Fig. 1(a)',panel:'structure',
    zh:'耦合腔 VCSEL 的结构与显微照片', en:'Coupled-mesa VCSEL structure and micrographs'},
  array:{zh:'锁模激光器芯片',en:'Mode-locked laser chip'},
  comb:{doi:'10.1364/OL.532012',ref:'W. Wang, S. Ding et al.',part:'Fig. 1(e)',panel:'comb',
    zh:'量子点锁模激光器的光梳谱',en:'Optical frequency comb of a mode-locked quantum dot laser'},
  quantum:{zh:'载流子自旋选择与偏振压缩光发射',en:'Carrier spin selection and polarized squeezed light emission'}
};
$$('[data-figure]').forEach(button=>button.onclick=()=>{
  const key=button.dataset.figure;
  const fig=figures[key];
  const image=key==='device'?$('.art .structure img'):button.querySelector('img');
  $('#figure-title').textContent=t(fig.zh,fig.en);
  $('#panel').className=fig.panel||key;
  $('#panel img').src=image.src;
  $('#panel img').alt=image.alt;
  $('#photo-credit').hidden=key!=='array';
  $('#source').hidden=!fig.doi;
  $('#viewer .credit').hidden=key==='quantum';
  if(fig.doi){
    const paper=publications.find(p=>p.doi===fig.doi);
    $('#source').href='https://doi.org/'+fig.doi;
    $('#source span').textContent=fig.ref+', '+(paper?paper.journal+' '+paper.citation+' ('+paper.year+')':fig.doi)+', '+fig.part;
  }
  viewer.showModal();
  viewer.scrollTop=0;
});
for(const box of [dialog,viewer]){
  box.querySelector('.dismiss').onclick=()=>box.close();
  box.onclick=e=>{
    if(e.target!==box)return;
    const r=box.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close();
  };
}
$('#copy-bib').onclick=()=>copyText(makeBib(citation));
$('#save-bib').onclick=()=>download([citation]);
$('#export').onclick=()=>download(filtered);
$('#copy-mail').onclick=()=>copyText('dingshihao@sztu.edu.cn');
$('#year').textContent=new Date().getFullYear();
translate();
highlightNav();
