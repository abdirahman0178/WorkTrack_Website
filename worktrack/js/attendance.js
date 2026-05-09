/* ════════════════════════════════════════
   WorkTrack — Attendance Logic
   ════════════════════════════════════════ */

(function () {
  const user = requireAuth();
  if (!user) return;
  setupSidebar('attendance');

  const isAdmin = user.role === 'admin';
  let currentTeamId = isAdmin ? DB.teams[0]?.id : user.teamId;

  // Set today's date
  document.getElementById('att-date').value = toDateStr(new Date());

  buildTeamTabs();
  renderTable();

  // ── Team Tabs ──────────────────────────
  function buildTeamTabs() {
    const teams = isAdmin ? DB.teams : DB.teams.filter(t => t.id === user.teamId);
    document.getElementById('team-tabs').innerHTML = teams.map(t => `
      <button class="section-tab ${t.id === currentTeamId ? 'active' : ''}"
              onclick="switchTeam('${t.id}', this)">${t.name}</button>
    `).join('');
  }

  window.switchTeam = function(tid, btn) {
    currentTeamId = tid;
    document.querySelectorAll('#team-tabs .section-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderTable();
  };

  // ── Render Table ───────────────────────
  window.renderTable = function () {
    const dateStr  = document.getElementById('att-date').value || toDateStr(new Date());
    const monthKey = getMonthKey(dateStr);
    const wd       = getWorkingDays(monthKey);
    const rec      = DB.attendance[dateStr] || {};
    const staff    = getFilteredStaff(currentTeamId);

    // Summary chips
    let present = 0, absent = 0, half = 0;
    staff.forEach(s => {
      if (rec[s.id] === 'present') present++;
      else if (rec[s.id] === 'absent') absent++;
      else if (rec[s.id] === 'half') half++;
    });
    const unmarked = staff.length - present - absent - half;

    document.getElementById('att-summary').innerHTML = `
      <div style="background:#d1fae5;color:#065f46;padding:8px 14px;border-radius:8px;font-size:13px;font-weight:600">✅ Jira: ${present}</div>
      <div style="background:#fee2e2;color:#991b1b;padding:8px 14px;border-radius:8px;font-size:13px;font-weight:600">❌ Maqan: ${absent}</div>
      <div style="background:#fef3c7;color:#92400e;padding:8px 14px;border-radius:8px;font-size:13px;font-weight:600">⏰ Nus-Maalin: ${half}</div>
      <div style="background:#f3f4f6;color:#374151;padding:8px 14px;border-radius:8px;font-size:13px;font-weight:600">❓ La xusayn: ${unmarked}</div>
    `;

    // Table rows
    document.getElementById('att-body').innerHTML = staff.length === 0
      ? '<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--gray)">Shaqaale ma jirto kooxdan</td></tr>'
      : staff.map(s => {
          const status    = rec[s.id] || '';
          const daysPresent = getStaffAttendance(s.id, monthKey);
          const pct       = wd ? Math.round(daysPresent / wd * 100) : 0;
          return `
          <tr>
            <td>
              <div style="display:flex;align-items:center;gap:9px">
                <div class="avatar ${avColor(s.id)}">${initials(s.name)}</div>
                <span style="font-weight:600">${s.name}</span>
              </div>
            </td>
            <td style="color:var(--gray)">#${s.id.replace('s','')}</td>
            <td>
              <div style="display:flex;gap:6px;align-items:center">
                <button class="att-btn ${status==='present'?'present':''}"
                        onclick="setAtt('${s.id}','present','${dateStr}')" title="Jira">✓</button>
                <button class="att-btn ${status==='absent'?'absent':''}"
                        onclick="setAtt('${s.id}','absent','${dateStr}')" title="Maqan">✗</button>
                <button class="att-btn ${status==='half'?'half':''}"
                        onclick="setAtt('${s.id}','half','${dateStr}')" title="Nus-Maalin">½</button>
              </div>
            </td>
            <td>
              <button class="btn btn-outline btn-sm" onclick="showQR('${s.id}')">📱 QR</button>
            </td>
            <td>
              <div style="font-size:12px;color:var(--gray)">${daysPresent} / ${wd} maalin (${pct}%)</div>
              <div class="progress" style="width:80px;margin-top:3px">
                <div class="progress-fill" style="width:${pct}%;background:var(--blue)"></div>
              </div>
            </td>
          </tr>`;
        }).join('');
  };

  // ── Set Attendance ─────────────────────
  window.setAtt = function(staffId, status, dateStr) {
    if (!DB.attendance[dateStr]) DB.attendance[dateStr] = {};
    // Toggle off if same button clicked
    if (DB.attendance[dateStr][staffId] === status) {
      delete DB.attendance[dateStr][staffId];
    } else {
      DB.attendance[dateStr][staffId] = status;
    }
    saveDB();
    renderTable();
  };

  // ── Mark All ───────────────────────────
  window.markAll = function(status) {
    const dateStr = document.getElementById('att-date').value || toDateStr(new Date());
    if (!DB.attendance[dateStr]) DB.attendance[dateStr] = {};
    const staff = getFilteredStaff(currentTeamId);
    staff.forEach(s => { DB.attendance[dateStr][s.id] = status; });
    saveDB();
    renderTable();
    showToast(status === 'present' ? '✅ Dhammaan Jira ku xusay!' : '❌ Dhammaan Maqan ku xusay!');
  };

  // ── Save ───────────────────────────────
  window.saveAttendance = function() {
    saveDB();
    showToast('✅ Xaadiris la keydinaytay!');
  };

  // ── QR Code ────────────────────────────
  window.openQRScanner = function() {
    const staff = getFilteredStaff(currentTeamId);
    document.getElementById('qr-staff-list').innerHTML = staff.map(s => `
      <div style="text-align:center;padding:12px;background:#f9fafb;border-radius:8px;border:1px solid var(--border)">
        <div style="margin-bottom:8px">${generateQRSVG(s.id)}</div>
        <div style="font-size:12px;font-weight:600">${s.name}</div>
        <button class="btn btn-green btn-sm" style="margin-top:6px"
                onclick="qrMark('${s.id}')">✅ Xaadiriso</button>
      </div>
    `).join('');
    openModal('modal-qr');
  };

  window.showQR = function(staffId) {
    const s = getStaff(staffId);
    if (!s) return;
    const win = window.open('', '_blank', 'width=300,height=320');
    win.document.write(`
      <html><body style="text-align:center;font-family:sans-serif;padding:20px">
        <h3>${s.name}</h3>
        <p style="color:#6b7280;font-size:12px">${getTeamName(s.teamId)} · #${staffId.replace('s','')}</p>
        ${generateQRSVG(staffId)}
        <p style="font-size:11px;color:#9ca3af;margin-top:8px">WorkTrack QR</p>
      </body></html>
    `);
    win.document.close();
  };

  window.qrMark = function(staffId) {
    const dateStr = document.getElementById('att-date').value || toDateStr(new Date());
    if (!DB.attendance[dateStr]) DB.attendance[dateStr] = {};
    DB.attendance[dateStr][staffId] = 'present';
    saveDB();
    renderTable();
    const s = getStaff(staffId);
    showToast(`✅ ${s?.name} — Xaadiriyay!`);
  };

})();
