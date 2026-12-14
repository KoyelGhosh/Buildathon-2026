/* Screen 2B: Patient Profile, Medication Correction & Forget Me Wire-Up */
let azithroActive = true;

function toggleAzithro() {
  azithroActive = !azithroActive;
  const badge = document.getElementById('azithroStatus');
  const btn = document.getElementById('azithroBtn');
  badge.textContent = azithroActive ? 'active' : 'stopped';
  badge.className = azithroActive ? 'badge badge-success' : 'badge';
  btn.textContent = azithroActive ? 'Stop Medicine' : 'Re-activate';
  window.showToast(`memories.correct() synced: azithromycin is now ${azithroActive ? 'ACTIVE' : 'STOPPED'}`);
}

function updateMedDose(newDose) {
  window.showToast(`Dose updated to "${newDose}" and corrected in memory space`);
}

function eraseAllPatientData() {
  document.getElementById('visitsList').innerHTML =
    '<div class="alert-box neutral"><span>All visit rows deleted from clinical datastore.</span></div>';
  document.getElementById('medsTableBody').innerHTML =
    '<tr><td colspan="5">No medications stored.</td></tr>';
  document.getElementById('allergiesBox').innerHTML =
    '<div class="alert-box neutral"><span>No allergies stored.</span></div>';
  document.getElementById('testsBox').innerHTML =
    '<div class="alert-box neutral"><span>No diagnostic tests stored.</span></div>';
  document.getElementById('visitCountBadge').textContent = '0 Visits';
  window.showToast('Patient history deleted and memory space "patient_101" erased');
}
