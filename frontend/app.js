// frontend/app.js
const apiBase = '/api';

function uid(){ return 'id_' + Math.random().toString(36).slice(2,9) }
function now(){ return new Date().toISOString() }

const form = document.getElementById('surveyForm');
const msg = document.getElementById('msg');
const tableWrap = document.getElementById('tableWrap');
const totalEl = document.getElementById('total');

async function fetchResponses(){
  try {
    const res = await fetch(apiBase + '/responses');
    return res.ok ? await res.json() : [];
  } catch (e) {
    console.error('Fetch error', e);
    return [];
  }
}

function sanitize(s){ return String(s||'').replace(/</g,'&lt;') }

async function renderTable(filter=''){
  const data = await fetchResponses();
  totalEl.textContent = data.length;
  const location = document.getElementById('filterLocation').value;
  const search = (filter || (document.getElementById('search') && document.getElementById('search').value) || '').toLowerCase();

  const filtered = data.filter(r => {
    if(location && r.location !== location) return false;
    if(!search) return true;
    return (r.name||'').toLowerCase().includes(search)
        || (r.skills||'').toLowerCase().includes(search)
        || (r.phone||'').toLowerCase().includes(search)
        || (r.sector||'').toLowerCase().includes(search);
  });

  if(!filtered.length){ tableWrap.innerHTML = '<div class="muted">No responses yet</div>'; return }

  let html = '<table><thead><tr><th>Name</th><th>Phone</th><th>Sector</th><th>Location</th><th>Timestamp</th><th>Actions</th></tr></thead><tbody>';
  html += filtered.map(r=>`<tr>
    <td>${sanitize(r.name)}</td>
    <td>${sanitize(r.phone)}</td>
    <td>${sanitize(r.sector)}</td>
    <td>${sanitize(r.location)}</td>
    <td>${sanitize(r.timestamp)}</td>
    <td>
      <button class="edit" data-id="${r.id}">Edit</button>
      <button class="del" data-id="${r.id}">Delete</button>
    </td>
  </tr>`).join('');
  html += '</tbody></table>';
  tableWrap.innerHTML = html;

  // attach handlers
  tableWrap.querySelectorAll('.del').forEach(b=>b.addEventListener('click', async e=>{
    const id = e.currentTarget.dataset.id;
    if(!confirm('Delete this response?')) return;
    try {
      await fetch(apiBase + '/responses/' + id, { method: 'DELETE' });
      renderTable();
    } catch (err) { console.error(err); alert('Delete failed'); }
  }));

  tableWrap.querySelectorAll('.edit').forEach(b=>b.addEventListener('click', async e=>{
    const id = e.currentTarget.dataset.id;
    const all = await fetchResponses();
    const row = all.find(x=>x.id===id);
    if(!row) return;
    // populate form
    for(const k of ['name','phone','age','gender','education','current_status','sector','skills','experience','salary','location','channels','comments']){
      const el = form.elements[k];
      if(el) el.value = row[k] || '';
    }
    form.dataset.editing = id;
    window.scrollTo({top:0,behavior:'smooth'});
  }));
}

form.addEventListener('submit', async (e)=>{
  e.preventDefault();
  const fm = new FormData(form);
  const obj = {};
  for(const [k,v] of fm.entries()) obj[k]=v.trim();

  if(!obj.name){ alert('Name required'); return; }
  if(!obj.id && !form.dataset.editing) obj.id = uid();
  if(form.dataset.editing) obj.id = form.dataset.editing;
  obj.timestamp = now();

  try {
    await fetch(apiBase + '/responses', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify(obj)
    });
  } catch (err) {
    console.error('Save error', err);
    alert('Failed to save. Check server.');
    return;
  }

  msg.textContent = 'Saved ✓'; msg.classList.remove('hidden');
  setTimeout(()=>msg.classList.add('hidden'),1800);
  form.reset(); delete form.dataset.editing;
  renderTable();
});

document.getElementById('refresh').addEventListener('click', ()=> renderTable());
if (document.getElementById('search')) {
  document.getElementById('search').addEventListener('input', e=> renderTable(e.target.value));
}
if (document.getElementById('exportCsv')) {
  document.getElementById('exportCsv').addEventListener('click', async ()=>{
    const data = await fetchResponses(); if(!data.length){ alert('No data'); return }
    const keys = ['id','timestamp','name','phone','age','gender','education','current_status','sector','skills','experience','salary','location','channels','comments'];
    const csv = [keys.join(',')].concat(data.map(r=>keys.map(k=> '"'+ String((r[k]||'')).replace(/"/g,'""') +'"').join(','))).join('\n');
    const blob = new Blob([csv],{type:'text/csv'}); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href=url; a.download='responses.csv'; a.click(); URL.revokeObjectURL(url);
  });
}
if (document.getElementById('exportJson')) {
  document.getElementById('exportJson').addEventListener('click', async ()=>{
    const data = await fetchResponses(); if(!data.length){ alert('No data'); return }
    const blob = new Blob([JSON.stringify(data,null,2)],{type:'application/json'}); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href=url; a.download='responses.json'; a.click(); URL.revokeObjectURL(url);
  });
}

// initial load
renderTable();
