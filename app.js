/* Pixora frontend — image resize is browser-local; background removal uses backend/app.py. */
const $ = (id) => document.getElementById(id);
const nav = $('mainNav'), menuToggle = $('menuToggle');
menuToggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(open));
});
document.querySelectorAll('.nav-link, .brand, .footer-nav a').forEach(a => a.addEventListener('click', () => nav.classList.remove('open')));
$('year').textContent = new Date().getFullYear();

let resizeImage = null, resizeObjectUrl = null;
const resizeFile = $('resizeFile');
resizeFile.addEventListener('change', e => loadResizeFile(e.target.files[0]));
function loadResizeFile(file) {
  if (!file) return;
  if (!file.type.startsWith('image/')) return setStatus('resizeStatus','Please select a valid image file.');
  if (file.size > 20 * 1024 * 1024) return setStatus('resizeStatus','Please choose an image smaller than 20 MB.');
  if (resizeObjectUrl) URL.revokeObjectURL(resizeObjectUrl);
  resizeObjectUrl = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    resizeImage = img;
    $('resizePreview').src = resizeObjectUrl;
    $('resizeWidth').value = img.naturalWidth;
    $('resizeHeight').value = img.naturalHeight;
    $('resizeMeta').textContent = `${file.name} · ${img.naturalWidth} × ${img.naturalHeight}px · ${formatBytes(file.size)}`;
    $('resizeEditor').classList.remove('hidden');
    $('resizeDrop').classList.add('hidden');
    setStatus('resizeStatus','Ready to resize. Your image stays in this browser.');
  };
  img.onerror = () => setStatus('resizeStatus','This image could not be opened.');
  img.src = resizeObjectUrl;
}
$('resizeWidth').addEventListener('input', () => {
  if (resizeImage && $('keepRatio').checked) $('resizeHeight').value = Math.max(1, Math.round(Number($('resizeWidth').value) * resizeImage.naturalHeight / resizeImage.naturalWidth));
});
$('resizeHeight').addEventListener('input', () => {
  if (resizeImage && $('keepRatio').checked) $('resizeWidth').value = Math.max(1, Math.round(Number($('resizeHeight').value) * resizeImage.naturalWidth / resizeImage.naturalHeight));
});
$('resizeQuality').addEventListener('input', e => $('qualityValue').textContent = `${e.target.value}%`);
$('resizeDownload').addEventListener('click', () => {
  if (!resizeImage) return;
  const w = Number($('resizeWidth').value), h = Number($('resizeHeight').value);
  if (!Number.isInteger(w) || !Number.isInteger(h) || w < 1 || h < 1 || w > 12000 || h > 12000) return setStatus('resizeStatus','Enter dimensions between 1 and 12,000 pixels.');
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  const format = $('resizeFormat').value;
  if (format === 'image/jpeg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0,0,w,h); }
  ctx.drawImage(resizeImage,0,0,w,h);
  canvas.toBlob(blob => {
    if (!blob) return setStatus('resizeStatus','Could not export this image in the selected format.');
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = `pixora-resized.${format === 'image/jpeg' ? 'jpg' : format.split('/')[1]}`;
    a.click(); setTimeout(() => URL.revokeObjectURL(url), 1500);
    setStatus('resizeStatus',`Your resized image is ready (${w} × ${h}px).`);
  }, format, Number($('resizeQuality').value)/100);
});
$('resizeReset').addEventListener('click', resetResize);
function resetResize() {
  resizeImage = null; resizeFile.value = ''; $('resizeEditor').classList.add('hidden'); $('resizeDrop').classList.remove('hidden'); setStatus('resizeStatus','');
  if (resizeObjectUrl) URL.revokeObjectURL(resizeObjectUrl);
}
wireDrop($('resizeDrop'), loadResizeFile);

let removeFileData = null, removedUrl = null;
$('removeFile').addEventListener('change', e => loadRemoveFile(e.target.files[0]));
function loadRemoveFile(file) {
  if (!file) return;
  if (!['image/png','image/jpeg','image/webp'].includes(file.type)) return setStatus('removeStatus','Please select a PNG, JPEG or WebP image.');
  if (file.size > 12 * 1024 * 1024) return setStatus('removeStatus','Maximum upload size is 12 MB.');
  removeFileData = file;
  $('removePreview').src = URL.createObjectURL(file);
  $('removeMeta').textContent = `${file.name} · ${formatBytes(file.size)}`;
  $('removeEditor').classList.remove('hidden'); $('removeDrop').classList.add('hidden');
  $('removeDownload').classList.add('hidden'); $('removeButton').disabled = false;
  setStatus('removeStatus','Ready. Click Remove background to process your image.');
}
$('removeButton').addEventListener('click', async () => {
  if (!removeFileData) return;
  const button = $('removeButton'); button.disabled = true; button.textContent = 'Processing…';
  setStatus('removeStatus','Processing image. Larger images may take a little longer.');
  try {
    const data = new FormData(); data.append('file',removeFileData);
    const response = await fetch('/api/remove-background',{method:'POST',body:data});
    if (!response.ok) {
      let message = 'Background service returned an error.';
      try { const body = await response.json(); message = body.detail || message; } catch {}
      throw new Error(message);
    }
    const blob = await response.blob();
    if (removedUrl) URL.revokeObjectURL(removedUrl);
    removedUrl = URL.createObjectURL(blob);
    $('removePreview').src = removedUrl;
    $('removeDownload').href = removedUrl;
    $('removeDownload').classList.remove('hidden');
    setStatus('removeStatus','Background removed successfully. Download your transparent PNG.');
  } catch (err) {
    setStatus('removeStatus',`${err.message}. Start the Python backend and open Pixora through its local server.`);
  } finally { button.disabled = false; button.textContent = 'Remove background'; }
});
$('removeChange').addEventListener('click', () => {
  removeFileData = null; $('removeFile').value = ''; $('removeEditor').classList.add('hidden'); $('removeDrop').classList.remove('hidden'); $('removeDownload').classList.add('hidden'); setStatus('removeStatus','');
});
wireDrop($('removeDrop'), loadRemoveFile);

function wireDrop(zone, callback) {
  ['dragenter','dragover'].forEach(evt => zone.addEventListener(evt,e=>{e.preventDefault();zone.classList.add('dragover')}));
  ['dragleave','drop'].forEach(evt => zone.addEventListener(evt,e=>{e.preventDefault();zone.classList.remove('dragover')}));
  zone.addEventListener('drop',e=>callback(e.dataTransfer.files[0]));
}
function setStatus(id,message){$(id).textContent=message}
function formatBytes(bytes){return bytes<1024?`${bytes} B`:bytes<1048576?`${(bytes/1024).toFixed(1)} KB`:`${(bytes/1048576).toFixed(2)} MB`}

// Public job feed: Arbeitnow. API response is rendered as untrusted text, never injected as HTML.
let allJobs = [];
async function loadJobs() {
  $('jobsList').innerHTML = '<div class="jobs-loading"><span class="spinner"></span>Finding current opportunities…</div>';
  $('jobsCount').textContent = 'Updating listings…';
  try {
    const response = await fetch('https://www.arbeitnow.com/api/job-board-api');
    if (!response.ok) throw new Error('Job feed unavailable');
    const data = await response.json();
    allJobs = Array.isArray(data.data) ? data.data : [];
    renderJobs();
  } catch {
    $('jobsList').innerHTML = '<div class="jobs-empty">We could not load the live job feed right now. Please check your connection or refresh in a moment.</div>';
    $('jobsCount').textContent = 'Job feed temporarily unavailable';
  }
}
function renderJobs() {
  const query = $('jobSearch').value.trim().toLowerCase(), type = $('jobType').value;
  const filtered = allJobs.filter(job => {
    const haystack = [job.title,job.company_name,job.location,job.description].join(' ').toLowerCase();
    const typeOk = !type || (type === 'remote' ? job.remote : (job.job_types || []).some(t=>String(t).toLowerCase().replaceAll(' ','_')===type));
    return haystack.includes(query) && typeOk;
  }).slice(0,30);
  $('jobsCount').textContent = `${filtered.length} ${filtered.length===1?'opportunity':'opportunities'} found`;
  $('jobsList').replaceChildren();
  if (!filtered.length) { $('jobsList').innerHTML='<div class="jobs-empty">No matching roles found. Try another keyword or clear the filters.</div>'; return; }
  filtered.forEach(job => {
    const card=document.createElement('article'); card.className='job-card';
    const top=document.createElement('div');top.className='job-top';
    const logo=document.createElement('div');logo.className='company-logo';logo.textContent=(job.company_name||'J').trim().charAt(0).toUpperCase();
    const loc=document.createElement('span');loc.className='job-tag';loc.textContent=job.remote?'Remote':(job.location||'Location not specified');
    top.append(logo,loc);
    const title=document.createElement('h3');title.textContent=job.title||'Untitled role';
    const company=document.createElement('div');company.className='job-company';company.textContent=job.company_name||'Employer not specified';
    const tags=document.createElement('div');tags.className='job-tags';
    (job.job_types||[]).slice(0,3).forEach(t=>{const tag=document.createElement('span');tag.className='job-tag';tag.textContent=t;tags.append(tag)});
    if(job.remote){const tag=document.createElement('span');tag.className='job-tag';tag.textContent='Remote';tags.append(tag)}
    const footer=document.createElement('div');footer.className='job-footer';
    const date=document.createElement('span');date.className='job-date';date.textContent=job.created_at?`Posted ${new Date(job.created_at*1000).toLocaleDateString()}`:'Recently listed';
    const apply=document.createElement('a');apply.className='job-apply';apply.textContent='View details ↗';apply.href=job.url||'#';apply.target='_blank';apply.rel='noopener noreferrer';
    footer.append(date,apply);card.append(top,title,company,tags,footer);$('jobsList').append(card);
  });
}
$('jobSearchButton').addEventListener('click',renderJobs);
$('jobSearch').addEventListener('keydown',e=>{if(e.key==='Enter')renderJobs()});
$('jobType').addEventListener('change',renderJobs);
$('refreshJobs').addEventListener('click',loadJobs);
loadJobs();

// Contact form creates a pre-addressed email draft; configure a form provider for server-side delivery.
$('contactForm').addEventListener('submit',e=>{
  e.preventDefault();const form=new FormData(e.currentTarget);
  const subject=encodeURIComponent(form.get('subject'));
  const body=encodeURIComponent(`Name: ${form.get('name')}\nEmail: ${form.get('email')}\n\n${form.get('message')}`);
  $('contactStatus').textContent='Opening your email application…';
  window.location.href=`mailto:hello@pixora.example?subject=${subject}&body=${body}`;
});
