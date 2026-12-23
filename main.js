'use strict';

const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const icon = id => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
const esc = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let english = new URLSearchParams(location.search).get('lang') === 'en';
const t = (zh,en) => english ? en : zh;
let filter = 'featured', visible = 8, filtered = [], citation;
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
$('#career-btn').onclick=()=>{
  const list=$('#career');
  list.hidden=!list.hidden;
  $('#career-btn').setAttribute('aria-expanded',String(!list.hidden));
};

// Search across all records from the initial selection. Topic filters narrow the results.
const normalize = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[-‐‑‒–—]/g,' ').toLowerCase();
const keywords = {vcsel:'面发射 垂直腔 VCSEL',vecsel:'面发射 垂直外腔 VECSEL',qd:'量子点 激光器 qd',quantum:'量子点 激光器 量子光源 压缩光 量子噪声 quantum light sources squeezed light qd',other:'其他 other 量子点 发光器件 二极管 QLED'};
const index = publications.map(p=>normalize([p.title,p.journal,p.year,...p.authors,p.doi,/mode-lock|comb laser/i.test(p.title)?'锁模 光梳 光频梳 comb':'',keywords[p.topic],'丁时浩'].join(' ')));
function matches(p) {
  if(filter==='all') return true;
  if(filter==='featured') return p.featured;
  if(filter==='qd' && p.topic==='quantum') return true;
  return p.topic===filter;
}
function showPapers() {
  const terms=normalize(query.value.trim()).split(/\s+/);
  filtered=publications.filter((p,i)=>matches(p) && terms.every(term=>index[i].includes(term)));
  $$('.filters button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.filter===filter)));
  $('#count').textContent=t('共 '+filtered.length+' 篇'+(filter==='featured'?'代表作':''),filtered.length+(filtered.length===1?' paper':' papers'));
  $('#export').hidden=filtered.length===0;
  $('#papers').innerHTML=filtered.slice(0,visible).map(p=>{
    const url='https://doi.org/'+encodeURI(p.doi);
    const authors=p.authors.map(a=>a==='Shihao Ding'?'<strong>Shihao Ding</strong>':esc(a)).join(', ');
    return '<article class="paper" lang="en"><time>'+p.year+'</time><div><h3><a href="'+url+'" rel="noopener" target="_blank">'+esc(p.title)+'</a></h3><p class="authors">'+authors+'</p><p class="journal"><em>'+esc(p.journal)+'</em> '+esc(p.citation)+' ('+p.year+')</p></div><div class="paper-actions"><a href="'+url+'" rel="noopener" target="_blank" aria-label="DOI '+esc(p.doi)+'">DOI '+icon('out')+'</a><button data-bib="'+publications.indexOf(p)+'" aria-label="'+t('引用 ','Cite ')+esc(p.title)+'">'+icon('doc')+' BibTeX</button></div></article>';
  }).join('') || '<p class="empty">'+t('未找到匹配论文。','No matching papers.')+'<button class="link" id="reset">'+t('清除筛选','Clear filters')+'</button></p>';
  const more=$('#more');
  more.hidden=filtered.length<=visible && filter!=='featured';
  more.innerHTML=filter==='featured'? t('查看全部 '+publications.length+' 篇论文','View all '+publications.length+' papers')+icon('arrow') : t('显示更多论文','Show more papers')+icon('down');
}
function selectFilter(value,resetSearch=false) {
  filter=value;
  visible=8;
  if(resetSearch)query.value='';
  showPapers();
}
$$('[data-filter]').forEach(b=>b.onclick=()=>selectFilter(b.dataset.filter,b.dataset.filter==='featured'));
$$('[data-topic]').forEach(a=>a.onclick=()=>selectFilter(a.dataset.topic,true));
$('#all-link').onclick=()=>selectFilter('all',true);
query.addEventListener('input',()=>selectFilter(filter==='featured'?'all':filter));
$('#more').onclick=()=>{
  if(filter==='featured'){
    selectFilter('all',true);
    $('#publications').scrollIntoView();
    $('button[data-filter="all"]').focus({preventScroll:true});
  } else {
    const old=visible;
    visible+=8;
    showPapers();
    $$('.paper h3 a')[old]?.focus({preventScroll:true});
  }
};
function makeBib(p) {
  const [,volume,issue,pages]=p.citation.match(/^(\d+)(?:\((\d+)\))?,\s*(.+)$/);
  const key=p.authors[0].split(' ').at(-1)+p.year+p.doi.split('/').pop().replace(/[^A-Za-z0-9]/g,'');
  const safe=s=>s.replace(/[%&#_$]/g,m=>'\\'+m);
  return ['@article{'+key+',','  title = {{'+safe(p.title)+'}},','  author = {'+safe(p.authors.join(' and '))+'},','  journal = {'+safe(p.journal)+'},','  year = {'+p.year+'},','  volume = {'+volume+'},',...(issue?['  number = {'+issue+'},']:[]),'  pages = {'+pages.replace('–','--')+'},','  doi = {'+p.doi+'}','}'].join('\n');
}
function download(papers) {
  const blob=new Blob([papers.map(makeBib).join('\n\n')+'\n'],{type:'application/x-bibtex;charset=utf-8'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='shihao-ding-'+(papers.length===1?papers[0].doi.replace('/','-'):filter)+'.bib';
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
  rates:{doi:'10.1103/PhysRevResearch.6.L032021',ref:'S. Zhao, S. Ding et al.',part:'Eqs. (1)–(4)',
    zh:'量子点激光器的三能级随机速率方程',en:'Stochastic rate equations for a three-level quantum dot laser'}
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
  $('#model-note').hidden=$('#license').hidden=key!=='rates';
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
