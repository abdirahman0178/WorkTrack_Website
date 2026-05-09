/* WorkTrack — Payroll Logic */
(function () {
  const user = requireAuth();
  if (!user) return;
  setupSidebar('payroll');
  const isAdmin = user.role === 'admin';

  buildMonthOptions('pay-month');
  const teamSel = document.getElementById('pay-team');
  if (isAdmin) {
    DB.teams.forEach(t => { teamSel.innerHTML += `<option value="${t.id}">${t.name}</option>`; });
  } else {
    teamSel.value = user.teamId;
    teamSel.disabled = true;
    // add only their team
    teamSel.innerHTML = `<option value="${user.teamId}">${getTeamName(user.teamId)}</option>`;
  }

  renderPayroll();

  window.renderPayroll = function() {
    const monthKey = document.getElementById('pay-month').value;
    const teamF    = isAdmin ? document.getElementById('pay-team').value : user.teamId;
    const [y, m]   = monthKey.split('-').map(Number);
    const wd       = getWorkingDays(monthKey);

    let staff = DB.staff.filter(s => s.status !== 'inactive');
    if (teamF) staff = staff.filter(s => s.teamId === teamF);

    const totalFull = staff.reduce((a, s) => a + s.salary, 0);
    const totalEarned = staff.reduce((a, s) => a + calcEarned(s.id, monthKey), 0);
    const totalDeduct = totalFull - totalEarned;
    const avgAtt = staff.length ? Math.round(staff.reduce((a,s)=>{
      const days = getStaffAttendance(s.id, monthKey);
      return a + (wd ? days/wd*100 : 0);
    }, 0) / staff.length) : 0;

    document.getElementById('pay-metrics').innerHTML = `
      <div class="metric-card mc-blue"><div class="mc-label">👥 Shaqaale</div><div class="mc-value">${staff.length}</div></div>
      <div class="metric-card mc-amber"><div class="mc-label">💰 Mushaar Buuxa</div><div class="mc-value" style="font-size:18px">${fmt(totalFull)}</div></div>
      <div class="metric-card mc-green"><div class="mc-label">✅ La Xisaabiyay</div><div class="mc-value" style="font-size:18px">${fmt(totalEarned)}</div></div>
      <div class="metric-card mc-red"><div class="mc-label">📉 Goosasho</div><div class="mc-value" style="font-size:18px">${fmt(totalDeduct)}</div></div>
    `;
    document.getElementById('pay-subtitle').textContent =
      `${MONTHS[m-1]} ${y} · ${wd} maalin shaqo · Celcelis xaadiris: ${avgAtt}%`;

    document.getElementById('pay-body').innerHTML = staff.length === 0
      ? '<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--gray)">Shaqaale ma jirto</td></tr>'
      : staff.map(s => {
          const days   = getStaffAttendance(s.id, monthKey);
          const pct    = wd ? Math.round(days/wd*100) : 0;
          const earned = calcEarned(s.id, monthKey);
          const badge  = pct >= 90 ? 'badge-green' : pct >= 60 ? 'badge-amber' : 'badge-red';
          const label  = pct >= 90 ? 'Wanaagsan' : pct >= 60 ? 'Dhexdhexaad' : 'Hooseeya';
          return `<tr>
            <td><div style="display:flex;align-items:center;gap:9px">
              <div class="avatar ${avColor(s.id)}">${initials(s.name)}</div>
              <span style="font-weight:600">${s.name}</span>
            </div></td>
            <td><span class="badge badge-blue">${getTeamName(s.teamId)}</span></td>
            <td>${days} / ${wd} <span style="color:var(--gray);font-size:11px">(${pct}%)</span></td>
            <td style="font-weight:600">${fmt(s.salary)}</td>
            <td style="font-weight:700;color:var(--blue)">${fmt(earned)}</td>
            <td><span class="badge ${badge}">${label}</span></td>
          </tr>`;
        }).join('') +
        `<tr style="background:#eff6ff;font-weight:700">
          <td colspan="4" style="text-align:right;padding-right:16px">Wadarta:</td>
          <td style="color:var(--blue);font-size:15px">${fmt(totalEarned)}</td>
          <td></td>
        </tr>`;
  };

  window.exportCSV = function() {
    const monthKey = document.getElementById('pay-month').value;
    const [y, m]   = monthKey.split('-').map(Number);
    const wd       = getWorkingDays(monthKey);
    const teamF    = isAdmin ? document.getElementById('pay-team').value : user.teamId;
    let staff = DB.staff.filter(s => s.status !== 'inactive');
    if (teamF) staff = staff.filter(s => s.teamId === teamF);

    let csv = '\uFEFF'; // BOM for Excel
    csv += 'Magaca,Koox,Maalin Joogay,Mushaar Buuxa (TL),La Xisaabiyay (TL),Goosasho (TL)\n';
    staff.forEach(s => {
      const days   = getStaffAttendance(s.id, monthKey);
      const earned = calcEarned(s.id, monthKey);
      csv += `"${s.name}","${getTeamName(s.teamId)}",${days},${s.salary},${earned},${s.salary - earned}\n`;
    });

    const blob = new Blob([csv], { type:'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url;
    a.download = `WorkTrack_Mushaar_${MONTHS[m-1]}_${y}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('📥 CSV la soo dejiyay!');
  };
})();
