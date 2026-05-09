/* ════════════════════════════════════════
   WorkTrack — Dashboard Logic
   ════════════════════════════════════════ */

(function () {
  const user = requireAuth();
  if (!user) return;
  setupSidebar('dashboard');

  const isAdmin  = user.role === 'admin';
  const now      = new Date();
  const todayStr = toDateStr(now);
  const monthKey = getMonthKey(todayStr);

  document.getElementById('page-sub').textContent = `${user.name} · ${isAdmin ? 'Admin' : 'Manager'}`;
  document.getElementById('dash-month-lbl').textContent = MONTHS[now.getMonth()] + ' ' + now.getFullYear();

  render();

  function render() {
    const allStaff  = getFilteredStaff(isAdmin ? null : user.teamId);
    const todayRec  = DB.attendance[todayStr] || {};
    const wd        = getWorkingDays(monthKey);
    const present   = allStaff.filter(s => todayRec[s.id] === 'present').length;
    const absent    = allStaff.filter(s => todayRec[s.id] === 'absent').length;
    const notMarked = allStaff.filter(s => !todayRec[s.id]).length;
    const totalPay  = allStaff.reduce((sum, s) => sum + calcEarned(s.id, monthKey), 0);

    // ── Metrics ──
    document.getElementById('dash-metrics').innerHTML = `
      <div class="metric-card mc-blue">
        <div class="mc-label">👥 Shaqaalaha</div>
        <div class="mc-value">${allStaff.length}</div>
        <div class="mc-sub">${DB.teams.length} koox</div>
      </div>
      <div class="metric-card mc-green">
        <div class="mc-label">✅ Maanta Jira</div>
        <div class="mc-value">${present}</div>
        <div class="mc-sub">${allStaff.length ? Math.round(present/allStaff.length*100) : 0}% xaadiris</div>
      </div>
      <div class="metric-card mc-red">
        <div class="mc-label">❌ Maqan</div>
        <div class="mc-value">${absent}</div>
        <div class="mc-sub">${notMarked} la xusayn</div>
      </div>
      <div class="metric-card mc-amber">
        <div class="mc-label">💰 Mushaar Bishii</div>
        <div class="mc-value" style="font-size:20px">${fmt(totalPay)}</div>
        <div class="mc-sub">${MONTHS[now.getMonth()]} ${now.getFullYear()}</div>
      </div>
    `;

    // ── Teams ──
    const teams = isAdmin ? DB.teams : DB.teams.filter(t => t.id === user.teamId);
    document.getElementById('dash-teams').innerHTML = teams.map(team => {
      const tStaff   = getFilteredStaff(team.id);
      const tPresent = tStaff.filter(s => todayRec[s.id] === 'present').length;
      const pct      = tStaff.length ? Math.round(tPresent / tStaff.length * 100) : 0;
      const color    = pct >= 80 ? '#057a55' : pct >= 50 ? '#92400e' : '#c81e1e';
      const mgr      = DB.managers.find(m => m.teamId === team.id);
      return `
        <div style="padding:14px 16px;border-bottom:1px solid var(--border)">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
            <div>
              <span style="font-size:13px;font-weight:600">${team.name}</span>
              ${mgr ? `<span style="font-size:11px;color:var(--gray);margin-left:6px">${mgr.name}</span>` : ''}
            </div>
            <span style="font-size:13px;font-weight:700;color:${color}">${tPresent}/${tStaff.length}</span>
          </div>
          <div class="progress">
            <div class="progress-fill" style="width:${pct}%;background:${color}"></div>
          </div>
        </div>`;
    }).join('') || '<div style="padding:20px;text-align:center;color:var(--gray)">Koox ma jirto</div>';

    // ── Payroll summary ──
    let payRows = teams.map(team => {
      const tStaff = getFilteredStaff(team.id);
      const pay    = tStaff.reduce((sum, s) => sum + calcEarned(s.id, monthKey), 0);
      return `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid var(--border)">
          <span style="font-size:13px;font-weight:600">${team.name}</span>
          <span style="font-size:13px;font-weight:700;color:var(--blue)">${fmt(pay)}</span>
        </div>`;
    }).join('');
    payRows += `
      <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 16px;background:#eff6ff">
        <span style="font-size:13px;font-weight:700">Wadarta</span>
        <span style="font-size:14px;font-weight:700;color:var(--blue)">${fmt(totalPay)}</span>
      </div>`;
    document.getElementById('dash-payroll').innerHTML = payRows;

    // ── Absent list ──
    const absentList = allStaff.filter(s =>
      todayRec[s.id] === 'absent' ||
      (Object.keys(todayRec).length > 0 && !todayRec[s.id])
    ).slice(0, 10);

    document.getElementById('dash-absent').innerHTML = absentList.length === 0
      ? '<div style="padding:20px;text-align:center;color:var(--gray)">✅ Shaqaalaha oo dhammi waa jiraan!</div>'
      : absentList.map(s => `
          <div style="display:flex;align-items:center;gap:10px;padding:10px 16px;border-bottom:1px solid var(--border)">
            <div class="avatar ${avColor(s.id)}">${initials(s.name)}</div>
            <div style="flex:1">
              <div style="font-size:13px;font-weight:600">${s.name}</div>
              <div style="font-size:11px;color:var(--gray)">${getTeamName(s.teamId)}</div>
            </div>
            <span class="badge badge-red">Maqan</span>
          </div>`).join('');
  }
})();
