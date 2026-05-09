/* ════════════════════════════════════════
   WorkTrack — Shared Data & Utilities
   ════════════════════════════════════════ */

const MONTHS = [
  'Janaayo','Febraayo','Maarso','Abriil','May','Juun',
  'Julaay','Ogosto','Sebtember','Oktoobar','Nofember','Desember'
];

// ══════════════════════════════════
// DATABASE (localStorage)
// ══════════════════════════════════
function loadDB() {
  try { return JSON.parse(localStorage.getItem('wt_data')); } catch(e) { return null; }
}

function saveDB() {
  localStorage.setItem('wt_data', JSON.stringify(DB));
}

let DB = loadDB() || {
  teams: [
    { id:'t1', name:'Koox A' },
    { id:'t2', name:'Koox B' },
    { id:'t3', name:'Koox C' },
    { id:'t4', name:'Koox D' },
  ],
  managers: [
    { id:'m1', name:'Axmed Maxamed',    teamId:'t1', password:'mgr123' },
    { id:'m2', name:'Faadumo Omar',     teamId:'t2', password:'mgr123' },
    { id:'m3', name:'Hassan Cabdi',     teamId:'t3', password:'mgr123' },
    { id:'m4', name:'Hodan Xasan',      teamId:'t4', password:'mgr123' },
  ],
  staff: [
    { id:'s1',  name:'Cawo Yuusuf',        teamId:'t1', salary:15000, status:'active' },
    { id:'s2',  name:'Muuse Xirsi',        teamId:'t1', salary:18000, status:'active' },
    { id:'s3',  name:'Zahra Ali',          teamId:'t1', salary:16000, status:'active' },
    { id:'s4',  name:'Nuur Cabdalle',      teamId:'t2', salary:17000, status:'active' },
    { id:'s5',  name:'Ibtisam Daahir',     teamId:'t2', salary:15500, status:'active' },
    { id:'s6',  name:'Bashiir Warsame',    teamId:'t2', salary:19000, status:'active' },
    { id:'s7',  name:'Amina Siciid',       teamId:'t3', salary:16500, status:'active' },
    { id:'s8',  name:'Cabdiraxmaan Jaamac',teamId:'t3', salary:17500, status:'active' },
    { id:'s9',  name:'Sahra Maxamuud',     teamId:'t3', salary:15000, status:'active' },
    { id:'s10', name:'Faarax Iimaan',      teamId:'t4', salary:20000, status:'active' },
    { id:'s11', name:'Layla Cumar',        teamId:'t4', salary:16000, status:'active' },
    { id:'s12', name:'Cumar Sharafow',     teamId:'t4', salary:18500, status:'active' },
  ],
  attendance: {},     // { "2026-05-08": { "s1": "present", "s2": "absent" } }
  nextStaffId:   13,
  nextManagerId:  5,
  nextTeamId:     5,
};

// ══════════════════════════════════
// AUTH
// ══════════════════════════════════
let currentUser = null;

function setCurrentUser(user) {
  currentUser = user;
  sessionStorage.setItem('wt_user', JSON.stringify(user));
}

function getCurrentUser() {
  if (currentUser) return currentUser;
  try { currentUser = JSON.parse(sessionStorage.getItem('wt_user')); } catch(e) {}
  return currentUser;
}

function requireAuth() {
  const user = getCurrentUser();
  if (!user) { window.location.href = '../index.html'; return null; }
  return user;
}

function logout() {
  sessionStorage.removeItem('wt_user');
  currentUser = null;
  window.location.href = '../index.html';
}

// ══════════════════════════════════
// HELPERS
// ══════════════════════════════════
function getTeam(id)    { return DB.teams.find(t => t.id === id); }
function getTeamName(id){ const t = getTeam(id); return t ? t.name : '-'; }
function getManager(id) { return DB.managers.find(m => m.id === id); }
function getStaff(id)   { return DB.staff.find(s => s.id === id); }

function fmt(n) {
  return new Intl.NumberFormat('tr-TR').format(Math.round(n)) + ' ₺';
}

