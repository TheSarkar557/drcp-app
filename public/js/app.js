/* =========================================================
   DRCP prototype – application logic
   Sections: 1 Data · 2 Helpers · 3 Rendering · 4 Navigation
             5 Account · 6 Forms · 7 Actions · 8 Start-up
   Replace the in-memory data (section 1) with API calls
   when you connect a real backend.
   ========================================================= */

/* ---------- 1. Data (in memory, resets on reload) ---------- */
const STEPS = ['Submitted', 'Verified', 'In progress', 'Resolved'];

const state = {
  user: null,
  reports: [], helps: [], campaigns: [], activities: [], users: [], alerts: [], donations: [],
  joined: new Set(),
};

/* Loads the sample data from the /data folder (needs a web server, e.g. VS Code Live Server). */
async function loadData() {
  const get = (name) => fetch(`/api/${name}`).then((r) =>  {
    if (!r.ok) throw new Error(name);
    return r.json();
  });
  [state.reports, state.helps, state.campaigns, state.activities, state.users, state.alerts, state.donations] =
    await Promise.all(['reports', 'help-requests', 'campaigns', 'activities', 'users', 'alerts', 'donations'].map(get));
}

/* ---------- 2. Helpers ---------- */
const $  = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];

const money = (n) => '৳' + n.toLocaleString('en-US');
const escapeHtml = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function nextId(prefix, list, base) {
  const highest = Math.max(base, ...list.map((x) => Number(x.id.split('-')[1])));
  return `${prefix}-${highest + 1}`;
}

function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.style.display = 'block';
  clearTimeout(el.timer);
  el.timer = setTimeout(() => (el.style.display = 'none'), 2400);
}

function showMessage(target, html, isError = false) {
  $(target).innerHTML = `<div class="msg${isError ? ' err' : ''}">${html}</div>`;
}

const isStaff = () => state.user && /Admin|coordinator/.test(state.user.role);

/* ---------- 3. Rendering ---------- */
function progressHtml(step) {
  const bars = STEPS.map((_, i) => `<div class="${i <= step ? 'done' : ''}"></div>`).join('');
  return `<div class="steps">${bars}</div>
          <div class="step-labels"><span>${STEPS[0]}</span><span>${STEPS[3]}</span></div>`;
}

function alertsHtml(list) {
  return list.map((a) => `
    <div class="alert ${a.urgent ? 'urgent' : ''}">
      <b>${escapeHtml(a.text)}</b><br>
      <small>${escapeHtml(a.area)} · ${a.time}</small>
    </div>`).join('');
}

function statusSelect(kind, index, current) {
  const options = STEPS.map((s, n) => `<option value="${n}" ${n === current ? 'selected' : ''}>${s}</option>`).join('');
  return `<select class="compact" data-kind="${kind}" data-index="${index}">${options}</select>`;
}

function renderHome() {
  const raised = state.campaigns.reduce((sum, c) => sum + c.raised, 0);
  const stats = [
    [state.reports.length, 'Disaster reports'],
    [state.helps.length, 'Help requests'],
    [state.joined.size + 24, 'Active volunteers'],
    [money(raised), 'Raised so far'],
  ];
  $('#stats').innerHTML = stats.map(([value, label]) =>
    `<div class="card stat"><b>${value}</b><span>${label}</span></div>`).join('');
  $('#homeAlerts').innerHTML = alertsHtml(state.alerts.slice(0, 2));
}

function renderTrack(query = '') {
  const q = query.trim().toUpperCase();
  const all = [
    ...state.reports.map((r) => ({ ...r, kind: 'Disaster report', title: `${r.type} – ${r.loc}` })),
    ...state.helps.map((r) => ({ ...r, kind: 'Help request', title: `${r.needs} – ${r.loc}` })),
  ];
  const found = q ? all.filter((r) => r.id.includes(q)) : all;

  $('#trackList').innerHTML = found.length
    ? found.map((r) => `
        <div class="card">
          <div class="row spread"><b>${r.id}</b><span class="tag">${STEPS[r.st]}</span></div>
          <div>${escapeHtml(r.title)}</div>
          <small class="muted">${r.kind}</small>
          ${progressHtml(r.st)}
        </div>`).join('')
    : `<div class="card">No match for “${escapeHtml(query)}”. Check the reference number and try again.</div>`;
}

function renderActivities() {
  $('#activities').innerHTML = state.activities.map((a) => {
    const joined = state.joined.has(a.id);
    return `
      <div class="card">
        <b>${a.name}</b>
        <div class="muted small">${a.loc} · ${a.when}</div>
        <div class="small spaced">Skill needed: ${a.skill}</div>
        <button class="btn sm ${joined ? 'ghost' : ''}" data-join="${a.id}">
          ${joined ? 'Leave activity' : 'Join activity'}
        </button>
      </div>`;
  }).join('');
}

