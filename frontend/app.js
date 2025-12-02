// frontend/app.js
const apiBase = '/api';

function uid(){ return 'id_' + Math.random().toString(36).slice(2,9) }
function now(){ return new Date().toISOString() }

const form = document.getElementById('surveyForm');
const msgEl = document.getElementById('formMsg');
const tableWrap = document.getElementById('tableWrap');
const totalEl = document.getElementById('total');
const searchEl = document.getElementById('search');
const filterLocationEl = document.getElementById('filterLocation');

const editModal = document.getElementById('editModal');
const editForm = document.getElementById('editForm');

let cachedResponses = [];

async function fetchResponses(){
  try{
    const res = await fetch(apiBase + '/responses');
    if(!res.ok) throw new Error('Network error');
    const data = await res.json();
    cachedResponses = data;
    return data;
  } catch(err){
    console.error(err);
    return [];
  }
}

function sanitize(s){ return String(s||'') }

function buildTableRows(data){
  const tbody = document.createElement('tbody');
  data.forEach(r=>{
    const tr = document.createElement('tr');
    tr.className = 'odd:bg-slate-50';

    const nameTd = document.createElement('td'); nameTd.textContent = r.name || ''; nameTd.className = 'px-3 py-2'; tr.appendChild(nameTd);
    const phoneTd = document.createElement('td'); phoneTd.textContent = r.phone || ''; phoneTd.className = 'px-3 py-2'; tr.appendChild(phoneTd);
    const sectorTd = document.createElement('td'); sectorTd.textContent = r.sector || ''; sectorTd.className = 'px-3 py-2'; tr.appendChild(sectorTd);
    const locTd = document.createElement('td'); locTd.textContent = r.location || ''; locTd.className = 'px-3 py-2'; tr.appendChild(locTd);
    const tsTd = document.createElement('td'); tsTd.textContent = new Date(r.timestamp).toLocaleString() || ''; tsTd.className = 'px-3 py-2 text-sm text-slate-500'; tr.appendChild(tsTd);

    const actionsTd = document.createElement('td'); actionsTd.className = 'px-3 py-2';
    const editBtn = document.createElement('button'); editBtn.innerHTML = '<i class="fas fa-edit mr-1"></i>Edit'; editBtn.className = 'mr-2 text-sky-600 hover:underline';
    editBtn.addEventListener('click', ()=> openEdit(r));
    const delBtn = document.createElement('button'); delBtn.innerHTML = '<i class="fas fa-trash mr-1"></i>Delete'; delBtn.className = 'text-rose-600 hover:underline';
    delBtn.addEventListener('click', ()=> doDelete(r.id));
    actionsTd.appendChild(editBtn); actionsTd.appendChild(delBtn);
    tr.appendChild(actionsTd);

    tbody.appendChild(tr);
  });
  return tbody;
}

function renderTable(filter=''){
  const data = cachedResponses || [];
  totalEl.textContent = data.length;
  const location = filterLocationEl.value;
  const search = (filter || searchEl.value || '').toLowerCase();

  const filtered = data.filter(r => {
    if(location && r.location !== location) return false;
    if(!search) return true;
    return (r.name||'').toLowerCase().includes(search) || (r.skills||'').toLowerCase().includes(search) || (r.phone||'').toLowerCase().includes(search) || (r.sector||'').toLowerCase().includes(search);
  });

  if(!filtered.length){ tableWrap.innerHTML = '<div class="muted text-slate-500">No responses yet</div>'; return }

  const table = document.createElement('table');
  table.className = 'w-full table-auto border-collapse';
  const thead = document.createElement('thead');
  thead.innerHTML = `<tr class="bg-slate-100"><th class="text-left px-3 py-2">Name</th><th class="text-left px-3 py-2">Phone</th><th class="text-left px-3 py-2">Sector</th><th class="text-left px-3 py-2">Location</th><th class="text-left px-3 py-2">Timestamp</th><th class="text-left px-3 py-2">Actions</th></tr>`;
  table.appendChild(thead);
  table.appendChild(buildTableRows(filtered));
  tableWrap.innerHTML = '';
  tableWrap.appendChild(table);
}

async function loadAndRender(){
  tableWrap.innerHTML = '<div class="text-slate-500">Loading…</div>';
  await fetchResponses();
  populateLocationFilter();
  renderTable();
}

function populateLocationFilter(){
  const locs = Array.from(new Set((cachedResponses||[]).map(r=>r.location).filter(Boolean))).sort();
  // clear extra options except the first
  filterLocationEl.querySelectorAll('option:not(:first-child)').forEach(o=>o.remove());
  locs.forEach(l=>{
    const opt = document.createElement('option'); opt.value = l; opt.textContent = l; filterLocationEl.appendChild(opt);
  });
}