function initials(name) {
  return name.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();
}

function avColor(id) {
  const colors = ['av-1','av-2','av-3','av-4','av-5','av-6','av-7','av-8'];
  const num = parseInt((id || '0').replace(/\D/g, '')) || 0;
  return colors[num % 8];
}

function toDateStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function getMonthKey(dateStr) {
  return (dateStr || toDateStr(new Date())).substring(0, 7);
}

function getWorkingDays(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  let days = 0;
  const total = new Date(y, m, 0).getDate();
  for (let d = 1; d <= total; d++) {
    const day = new Date(y, m-1, d).getDay();
    if (day !== 0 && day !== 6) days++;
  }
  return days;
}

function getStaffAttendance(staffId, monthKey) {
  let present = 0;
  const prefix = monthKey + '-';
  for (const [date, rec] of Object.entries(DB.attendance)) {
    if (!date.startsWith(prefix)) continue;
    if (rec[staffId] === 'present') present += 1;
    else if (rec[staffId] === 'half') present += 0.5;
  }
  return present;
}

function getFilteredStaff(teamId = null) {
  let staff = DB.staff.filter(s => s.status !== 'inactive');
  if (teamId) staff = staff.filter(s => s.teamId === teamId);
  return staff;
}

function calcEarned(staffId, monthKey) {
  const s = getStaff(staffId);
  if (!s) return 0;
  const wd   = getWorkingDays(monthKey);
  const days = getStaffAttendance(staffId, monthKey);
  return wd > 0 ? Math.round((days / wd) * s.salary) : 0;
}

// ══════════════════════════════════
// TOAST
// ══════════════════════════════════
let toastTimer;
function showToast(msg) {
  let t = document.getElementById('toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toast';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.style.display = 'none'; }, 2800);
}

// ══════════════════════════════════
// MODAL HELPERS
// ══════════════════════════════════
function openModal(id)  { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

// ══════════════════════════════════
// MONTH SELECT BUILDER
// ══════════════════════════════════
function buildMonthOptions(selectId, count = 12) {
  const now = new Date();
  let opts = '';
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const val = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
    opts += `<option value="${val}">${MONTHS[d.getMonth()]} ${d.getFullYear()}</option>`;
  }
  const el = document.getElementById(selectId);
  if (el) el.innerHTML = opts;
}

// ══════════════════════════════════
// SIDEBAR: setup user info
// ══════════════════════════════════
function setupSidebar(activePage) {
  const user = getCurrentUser();
  if (!user) return;

  const isAdmin = user.role === 'admin';

  // User info
  const sbName = document.getElementById('sb-name');
  const sbRole = document.getElementById('sb-role');
  const sbAvatar = document.getElementById('sb-avatar');
  if (sbName)   sbName.textContent   = user.name;
  if (sbRole)   sbRole.textContent   = isAdmin ? 'Administrator' : 'Manager';
  if (sbAvatar) sbAvatar.textContent = initials(user.name);

  // Hide admin-only items for managers
  if (!isAdmin) {
    document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'none');
  }

  // Active nav item
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.page === activePage);
  });

  // Date
  const now = new Date();
  const dateEl = document.getElementById('today-date');
  if (dateEl) dateEl.textContent = `${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()}`;
}

// ══════════════════════════════════
// QR CODE — generate simple SVG
// ══════════════════════════════════
function generateQRSVG(text) {
  // Simple visual placeholder — in production use qrcode.js library
  const size = 120;
  const cells = 10;
  const cell  = size / cells;
  let rects   = '';
  // deterministic pattern from text hash
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = ((hash << 5) - hash + text.charCodeAt(i)) | 0;
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const bit = ((hash >> ((r * cells + c) % 32)) & 1);
      if (bit || (r<3&&c<3) || (r<3&&c>6) || (r>6&&c<3)) {
        rects += `<rect x="${c*cell}" y="${r*cell}" width="${cell}" height="${cell}" fill="#111"/>`;
      }
    }
  }
  return `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" style="border:4px solid #111;border-radius:4px;background:white">${rects}</svg>`;
}
