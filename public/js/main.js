// ===== Zenvanta — client script =====
(() => {
  const tabs = ['home', 'about', 'services', 'contact'];
  const nav = document.getElementById('nav');
  const navLinks = document.getElementById('navLinks');
  const navToggle = document.getElementById('navToggle');

  document.getElementById('year').textContent = new Date().getFullYear();

  // ---- Reveal on scroll ----
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.isIntersecting && (e.target.classList.add('in'), io.unobserve(e.target))),
    { threshold: 0.12 }
  );
  const observeReveals = (root) => root.querySelectorAll('.reveal:not(.in)').forEach((el) => io.observe(el));

  // ---- Animated counters ----
  let counted = false;
  function runCounters() {
    if (counted) return;
    counted = true;
    document.querySelectorAll('[data-count]').forEach((el) => {
      const target = +el.dataset.count;
      const start = performance.now();
      const step = (t) => {
        const p = Math.min((t - start) / 1400, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  // ---- Tab routing (hash based, so back/forward and shared links work) ----
  function showTab(id) {
    if (!tabs.includes(id)) id = 'home';
    document.querySelectorAll('.tab').forEach((s) => s.classList.toggle('active', s.id === id));
    navLinks.querySelectorAll('a').forEach((a) => a.classList.toggle('active', a.dataset.tab === id));
    const section = document.getElementById(id);
    observeReveals(section);
    if (id === 'home') runCounters();
    window.scrollTo(0, 0);
    document.title = (id === 'home' ? '' : section.querySelector('.eyebrow')?.textContent + ' | ') + 'Zenvanta Sustainable Energy Solutions Pvt Ltd';
  }

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[data-tab]');
    if (!link) return;
    e.preventDefault();
    // Preselect a service when coming from a service card
    if (link.dataset.service) document.getElementById('service').value = link.dataset.service;
    const id = link.dataset.tab;
    if (location.hash !== '#' + id) history.pushState(null, '', '#' + id);
    showTab(id);
    closeMenu();
  });
  window.addEventListener('popstate', () => showTab(location.hash.slice(1)));
  showTab(location.hash.slice(1));

  // ---- Navbar ----
  window.addEventListener('scroll', () => nav.classList.toggle('scrolled', window.scrollY > 10), { passive: true });
  function closeMenu() {
    navLinks.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
  }
  navToggle.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(open));
  });

  // ---- Contact form ----
  const form = document.getElementById('contactForm');
  const statusEl = document.getElementById('formStatus');
  const submitBtn = document.getElementById('submitBtn');

  const rules = {
    name: (v) => (v.trim().length >= 2 ? '' : 'Please enter your full name.'),
    email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Please enter a valid email address.'),
    phone: (v) => (/^\d{10,13}$/.test(v.replace(/[\s\-()+]/g, '')) ? '' : 'Please enter a valid phone number (10–13 digits).'),
  };

  function setError(name, msg) {
    const el = form.querySelector(`.error[data-for="${name}"]`);
    if (el) el.textContent = msg || '';
    form.elements[name]?.closest('.field')?.classList.toggle('invalid', !!msg);
  }

  Object.keys(rules).forEach((name) => {
    form.elements[name].addEventListener('blur', (e) => setError(name, rules[name](e.target.value)));
    form.elements[name].addEventListener('input', (e) => {
      if (e.target.closest('.field').classList.contains('invalid')) setError(name, rules[name](e.target.value));
    });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    statusEl.className = 'form__status';
    statusEl.textContent = '';

    let valid = true;
    for (const [name, check] of Object.entries(rules)) {
      const msg = check(form.elements[name].value);
      setError(name, msg);
      if (msg) valid = false;
    }
    if (!valid) return form.querySelector('.invalid input')?.focus();

    // Posted as a normal form to "/": on Netlify, Netlify Forms stores it;
    // when running locally, server.js saves it to data/contacts.json.
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending…';
    try {
      const res = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form)).toString(),
      });
      if (!res.ok) throw new Error('Sorry, your enquiry could not be sent. Please call or email us instead.');
      form.reset();
      statusEl.className = 'form__status ok';
      statusEl.textContent = '✅ Thank you! Our team will contact you shortly.';
    } catch (err) {
      statusEl.className = 'form__status err';
      statusEl.textContent = err.message === 'Failed to fetch' ? 'Could not reach the server. Please try again.' : err.message;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit Enquiry';
    }
  });
})();
