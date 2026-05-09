/* WorkTrack — Staff Logic */
(function () {
  const user = requireAuth();
  if (!user) return;
  setupSidebar('staff');

  // Populate team filter
  const teamSel = document.getElementById('staff-team');
  DB.teams.forEach(t => { teamSel.innerHTML += `<option value="${t.id}">${t.name}</option>`; });

  renderStaff();

  window.renderStaff = function() {
    const q     = (document.getElementById('staff-search')?.value || '').toLowerCase();
    const teamF = document.getElementById('staff-team')?.value || '';
    let staff = [...DB.staff];
    if (q)     staff = staff.filter(s => s.name.toLowerCase().includes(q));
    if (teamF) staff = staff.filter(s => s.teamId === teamF);

    document.getElementById('staff-count').textContent = `Wadarta: ${staff.length} shaqaale`;

    document.getElementById('staff-body').innerHTML = staff.length === 0
      ? '<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--gray)">Shaqaale la helin</td></tr>'
      : staff.map(s => {
          const badges = { active:'badge-green', leave:'badge-amber', inactive:'badge-gray' };
          const labels = { active:'Active', leave:'Leave', inactive:'Inactive' };
          return `<tr>
            <td><div style="display:flex;align-items:center;gap:9px">
              <div class="avatar ${avColor(s.id)}">${initials(s.name)}</div>
              <span style="font-weight:600">${s.name}</span>
            </div></td>
            <td style="color:var(--gray)">#${s.id.replace('s','')}</td>
            <td><span class="badge badge-blue">${getTeamName(s.teamId)}</span></td>
            <td style="font-weight:600;color:var(--blue)">${fmt(s.salary)}</td>
            <td><span class="badge ${badges[s.status]}">${labels[s.status]}</span></td>
            <td>
              <button class="btn btn-outline btn-sm" onclick="openEdit('${s.id}')">✏️</button>
              <button class="btn btn-danger btn-sm" style="margin-left:4px" onclick="deleteStaff('${s.id}')">🗑️</button>
            </td>
          </tr>`;
        }).join('');
  };

  window.openAdd = function() {
    document.getElementById('modal-title').textContent = '➕ Shaqaale Cusub';
    document.getElementById('edit-id').value = '';
    document.getElementById('sf-fname').value = '';
    document.getElementById('sf-lname').value = '';
    document.getElementById('sf-salary').value = '';
    document.getElementById('sf-status').value = 'active';
    document.getElementById('sf-team').innerHTML = DB.teams.map(t => `<option value="${t.id}">${t.name}</option>`).join('');
    openModal('modal-staff');
  };

  window.openEdit = function(id) {
    const s = getStaff(id);
    if (!s) return;
    document.getElementById('modal-title').textContent = '✏️ Wax Ka Bedel';
    document.getElementById('edit-id').value = id;
    const parts = s.name.split(' ');
    document.getElementById('sf-fname').value  = parts[0] || '';
    document.getElementById('sf-lname').value  = parts.slice(1).join(' ') || '';
    document.getElementById('sf-salary').value = s.salary;
    document.getElementById('sf-status').value = s.status;
    document.getElementById('sf-team').innerHTML = DB.teams.map(t =>
      `<option value="${t.id}" ${t.id===s.teamId?'selected':''}>${t.name}</option>`).join('');
    openModal('modal-staff');
  };

  window.saveStaff = function() {
    const fn  = document.getElementById('sf-fname').value.trim();
    const ln  = document.getElementById('sf-lname').value.trim();
    const sal = parseInt(document.getElementById('sf-salary').value);
    const tid = document.getElementById('sf-team').value;
    const sta = document.getElementById('sf-status').value;
    if (!fn || !sal) { showToast('⚠️ Magaca iyo mushaarku waa waajib!'); return; }

    const editId = document.getElementById('edit-id').value;
    if (editId) {
      const idx = DB.staff.findIndex(s => s.id === editId);
      DB.staff[idx] = { ...DB.staff[idx], name:`${fn} ${ln}`.trim(), salary:sal, teamId:tid, status:sta };
    } else {
      DB.staff.push({ id:`s${DB.nextStaffId++}`, name:`${fn} ${ln}`.trim(), teamId:tid, salary:sal, status:'active' });
    }
    saveDB();
    closeModal('modal-staff');
    renderStaff();
    showToast('✅ Shaqaale la keydinaytay!');
  };

  window.deleteStaff = function(id) {
    if (!confirm('Shaqaalahan tirtiri?')) return;
    DB.staff = DB.staff.filter(s => s.id !== id);
    saveDB(); renderStaff();
    showToast('🗑️ La tirtiraytay');
  };
})();
