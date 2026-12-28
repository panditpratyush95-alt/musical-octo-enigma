(() => {
  const grid = document.getElementById('resource-grid');
  if (!grid) return;
  const count = document.getElementById('resource-count');
  const search = document.getElementById('search-input');
  const classFilter = document.getElementById('class-filter');
  const subjectFilter = document.getElementById('subject-filter');
  const typeFilter = document.getElementById('type-filter');
  const resultsLabel = document.getElementById('results-label');
  const emptyState = document.getElementById('empty-state');
  const loadError = document.getElementById('load-error');
  const clearButton = document.getElementById('clear-filters');
  const subjects = ['Mathematics', 'Science', 'Hindi', 'SST', 'Computer', 'English'];
  let resources = [];

  const normaliseClass = (value) => String(value ?? '').replace(/^class\s*/i, '').trim();
  const safeText = (value) => String(value ?? '');
  const escapeHtml = (value) => safeText(value).replace(/[&<>"']/g, (ch) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const fileUrl = (path) => {
    const clean = safeText(path).replace(/^\/+/, '');
    return clean.split('/').map(encodeURIComponent).join('/');
  };

  function fillFilter(select, values, allLabel) {
    select.innerHTML = `<option value="all">${allLabel}</option>` + values.map(v => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join('');
  }

  function render() {
    const term = search.value.trim().toLowerCase();
    const selectedClass = classFilter.value;
    const selectedSubject = subjectFilter.value;
    const selectedType = typeFilter.value;
    const visible = resources.filter(item => {
      const cls = normaliseClass(item.className ?? item.class);
      const haystack = [item.title, item.subject, item.type, item.description, item.academicYear, `class ${cls}`].join(' ').toLowerCase();
      return (!term || haystack.includes(term)) && (selectedClass === 'all' || cls === selectedClass) && (selectedSubject === 'all' || item.subject === selectedSubject) && (selectedType === 'all' || item.type === selectedType);
    });
    count.textContent = resources.length;
    resultsLabel.textContent = `Showing ${visible.length} of ${resources.length} resource${resources.length === 1 ? '' : 's'}`;
    grid.innerHTML = '';
    emptyState.hidden = visible.length !== 0;
    if (!visible.length) return;
    const fragment = document.createDocumentFragment();
    visible.forEach(item => {
      const card = document.createElement('article');
      card.className = 'resource-card';
      const cls = normaliseClass(item.className ?? item.class);
      const title = escapeHtml(item.title || 'Untitled resource');
      const desc = escapeHtml(item.description || 'Open this resource to view or download the file.');
      const subject = escapeHtml(item.subject || 'General');
      const type = escapeHtml(item.type || 'Resource');
      const year = item.academicYear ? ` · ${escapeHtml(item.academicYear)}` : '';
      const path = fileUrl(item.file || item.fileUrl || '');
      card.innerHTML = `<div class="resource-card-top"><span class="subject-chip">${subject}</span><span class="type-chip">${type}</span></div><h3>${title}</h3><p class="resource-description">${desc}</p><div class="resource-card-bottom"><span class="resource-class">Class ${escapeHtml(cls)}${year}</span><a class="download-button" href="${path}" target="_blank" rel="noopener" ${path ? '' : 'aria-disabled="true"'}>Open resource ↗</a></div>`;
      const link = card.querySelector('a');
      if (!path) { link.removeAttribute('href'); link.setAttribute('aria-disabled', 'true'); link.style.opacity = '.45'; }
      fragment.appendChild(card);
    });
    grid.appendChild(fragment);
  }

  function resetFilters() {
    search.value = '';
    classFilter.value = 'all';
    subjectFilter.value = 'all';
    typeFilter.value = 'all';
    render();
  }

  [search, classFilter, subjectFilter, typeFilter].forEach(control => control.addEventListener('input', render));
  clearButton.addEventListener('click', resetFilters);
  document.getElementById('empty-clear').addEventListener('click', resetFilters);

  fetch('resources.json', {cache: 'no-store'})
    .then(response => { if (!response.ok) throw new Error(`HTTP ${response.status}`); return response.json(); })
    .then(data => {
      resources = Array.isArray(data) ? data : (Array.isArray(data.resources) ? data.resources : []);
      const subjectValues = [...new Set([...subjects, ...resources.map(r => r.subject).filter(Boolean)])].sort();
      const typeValues = [...new Set(resources.map(r => r.type).filter(Boolean))].sort();
      fillFilter(subjectFilter, subjectValues, 'All subjects');
      fillFilter(typeFilter, typeValues, 'All types');
      render();
    })
    .catch(() => {
      grid.innerHTML = '';
      count.textContent = '0';
      loadError.hidden = false;
      resultsLabel.textContent = 'Resource list unavailable';
    });
})();