function renderCampaigns() {
  $('#campaigns').innerHTML = state.campaigns.map((c) => {
    const pct = Math.round((c.raised / c.goal) * 100);
    return `
      <div class="card">
        <h3>${c.name}</h3>
        <p class="muted small">${c.desc}</p>
        <div class="meter"><div style="width:${pct}%"></div></div>
        <div class="step-labels"><span>${money(c.raised)} raised</span><span>${pct}% of ${money(c.goal)}</span></div>
        <div class="row donate-row">
          <input type="number" min="100" step="100" placeholder="Amount (৳)" id="amount-${c.id}" aria-label="Donation amount">
          <select id="method-${c.id}" class="compact" aria-label="Payment method">
            <option>bKash</option><option>Nagad</option><option>Card</option>
          </select>
          <button class="btn sm" data-donate="${c.id}">Donate</button>
        </div>
      </div>`;
  }).join('');
}

function renderDonations() {
  if (!state.donations.length) return;
  $('#donationRows').innerHTML = state.donations.map((d) => `
    <tr><td>${d.ref}</td><td>${d.campaign}</td><td>${money(d.amount)}</td><td>${d.method}</td>
        <td><span class="tag">Completed</span></td></tr>`).join('');
}

function renderAdmin() {
  const open = state.reports.filter((r) => r.st < 3).length;
  $('#adminStats').innerHTML = [
    [state.reports.length, 'Reports'], [open, 'Open reports'],
    [state.helps.length, 'Help requests'], [state.users.length, 'Users'],
  ].map(([v, l]) => `<div class="card stat"><b>${v}</b><span>${l}</span></div>`).join('');

  $('#adminReports').innerHTML = state.reports.map((r, i) => `
    <tr><td>${r.id}</td><td>${r.type}</td><td>${escapeHtml(r.loc)}</td>
        <td><span class="tag ${r.sev}">${r.sev}</span></td><td>${statusSelect('report', i, r.st)}</td></tr>`).join('');

  $('#adminHelps').innerHTML = state.helps.map((r, i) => `
    <tr><td>${r.id}</td><td>${escapeHtml(r.needs)}</td><td>${escapeHtml(r.loc)}</td>
        <td><span class="tag ${r.urg === 'Normal' ? '' : 'High'}">${r.urg}</span></td><td>${statusSelect('help', i, r.st)}</td></tr>`).join('');

  $('#adminUsers').innerHTML = state.users.map((u, i) => `
    <tr><td>${escapeHtml(u.name)}</td><td>${u.role}</td>
        <td><span class="tag ${u.active ? '' : 'High'}">${u.active ? 'Active' : 'Suspended'}</span></td>
        <td><button class="btn sm ghost" data-user="${i}">${u.active ? 'Suspend' : 'Reactivate'}</button></td></tr>`).join('');
}

function renderNav() {
  const items = [['report', 'Report'], ['help', 'Get help'], ['volunteer', 'Volunteer'], ['donate', 'Donate'],
                 ['track', 'Track'], ['alerts', 'Alerts'], ['admin', 'Admin'], ['auth', 'Account']];
  const current = (location.hash || '#home').slice(1);
  $('#nav').innerHTML = items
    .filter(([id]) => id !== 'admin' || isStaff())
    .map(([id, label]) => `<button data-go="${id}" class="${id === current ? 'on' : ''}">${label}</button>`)
    .join('');
}

function renderAll() {
  renderHome();
  renderTrack($('#trackRef').value);
  renderActivities();
  renderCampaigns();
  renderDonations();
  renderAdmin();
  $('#alertList').innerHTML = alertsHtml(state.alerts);
  $('#who').textContent = state.user ? `${state.user.name} (${state.user.role})` : 'Guest';
  renderNav();
}

/* ---------- 4. Navigation ---------- */
const VIEWS = ['home', 'report', 'help', 'volunteer', 'donate', 'track', 'alerts', 'admin', 'auth'];

function go(view) {
  if (view === 'admin' && !isStaff()) {
    toast('Log in as a coordinator or administrator first');
    view = 'auth';
  }
  $$('.view').forEach((el) => el.classList.toggle('on', el.id === `view-${view}`));
  try { history.replaceState(null, '', `#${view}`); } catch (e) { /* sandboxed preview */ }
  renderAll();
  scrollTo(0, 0);
}

/* ---------- 5. Account (FR-01) ---------- */
let registering = false;

