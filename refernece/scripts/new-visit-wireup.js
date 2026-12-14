/* Screen 3: New Visit Capture, Voice Dictation & Deterministic Safety Checks */
function checkFormAlerts(notify = false) {
  const med = document.getElementById('vMedName').value.trim().toLowerCase();
  const test = document.getElementById('vTest').value.trim().toLowerCase();
  const box = document.getElementById('liveAlertsBox');
  let html = '';
  let count = 0;

  if (med.includes('amoxicillin') || med.includes('ampicillin') || med.includes('penicillin')) {
    count++;
    html += `
      <div class="alert-box danger">
        <div>
          <strong>ALLERGY CLASH ALERT:</strong> Patient has a recorded <strong>penicillin</strong> allergy (Demo Hospital A, 2026-12-01). <strong>${med}</strong> belongs to the penicillin drug group.
        </div>
      </div>`;
  }

  if (test === 'cbc') {
    count++;
    html += `
      <div class="alert-box warning">
        <div>
          <strong>REPEAT TEST ALERT:</strong> A <strong>CBC</strong> was already performed 13 days ago on 2026-12-01 at Demo Hospital A (Result: <strong>normal</strong>).
        </div>
      </div>`;
  }

  box.innerHTML = html;
  updateFactPreview();
  if (notify) {
    window.showToast(count ? `${count} safety alert(s) triggered` : 'No allergy clashes or duplicate tests found');
  }
}

function updateFactPreview() {
  const d = document.getElementById('vDate').value || '2026-12-14';
  const h = window.CareThreadSession.getHospital();
  const r = document.getElementById('vReason').value;
  const diag = document.getElementById('vDiagnosis').value;
  const med = document.getElementById('vMedName').value;
  const dose = document.getElementById('vMedDose').value;
  const status = document.getElementById('vMedStatus').value;
  const allergy = document.getElementById('vAllergy').value;
  const test = document.getElementById('vTest').value;

  const lines = [`On ${d} at ${h}: ${r} — ${diag}.`];
  if (allergy) lines.push(`On ${d} at ${h}: allergy to ${allergy} recorded.`);
  if (med) lines.push(`On ${d} at ${h}: prescribed ${med} ${dose} (${status}).`);
  if (test) lines.push(`On ${d} at ${h}: ${test} test logged.`);
  document.getElementById('factLinesPreview').innerHTML = lines.join('<br>');
}

function loadPresetVisit1() {
  window.CareThreadSession.setSession('Demo Hospital A', 'Dr. Ananya Sen');
  document.getElementById('vDate').value = '2026-12-01';
  document.getElementById('vReason').value = 'fever and cough';
  document.getElementById('vDiagnosis').value = 'respiratory infection';
  document.getElementById('vMedName').value = 'azithromycin';
  document.getElementById('vMedDose').value = '500 mg daily';
  document.getElementById('vAllergy').value = 'penicillin';
  document.getElementById('vTest').value = 'CBC';
  checkFormAlerts();
  window.showToast('Loaded Visit 1 preset (Demo Hospital A)');
}

function loadPresetVisit2() {
  window.CareThreadSession.setSession('Demo Hospital B', 'Dr. Rajesh Roy');
  document.getElementById('vDate').value = '2026-12-14';
  document.getElementById('vReason').value = 'cough follow-up';
  document.getElementById('vDiagnosis').value = 'persistent cough';
  document.getElementById('vMedName').value = 'amoxicillin';
  document.getElementById('vMedDose').value = '500 mg';
  document.getElementById('vAllergy').value = '';
  document.getElementById('vTest').value = 'CBC';
  checkFormAlerts();
  window.showToast('Loaded Visit 2 preset (Demo Hospital B — triggers both alerts)');
}

function dictateField(fieldId) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    document.getElementById(fieldId).value = fieldId === 'vReason' ? 'cough follow-up' : 'persistent cough';
    updateFactPreview();
    window.showToast('Simulated en-IN voice dictation populated field');
    return;
  }
  const rec = new SR();
  rec.lang = 'en-IN';
  rec.onresult = e => {
    document.getElementById(fieldId).value = e.results[0][0].transcript;
    updateFactPreview();
  };
  rec.start();
  window.showToast('Listening (en-IN)...');
}

function simulatePhotoExtract() {
  document.getElementById('vReason').value = 'acute bronchitis follow-up';
  document.getElementById('vDiagnosis').value = 'persistent productive cough';
  document.getElementById('vMedName').value = 'amoxicillin';
  document.getElementById('vMedDose').value = '500 mg TID';
  checkFormAlerts();
  window.showToast('Extracted fields from prescription image (image discarded)');
}

function submitVisitForm(redirectUrl) {
  window.showToast('Saved visit · Memory indexing status: "updating"');
  setTimeout(() => {
    window.location.href = redirectUrl;
  }, 750);
}

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('vMedName')) checkFormAlerts();
});
