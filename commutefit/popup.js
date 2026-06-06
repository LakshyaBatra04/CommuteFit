const COLORS = ['#7c6af7','#f76a9f','#4ade80','#fb923c','#60a5fa','#f472b6'];
let offices = [];

function renderOffices() {
  const list = document.getElementById('officeList');
  list.innerHTML = offices.map((o, i) => `
    <div class="office-block" data-index="${i}">
      <div class="office-row">
        <div class="dot" style="background:${COLORS[i % COLORS.length]}"></div>
        <input class="office-name-input" type="text" data-field="name" data-index="${i}"
          value="${o.name}" placeholder="Name (e.g. You / Rahul)"/>
        ${offices.length > 1
          ? `<button class="remove" data-remove="${i}">×</button>`
          : ''}
      </div>
      <input type="text" data-field="address" data-index="${i}"
        value="${o.address}" placeholder="Office address (e.g. Brigade Tech Gardens, Brookfield)"/>
    </div>
  `).join('');

  // Attach input listeners
  list.querySelectorAll('input[data-field]').forEach(inp => {
    inp.addEventListener('input', e => {
      const idx   = parseInt(e.target.dataset.index);
      const field = e.target.dataset.field;
      offices[idx][field] = e.target.value;
    });
  });

  // Attach remove listeners
  list.querySelectorAll('button[data-remove]').forEach(btn => {
    btn.addEventListener('click', e => {
      const idx = parseInt(e.target.dataset.remove);
      offices.splice(idx, 1);
      renderOffices();
    });
  });
}

function addOffice(name = '', address = '') {
  offices.push({ name, address, color: COLORS[offices.length % COLORS.length] });
  renderOffices();
}

function save() {
  const apiKey = document.getElementById('apiKey').value.trim();
  const validOffices = offices.filter(o => o.address.trim());
  if (!apiKey)               { alert('Please enter your Ola Maps API key.');      return; }
  if (!validOffices.length)  { alert('Add at least one office address.');          return; }

  const toSave = validOffices.map((o, i) => ({ ...o, color: COLORS[i % COLORS.length] }));

  chrome.storage.local.set({ apiKey, offices: toSave }, () => {
    const toast = document.getElementById('toast');
    toast.style.display = 'block';
    setTimeout(() => { toast.style.display = 'none'; }, 2500);
  });
}

// ── Wire up buttons ───────────────────────────────────────────────
document.getElementById('addBtn').addEventListener('click', () => addOffice());
document.getElementById('saveBtn').addEventListener('click', save);

// ── Load saved data on open ───────────────────────────────────────
chrome.storage.local.get(['apiKey', 'offices'], (data) => {
  if (data.apiKey) document.getElementById('apiKey').value = data.apiKey;
  offices = (data.offices && data.offices.length)
    ? data.offices
    : [
        { name: 'You',    address: 'Brigade Tech Gardens, Brookfield, Bangalore', color: COLORS[0] },
        { name: 'Friend', address: 'Bellandur, Bangalore',                        color: COLORS[1] },
      ];
  renderOffices();
});