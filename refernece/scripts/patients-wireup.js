/* Screen 2A: Patient Directory & Hospital Consent Wire-Up */
function toggleConsentRow(btn, patient, hosp) {
  const next = btn.getAttribute('aria-checked') !== 'true';
  btn.setAttribute('aria-checked', String(next));
  window.showToast(`Consent updated: ${patient} → ${hosp} (${next ? 'GRANTED' : 'REVOKED · HTTP 403'})`);
}

function filterPatients(query) {
  const term = query.toLowerCase();
  document.querySelectorAll('#patientsTable tbody tr').forEach(row => {
    row.style.display = row.textContent.toLowerCase().includes(term) ? '' : 'none';
  });
}
