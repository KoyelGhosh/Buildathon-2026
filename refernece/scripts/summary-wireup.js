/* Screen 4: 30-Second Doctor Summary & "What do you remember?" Wire-Up */
function runBriefing() {
  const cue = document.getElementById('cueInput').value.trim() || 'general checkup';
  document.getElementById('briefingTerminal').innerHTML = `
    <div class="briefing-heading">// Briefing tailored to cue: "${cue}"</div>
    <div>• <strong>Allergies:</strong> Penicillin (recorded 2026-12-01 at Demo Hospital A).</div>
    <div>• <strong>Prior Episode:</strong> Presented on 2026-12-01 at Demo Hospital A with fever and cough; diagnosed with respiratory infection.</div>
    <div>• <strong>Medications:</strong> Prescribed azithromycin 500 mg daily (active).</div>
    <div>• <strong>Diagnostics:</strong> CBC blood test performed on 2026-12-01 at Demo Hospital A (Result: normal).</div>
  `;
  window.showToast(`Briefing generated for cue "${cue}"`);
}

function quickAsk(question) {
  document.getElementById('askInput').value = question;
  askMemory();
}

function askMemory() {
  const q = document.getElementById('askInput').value.toLowerCase();
  const ans = document.getElementById('askAnswer');
  if (q.includes('allerg') || q.includes('antibiotic')) {
    ans.innerHTML = 'Yes — <strong>penicillin</strong> allergy was recorded on 2026-12-01 at Demo Hospital A. Avoid amoxicillin and ampicillin.';
  } else if (q.includes('hospital a') || q.includes('treatment')) {
    ans.innerHTML = 'At Demo Hospital A (2026-12-01), Rina Das was diagnosed with a <strong>respiratory infection</strong> and prescribed <strong>azithromycin 500 mg daily</strong>.';
  } else if (q.includes('cbc') || q.includes('blood')) {
    ans.innerHTML = 'A <strong>CBC blood test</strong> was performed on 2026-12-01 at Demo Hospital A with a <strong>normal</strong> result (13 days ago).';
  } else {
    ans.innerHTML = 'Rina Das (52) visited Demo Hospital A on 2026-12-01 for fever and cough: penicillin allergy recorded, CBC normal, azithromycin 500 mg daily prescribed.';
  }
  window.showToast('Queried patient memory space');
}