function setAuthMode(isRegister) {
  registering = isRegister;
  $('#registerFields').hidden = !isRegister;
  $('#authSubmit').textContent = isRegister ? 'Create account' : 'Log in';
  $('#tabLogin').classList.toggle('ghost', isRegister);
  $('#tabRegister').classList.toggle('ghost', !isRegister);
  $('#authMsg').innerHTML = '';
}

async function handleAuth(e) {
  e.preventDefault();
  const email = $('#authEmail').value.trim();
  const password = $('#authPassword').value;
  const name = $('#authName').value.trim();

  if (!/^\S+@\S+\.\S+$/.test(email)) return showMessage('#authMsg', 'Enter a valid email address, for example name@example.com.', true);
  if (!password) return showMessage('#authMsg', 'Enter your password.', true);
  if (registering && password.length < 8) return showMessage('#authMsg', 'Password must be at least 8 characters.', true);
  if (registering && name.length < 2) return showMessage('#authMsg', 'Enter your full name to create the account.', true);

  try {
    const r = await fetch(registering ? '/api/register' : '/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(registering
        ? { name, email, password, role: $('#authRole').value }
        : { email, password }),
    });
    const data = await r.json();
    if (!r.ok) return showMessage('#authMsg', data.error || 'Something went wrong.', true);

    state.user = data.user;
    state.token = data.token;
    saveSession();
    loadJoins();
    if (registering) state.users.push({ id: data.user.id, name: data.user.name, role: data.user.role, active: true });
    showMessage('#authMsg', registering ? 'Account created. You are logged in.' : 'Logged in.');
    renderAll();
    toast(`Welcome, ${data.user.name}`);
  } catch (err) {
    showMessage('#authMsg', 'Could not reach the server. Check that it is running.', true);
  }
}

async function send(method, url, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (state.token) headers.Authorization = 'Bearer ' + state.token;
  const r = await fetch(url, { method, headers, body: JSON.stringify(body) });
  if (!r.ok) throw new Error('Request failed');
  return r.json();
}
/* ---------- 6. Forms (FR-02, FR-03, FR-04) ---------- */
async function handleReport(e) {
  e.preventDefault();
  const form = e.target;
  const type = $('#reportType').value;
  const loc = $('#reportLocation').value.trim();
  const desc = $('#reportDescription').value.trim();
  if (!type || !loc || !desc) {
    return showMessage('#reportMsg', 'Select a disaster type and fill in the location and description before submitting.', true);
  }
  try {
    const saved = await send('POST', '/api/reports', { type, loc, sev: $('#reportSeverity').value, description: desc });
    state.reports.push(saved);
    showMessage('#reportMsg', `Report saved. Your reference number is <b>${saved.id}</b>. <a href="#track" data-go="track">Track it</a>.`);
    form.reset();
    renderAll();
  } catch (err) {
    showMessage('#reportMsg', 'Could not save the report. Check that the server is running.', true);
  }
}

async function handleHelp(e) {
  e.preventDefault();
  const form = e.target;
  const needs = $$('#helpForm .chips input:checked').map((i) => i.value);
  const loc = $('#helpLocation').value.trim();
  if (!needs.length || !loc) return showMessage('#helpMsg', 'Choose at least one need and enter your location.', true);

  try {
    const saved = await send('POST', '/api/help-requests', { needs: needs.join(', '), loc, urg: $('#helpUrgency').value });
    state.helps.push(saved);
    showMessage('#helpMsg', `Request recorded. Reference <b>${saved.id}</b>. A coordinator will review it.`);
    form.reset();
    renderAll();
  } catch (err) {
    showMessage('#helpMsg', 'Could not save the request. Check that the server is running.', true);
  }
}
async function handleVolunteer(e) {
  e.preventDefault();
  const skills = $$('#volunteerForm input:checked').map((i) => i.value);
  if (!skills.length) return showMessage('#volunteerMsg', 'Select at least one skill.', true);
    if (!state.user) return showMessage('#volunteerMsg', 'Please log in to save your volunteer profile.', true);
  try { await send('POST', '/api/my-skills', { skills }); }
  catch (err) { return showMessage('#volunteerMsg', 'Could not save your profile.', true); }
  showMessage('#volunteerMsg', `Profile saved: ${skills.join(', ')} · ${$('#volunteerAvailability').value}.`);
}

/* ---------- 7. Actions (FR-05, FR-06, FR-09) ---------- */
async function donate(campaignId) {
  const amount = Number($(`#amount-${campaignId}`).value);
  if (!amount || amount < 100) return toast('Enter an amount of ৳100 or more');

  try {
    const saved = await send('POST', '/api/donations', {
      campaignId, amount, method: $(`#method-${campaignId}`).value,
    });
    state.campaigns.find((c) => c.id === campaignId).raised += amount;
    state.donations.push(saved);
    renderAll();
    toast(`Thank you. ${saved.ref} recorded`);
  } catch (err) {
    toast('Could not save the donation');
  }
}

