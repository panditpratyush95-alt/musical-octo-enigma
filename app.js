(() => {
 const grid=document.getElementById('resource-grid'), search=document.getElementById('search');
 const classFilter=document.getElementById('class-filter'), subjectFilter=document.getElementById('subject-filter'), typeFilter=document.getElementById('type-filter');
 const count=document.getElementById('resource-count'), results=document.getElementById('results-label'), empty=document.getElementById('empty-state'), clear=document.getElementById('clear-filters');
 let resources=[];
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const icon=s=>({'English':'Aa','Hindi':'अ','Science':'✳','SST':'◈','Art & Craft':'✎','General':'▤'}[s]||'DOC');
 function render(){
  const q=search.value.trim().toLowerCase(), cls=classFilter.value, sub=subjectFilter.value, typ=typeFilter.value;
  const filtered=resources.filter(r=>{
   const hay=[r.title,r.description,r.fileName,r.subject,r.type,r.academicYear].join(' ').toLowerCase();
   return (!q||hay.includes(q))&&(!cls||String(r.className)===cls)&&(!sub||r.subject===sub)&&(!typ||r.type===typ);
  });
  count.textContent=resources.length; results.textContent=`Showing ${filtered.length} of ${resources.length} resources`;
  clear.hidden=!(q||cls||sub||typ); empty.hidden=filtered.length>0; grid.innerHTML='';
  filtered.forEach(r=>{
   const card=document.createElement('article'); card.className='resource-card';
   const ext=(r.fileName||r.file||'').split('.').pop().toUpperCase();
   card.innerHTML=`<div class="card-top"><span class="subject-icon">${esc(icon(r.subject))}</span><span class="file-type">${esc(ext)}</span></div><div class="card-meta"><span>CLASS ${esc(r.className)}</span><span>·</span><span>${esc(r.subject)}</span></div><h3>${esc(r.title)}</h3><p>${esc(r.description||r.type||'Learning resource')}</p><div class="card-bottom"><span>${esc(r.type||'Resource')}</span><a href="${esc(r.file)}" target="_blank" rel="noopener">Open file <span>↗</span></a></div>`;
   grid.appendChild(card);
  });
 }
 fetch('resources.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()}).then(data=>{
  resources=Array.isArray(data)?data:(data.resources||[]);
  [...new Set(resources.map(r=>r.type).filter(Boolean))].sort().forEach(t=>{const o=document.createElement('option');o.value=t;o.textContent=t;typeFilter.appendChild(o)});
  render();
 }).catch(()=>{document.getElementById('load-error').hidden=false;results.textContent='Unable to load resources';});
 [search,classFilter,subjectFilter,typeFilter].forEach(el=>el.addEventListener('input',render));
 document.getElementById('subject-chips').addEventListener('click',e=>{const b=e.target.closest('button[data-subject]');if(!b)return;subjectFilter.value=b.dataset.subject;document.querySelectorAll('.chip').forEach(x=>x.classList.toggle('selected',x===b));render()});
 subjectFilter.addEventListener('change',()=>document.querySelectorAll('.chip').forEach(x=>x.classList.toggle('selected',x.dataset.subject===subjectFilter.value)));
 clear.addEventListener('click',()=>{search.value='';classFilter.value='';subjectFilter.value='';typeFilter.value='';document.querySelectorAll('.chip').forEach(x=>x.classList.toggle('selected',!x.dataset.subject));render()});
 document.getElementById('year').textContent=new Date().getFullYear();
})();