// Form submit
form.addEventListener('submit', async (e)=>{
  e.preventDefault();
  const submitBtn = document.getElementById('submitBtn');
  const originalText = submitBtn.innerHTML;
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Submitting...';
  msgEl.textContent = '';

  const payload = {
    id: uid(), timestamp: now(),
    name: document.getElementById('name').value.trim(),
    phone: document.getElementById('phone').value.trim(),
    age: document.getElementById('age').value || null,
    gender: document.getElementById('gender').value || null,
    education: document.getElementById('education').value || null,
    current_status: document.getElementById('current_status').value || null,
    sector: document.getElementById('sector').value || null,
    skills: document.getElementById('skills').value || null,
    experience: document.getElementById('experience').value || null,
    salary: document.getElementById('salary').value || null,
    location: document.getElementById('location').value || null,
    channels: document.getElementById('channels').value || null,
    comments: document.getElementById('comments').value || null,
    consent: document.getElementById('consent').checked
  };

  // simple client validation
  if(!payload.name || !payload.phone || !payload.consent){
    msgEl.textContent = 'Please enter name, phone and give consent.';
    submitBtn.disabled = false;
    submitBtn.innerHTML = originalText;
    return;
  }

  try{
    const res = await fetch(apiBase + '/responses', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload)});
    if(!res.ok){ const err = await res.json().catch(()=>({})); msgEl.textContent = err.errors ? err.errors.join(', ') : 'Failed to submit'; submitBtn.disabled = false; submitBtn.innerHTML = originalText; return }
    const data = await res.json();
    msgEl.textContent = 'Saved';
    form.reset();
    await loadAndRender();
  } catch(err){ console.error(err); msgEl.textContent = 'Network error'; }
  submitBtn.disabled = false;
  submitBtn.innerHTML = originalText;
});

// Reset button
document.getElementById('resetBtn').addEventListener('click', ()=>{ form.reset(); msgEl.textContent=''; });

// Search debounce
let debounceTimer;
searchEl.addEventListener('input', ()=>{ clearTimeout(debounceTimer); debounceTimer = setTimeout(()=>renderTable(), 300); });
filterLocationEl.addEventListener('change', ()=>renderTable());

// Export CSV/JSON
function exportCsv(){
  const data = cachedResponses || [];
  if(!data.length) return alert('No data');
  const headers = ['id','timestamp','name','phone','age','gender','education','current_status','sector','skills','experience','salary','location','channels','comments','consent'];
  const rows = data.map(r => headers.map(h=>`"${String(r[h]||'').replace(/"/g,'""')}"`).join(','));
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], {type:'text/csv'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'responses.csv'; a.click(); URL.revokeObjectURL(url);
}
function exportJson(){
  const data = cachedResponses || [];
  const blob = new Blob([JSON.stringify(data,null,2)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'responses.json'; a.click(); URL.revokeObjectURL(url);
}

document.getElementById('exportCsv').addEventListener('click', exportCsv);
document.getElementById('exportJson').addEventListener('click', exportJson);

// Delete
async function doDelete(id){
  if(!confirm('Delete this response?')) return;
  try{
    const res = await fetch(apiBase + '/responses/' + encodeURIComponent(id), {method:'DELETE'});
    if(!res.ok) throw new Error('Delete failed');
    await loadAndRender();
  } catch(err){ console.error(err); alert('Failed to delete (check server logs or ADMIN_API_KEY)'); }
}

// Edit
function openEdit(r){
  document.getElementById('edit_id').value = r.id;
  document.getElementById('edit_name').value = r.name || '';
  document.getElementById('edit_phone').value = r.phone || '';
  document.getElementById('edit_sector').value = r.sector || '';
  document.getElementById('edit_location').value = r.location || '';
  document.getElementById('edit_skills').value = r.skills || '';
  document.getElementById('edit_comments').value = r.comments || '';
  editModal.classList.remove('hidden'); editModal.classList.add('flex');
}

document.getElementById('closeEdit').addEventListener('click', ()=>{ editModal.classList.add('hidden'); editModal.classList.remove('flex'); });

// Save edit: update existing entry using PATCH
async function saveEdit(){
  const id = document.getElementById('edit_id').value;
  if(!id) return;
  const updated = {
    name: document.getElementById('edit_name').value.trim(),
    phone: document.getElementById('edit_phone').value.trim(),
    sector: document.getElementById('edit_sector').value.trim(),
    location: document.getElementById('edit_location').value.trim(),
    skills: document.getElementById('edit_skills').value.trim(),
    comments: document.getElementById('edit_comments').value.trim()
  };

  if(!updated.name || !updated.phone){ alert('Name and phone required'); return; }

  try{
    const res = await fetch(apiBase + '/responses/' + encodeURIComponent(id), {method:'PATCH', headers:{'Content-Type':'application/json'}, body: JSON.stringify(updated)});
    if(!res.ok) throw new Error('Save failed');
    editModal.classList.add('hidden'); editModal.classList.remove('flex');
    await loadAndRender();
  } catch(err){ console.error(err); alert('Failed to save edit — check server logs'); }
}

document.getElementById('saveEdit').addEventListener('click', saveEdit);

// Initial load
loadAndRender();