async function toggleJoin(activityId) {
  if (!state.user) return toast('Please log in to join an activity');
  const joining = !state.joined.has(activityId);
  try {
    await send('POST', `/api/activities/${activityId}/join`, { join: joining });
    if (joining) state.joined.add(activityId); else state.joined.delete(activityId);
    renderAll();
    toast(joining ? 'Joined activity' : 'Left activity');
  } catch (err) {
    toast('Could not update your activity');
  }
}

async function loadJoins() {
  state.joined = new Set();
  if (state.token) {
    try {
      const r = await fetch('/api/my-joins', { headers: { Authorization: 'Bearer ' + state.token } });
      if (r.ok) state.joined = new Set(await r.json());
    } catch (e) {}
  }
  renderAll();
}

async function updateStatus(select) {
  const isReport = select.dataset.kind === 'report';
  const item = (isReport ? state.reports : state.helps)[Number(select.dataset.index)];
  const st = Number(select.value);
  try {
    await send('PATCH', `/api/${isReport ? 'reports' : 'help-requests'}/${item.id}/status`, { st });
    item.st = st;
    toast('Status updated');
  } catch (err) {
    toast('Could not update the status');
  }
  renderAll();
}

async function publishAlert() {
  const text = $('#alertText').value.trim();
  const area = $('#alertArea').value.trim();
  if (!text || !area) return toast('Enter a message and an affected area');
  try {
    const saved = await send('POST', '/api/alerts', { text, area });
    state.alerts.unshift(saved);
    $('#alertText').value = $('#alertArea').value = '';
    renderAll();
    toast('Alert published');
  } catch (err) {
    toast('Could not publish the alert');
  }
}
function saveSession() {
  try { localStorage.setItem('drcpSession', JSON.stringify({ user: state.user, token: state.token })); } catch (e) {}
}
function clearSession() {
  try { localStorage.removeItem('drcpSession'); } catch (e) {}
}
function restoreSession() {
  try {
    const s = JSON.parse(localStorage.getItem('drcpSession') || 'null');
    if (!s || !s.token) return;
    const payload = JSON.parse(atob(s.token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (payload.exp * 1000 < Date.now()) return clearSession();
    state.user = s.user;
    state.token = s.token;
  } catch (e) { clearSession(); }
}
async function toggleUser(i) {
  const u = state.users[i];
  try {
    await send('PATCH', `/api/users/${u.id}/active`, { active: !u.active });
    u.active = !u.active;
    renderAll();
    toast(u.active ? 'User reactivated' : 'User suspended');
  } catch (err) {
    toast('Could not update the user');
  }
}
/* ---------- 8. Start-up ---------- */
document.addEventListener('click', (e) => {
  const t = e.target;
  if (t.closest('[data-go]'))  { e.preventDefault(); go(t.closest('[data-go]').dataset.go); }
  if (t.dataset.join)          toggleJoin(t.dataset.join);
  if (t.dataset.donate)        donate(t.dataset.donate);
  if (t.dataset.user)        toggleUser(Number(t.dataset.user));
});
document.addEventListener('change', (e) => {
  if (e.target.matches('select[data-kind]')) updateStatus(e.target);
});

$('#authForm').addEventListener('submit', handleAuth);
$('#reportForm').addEventListener('submit', handleReport);
$('#helpForm').addEventListener('submit', handleHelp);
$('#volunteerForm').addEventListener('submit', handleVolunteer);
$('#tabLogin').addEventListener('click', () => setAuthMode(false));
$('#tabRegister').addEventListener('click', () => setAuthMode(true));
$('#logout').addEventListener('click', () => { state.user = null; state.token = null; clearSession(); state.joined = new Set(); showMessage('#authMsg', 'You are logged out.'); renderAll(); });
$('#trackSearch').addEventListener('click', () => renderTrack($('#trackRef').value));
$('#trackRef').addEventListener('keydown', (e) => { if (e.key === 'Enter') renderTrack(e.target.value); });
$('#alertPublish').addEventListener('click', publishAlert);

loadData()
  .catch(() => {
    $('main').insertAdjacentHTML('afterbegin',
      '<div class="msg err">Could not load the data folder. Open the project with VS Code Live Server instead of double-clicking index.html.</div>');
  })
  .finally(() => {
    restoreSession();
    loadJoins();
    setAuthMode(false);
    const start = location.hash.slice(1);
    go(VIEWS.includes(start) ? start : 'home');
  });
