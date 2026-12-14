/* Screen 1: Hospital Doctor Login Session Wire-Up */
function loginAs(hospital, doctor, redirectPath) {
  window.CareThreadSession.setSession(hospital, doctor);
  window.showToast(`Authenticated as ${doctor} at ${hospital}`);
  setTimeout(() => {
    window.location.href = redirectPath;
  }, 600);
}
