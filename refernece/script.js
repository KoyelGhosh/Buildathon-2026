/* ==========================================================================
   CARETHREAD INTERACTION & MOTION ENGINE (script.js)
   - Light/Dark Theme Persistence & Active Hospital Session
   - Responsive Mobile Nav Drawer
   - Radial Mouse-Tracking Card Hover Spotlight
   - Scroll-Triggered Zoom-In / Zoom-Out & Parallax Engine
   ========================================================================== */

(function () {
  const htmlEl = document.documentElement;
  const themeToggle = document.getElementById('themeToggle');
  const themeLabel = document.getElementById('themeLabel');
  const themeIcon = document.getElementById('themeIcon');

  function applyTheme(mode) {
    if (mode === 'dark') {
      htmlEl.classList.remove('light');
      htmlEl.classList.add('dark');
      if (themeLabel) themeLabel.textContent = 'Light';
      if (themeIcon) themeIcon.textContent = '☀';
    } else {
      htmlEl.classList.remove('dark');
      htmlEl.classList.add('light');
      if (themeLabel) themeLabel.textContent = 'Dark';
      if (themeIcon) themeIcon.textContent = '☾';
    }
    localStorage.setItem('carethread_theme', mode);
  }

  applyTheme(localStorage.getItem('carethread_theme') || 'light');

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const next = htmlEl.classList.contains('dark') ? 'light' : 'dark';
      applyTheme(next);
    });
  }

  // Collapsible Left Sidebar: hamburger menu logo expands/collapses the rail
  const sidebarToggle = document.getElementById('mobileMenuBtn');
  if (sidebarToggle) {
    function setSidebarExpanded(expanded) {
      document.body.classList.toggle('sidebar-expanded', expanded);
      sidebarToggle.setAttribute('aria-expanded', String(expanded));
      sidebarToggle.setAttribute('aria-label', expanded ? 'Collapse sidebar' : 'Expand sidebar');
      localStorage.setItem('carethread_sidebar_expanded', expanded ? 'true' : 'false');
    }
    setSidebarExpanded(localStorage.getItem('carethread_sidebar_expanded') === 'true');
    sidebarToggle.addEventListener('click', () => {
      setSidebarExpanded(!document.body.classList.contains('sidebar-expanded'));
    });
  }

  // Hospital Session Persistence
  window.CareThreadSession = {
    getHospital() {
      return localStorage.getItem('carethread_hospital') || 'Demo Hospital A';
    },
    getDoctor() {
      return localStorage.getItem('carethread_doctor') || 'Dr. Ananya Sen';
    },
    setSession(hospital, doctor) {
      localStorage.setItem('carethread_hospital', hospital);
      if (doctor) localStorage.setItem('carethread_doctor', doctor);
      this.syncUI();
    },
    syncUI() {
      const hosp = this.getHospital();
      const label = document.getElementById('sessionHospitalLabel');
      if (label) label.textContent = hosp;
      document.querySelectorAll('[data-current-hospital]').forEach(el => {
        el.textContent = hosp;
      });
    }
  };
  window.CareThreadSession.syncUI();

  // Radial Hover Spotlight on every .card
  function bindCardSpotlights() {
    document.querySelectorAll('.card').forEach(card => {
      card.addEventListener('mousemove', e => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        card.style.setProperty('--mouse-x', `${x}px`);
        card.style.setProperty('--mouse-y', `${y}px`);
      });
    });
  }
  bindCardSpotlights();

  // Scroll Choreography: Zoom-In / Zoom-Out Reveals
  const scrollElements = document.querySelectorAll('[data-scroll]');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
          } else if (entry.target.dataset.scrollRepeat === 'true') {
            entry.target.classList.remove('is-visible');
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );
    scrollElements.forEach(el => observer.observe(el));
  } else {
    scrollElements.forEach(el => el.classList.add('is-visible'));
  }

  // Lightweight RequestAnimationFrame Parallax Engine
  const parallaxNodes = document.querySelectorAll('[data-parallax]');
  if (parallaxNodes.length > 0) {
    let ticking = false;
    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          window.requestAnimationFrame(() => {
            const scrollY = window.scrollY;
            parallaxNodes.forEach(node => {
              const speed = parseFloat(node.dataset.parallax) || 0.08;
              const offset = Math.max(-36, Math.min(36, scrollY * speed));
              node.style.transform = `translate3d(0, ${offset}px, 0)`;
            });
            ticking = false;
          });
          ticking = true;
        }
      },
      { passive: true }
    );
  }

  // Toast Notification Helper
  let toastTimer;
  window.showToast = function (msg) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
  };
})();
