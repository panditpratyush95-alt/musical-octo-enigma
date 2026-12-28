(() => {
  const form = document.getElementById('resource-form');
  if (!form) return;
  const fileInput = document.getElementById('resource-file');
  const fileLabel = document.getElementById('file-label');
  const errorBox = document.getElementById('form-error');
  const importInput = document.getElementById('manifest-import');
  const manifestStatus = document.getElementById('manifest-status');
  const successPanel = document.getElementById('success-panel');
  const successMessage = document.getElementById('success-message');
  const downloadLink = document.getElementById('download-package');
  let manifest = [];
  let manifestLoaded = false;
  let pendingFiles = [];

  let packageUrl = null;

  const subjects = {
    Mathematics: 'mathematics', Science: 'science', Hindi: 'hindi',
    SST: 'sst', Computer: 'computer', English: 'english'
  };
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

  function showError(message) {
    errorBox.textContent = message;
    errorBox.hidden = false;
    successPanel.hidden = true;
  }
  function clearError() { errorBox.hidden = true; errorBox.textContent = ''; }
  function setManifest(data, sourceText) {
    const parsed = Array.isArray(data) ? data : (Array.isArray(data?.resources) ? data.resources : null);
    if (!parsed) throw new Error('The JSON must contain an array of resource entries.');
    manifest = parsed;
    manifestLoaded = true;
    manifestStatus.textContent = `${manifest.length} existing resource${manifest.length === 1 ? '' : 's'} loaded${sourceText ? ` from ${sourceText}` : ''}.`;
  }

  fetch('resources.json', {cache: 'no-store'})
    .then(response => { if (!response.ok) throw new Error('Could not load resources.json'); return response.json(); })
    .then(data => setManifest(data, 'the website'))
    .catch(() => {
      manifestStatus.textContent = 'Could not load the live list. Import your current resources.json before preparing an upload, so existing entries are not lost.';
    });

  importInput.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      setManifest(data, file.name);
    } catch (error) {
      manifestStatus.textContent = `Could not read that file: ${error.message}`;
      manifestLoaded = false;
    }
  });

  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    fileLabel.textContent = file ? `${file.name} · ${formatBytes(file.size)}` : 'Choose a file to upload';
    clearError();
  });

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  function safeFilename(name) {
    const dot = name.lastIndexOf('.');
    const rawBase = dot > 0 ? name.slice(0, dot) : name;
    const ext = dot > 0 ? name.slice(dot).toLowerCase() : '';
    const base = rawBase.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 75) || 'resource';
    const cleanExt = ext.replace(/[^.a-z0-9]/g, '').slice(0, 12);
    return `${base}${cleanExt}`;
  }
  function uniquePath(path) {
    const existing = new Set(manifest.map(item => String(item.file || item.fileUrl || '')));
    if (!existing.has(path)) return path;
    const slash = path.lastIndexOf('/');
    const dot = path.lastIndexOf('.');
    const hasExt = dot > slash;
    const stem = hasExt ? path.slice(0, dot) : path;
    const ext = hasExt ? path.slice(dot) : '';
    let i = 2;
    while (existing.has(`${stem}-${i}${ext}`)) i++;
    return `${stem}-${i}${ext}`;
  }
  function makeId() {
    if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
    return `resource-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }

  // Minimal ZIP writer using the ZIP "store" method (no compression).
  // This avoids a third-party service or library and preserves GitHub folder paths.
  const crcTable = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      table[n] = c >>> 0;
    }
    return table;
  })();
  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }
  function u16(value) { return [value & 255, (value >>> 8) & 255]; }
  function u32(value) { return [value & 255, (value >>> 8) & 255, (value >>> 16) & 255, (value >>> 24) & 255]; }
  function concatBytes(parts) {
    const length = parts.reduce((sum, part) => sum + part.length, 0);
    const out = new Uint8Array(length);
    let offset = 0;
    for (const part of parts) { out.set(part, offset); offset += part.length; }
    return out;
  }
  function createZip(entries) {
    const encoder = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let localOffset = 0;
    const dosDate = 33; // 1 January 1980
    for (const entry of entries) {
      const name = encoder.encode(entry.name.replace(/\\/g, '/'));
      const data = entry.data instanceof Uint8Array ? entry.data : encoder.encode(String(entry.data));
      const crc = crc32(data);
      const localHeader = new Uint8Array([
        ...u32(0x04034b50), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(dosDate),
        ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0)
      ]);
      const localRecord = concatBytes([localHeader, name, data]);
      localParts.push(localRecord);
      const centralHeader = new Uint8Array([
        ...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(dosDate),
        ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0), ...u16(0),
        ...u16(0), ...u16(0), ...u32(0), ...u32(localOffset)
      ]);
      const centralRecord = concatBytes([centralHeader, name]);
      centralParts.push(centralRecord);
      localOffset += localRecord.length;
    }
    const centralDirectory = concatBytes(centralParts);
    const end = new Uint8Array([
      ...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(entries.length), ...u16(entries.length),
      ...u32(centralDirectory.length), ...u32(localOffset), ...u16(0)
    ]);
    return concatBytes([...localParts, centralDirectory, end]);
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearError();
    if (!manifestLoaded) {
      showError('The current resource list has not been loaded. Open this page from GitHub Pages or import your latest resources.json before continuing.');
      return;
    }
    const file = fileInput.files?.[0];
    if (!file) { showError('Please choose the resource file.'); return; }
    const className = document.getElementById('class-name').value;
    const subject = document.getElementById('subject').value;
    const type = document.getElementById('type').value;
    const title = document.getElementById('title').value.trim();
    if (!title || !className || !subject || !type) { showError('Please complete all required fields.'); return; }
    if (file.size === 0) { showError('The selected file is empty. Choose another file.'); return; }
    if (file.size > 25 * 1024 * 1024) { showError('This file is larger than 25 MB. For browser-based GitHub uploads, choose a smaller file or use GitHub Desktop.'); return; }

    const fileName = safeFilename(file.name);
    const folder = subjects[subject] || subject.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const filePath = uniquePath(`resources/class-${className}/${folder}/${fileName}`);
    const newResource = {
      id: makeId(),
      title,
      className,
      subject,
      type,
      academicYear: document.getElementById('academic-year').value.trim(),
      description: document.getElementById('description').value.trim(),
      file: filePath,
      fileName: filePath.split('/').pop(),
      createdAt: new Date().toISOString()
    };
    const updatedManifest = [newResource, ...manifest];
    const manifestText = JSON.stringify(updatedManifest, null, 2) + '\n';
    const instructions = `JALNA RESOURCE HUB - GITHUB UPLOAD\n\n1. Extract this ZIP file.\n2. Keep the folders and file names unchanged.\n3. Upload the extracted contents to the ROOT of your podar-jalna-resource-hub GitHub repository.\n4. Replace the repository's resources.json with the one in this package.\n5. Commit the changes to the main branch.\n6. GitHub Pages will publish the new resource.\n\nResource file: ${filePath}\n\nDo not publish material unless you have permission to share it. Never include student personal information or private school records.\n`;
    try {
      const fileBytes = new Uint8Array(await file.arrayBuffer());
      const nextPendingFiles = [...pendingFiles, {name: filePath, data: fileBytes}];
      const zipBytes = createZip([
        {name: 'resources.json', data: new TextEncoder().encode(manifestText)},
        ...nextPendingFiles,
        {name: 'UPLOAD-INSTRUCTIONS.txt', data: new TextEncoder().encode(instructions)}
      ]);
      const blob = new Blob([zipBytes], {type: 'application/zip'});
      if (packageUrl) URL.revokeObjectURL(packageUrl);
      packageUrl = URL.createObjectURL(blob);
      const stamp = new Date().toISOString().slice(0, 10);
      downloadLink.href = packageUrl;
      downloadLink.download = `jalna-resource-upload-${stamp}.zip`;
      successMessage.textContent = `“${title}” has been added to a package with ${updatedManifest.length} total resource entries. Extract it and upload its contents to the root of your GitHub repository.`;
      successPanel.hidden = false;
      successPanel.scrollIntoView({behavior: 'smooth', block: 'center'});
      manifest = updatedManifest;
      pendingFiles = nextPendingFiles;
      manifestStatus.textContent = `${manifest.length} resources in the prepared package, including ${pendingFiles.length} newly selected file${pendingFiles.length === 1 ? '' : 's'}. The live website updates after you commit the ZIP contents to GitHub.`;
    } catch (error) {
      showError(`Could not prepare the ZIP: ${error.message}`);
    }
  });
})();
