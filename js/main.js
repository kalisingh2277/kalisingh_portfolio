// ---------- Footer year ----------
document.getElementById('year').textContent = new Date().getFullYear();

// ---------- Theme toggle ----------
const themeToggle = document.getElementById('themeToggle');
const rootEl = document.documentElement;
// (the inline <head> script already applied the initial theme to avoid a flash)
if (!rootEl.getAttribute('data-theme')) {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  rootEl.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
}
function syncToggleLabel() {
  const isDark = rootEl.getAttribute('data-theme') === 'dark';
  themeToggle.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
}
syncToggleLabel();
themeToggle.addEventListener('click', () => {
  const next = rootEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  rootEl.setAttribute('data-theme', next);
  try { localStorage.setItem('theme', next); } catch (e) {}
  syncToggleLabel();
});

// ---------- Nav scroll state + progress bar ----------
const nav = document.getElementById('nav');
const progressBar = document.getElementById('progressBar');

function onScroll() {
  nav.classList.toggle('scrolled', window.scrollY > 10);
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const pct = docHeight > 0 ? (window.scrollY / docHeight) * 100 : 0;
  progressBar.style.width = pct + '%';
}
document.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// ---------- Mobile nav ----------
const burger = document.getElementById('navBurger');
const navLinks = document.getElementById('navLinks');
burger.addEventListener('click', () => {
  burger.classList.toggle('open');
  navLinks.classList.toggle('open');
});
navLinks.querySelectorAll('a').forEach(a => {
  a.addEventListener('click', () => {
    burger.classList.remove('open');
    navLinks.classList.remove('open');
  });
});

// ---------- Scroll reveal ----------
const revealEls = document.querySelectorAll('.reveal');
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('in-view');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.15, rootMargin: '0px 0px -60px 0px' });
revealEls.forEach(el => revealObserver.observe(el));

// ---------- Stat counters ----------
const statEls = document.querySelectorAll('.stat__num');
const statObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const el = entry.target;
    const target = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const prefix = el.dataset.prefix || '';
    const suffix = el.dataset.suffix || '';
    const duration = 1400;
    const start = performance.now();

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = target * eased;
      el.textContent = prefix + value.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      }) + suffix;
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    statObserver.unobserve(el);
  });
}, { threshold: 0.5 });
statEls.forEach(el => statObserver.observe(el));

// ---------- Project detail modal ----------
const modal = document.getElementById('projectModal');
const modalBody = document.getElementById('modalBody');
const modalPanel = modal.querySelector('.modal__panel');
let lastFocused = null;

function openModal(card) {
  const tpl = card.querySelector('.project__full');
  if (!tpl) return;
  modalBody.innerHTML = tpl.innerHTML;
  modalPanel.setAttribute('aria-label', tpl.dataset.title || 'Project details');
  lastFocused = card.querySelector('.project__cta') || card;
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  modal.querySelector('.modal__close').focus();
}

function closeModal() {
  if (!modal.classList.contains('open')) return;
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  window.setTimeout(() => { modalBody.innerHTML = ''; }, 260);
  if (lastFocused) lastFocused.focus();
}

document.querySelectorAll('[data-project]').forEach(card => {
  card.addEventListener('click', () => openModal(card));
});

modal.querySelectorAll('[data-close]').forEach(el => {
  el.addEventListener('click', closeModal);
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});

// focus trap inside the modal
modal.addEventListener('keydown', (e) => {
  if (e.key !== 'Tab') return;
  const focusables = modal.querySelectorAll('a[href], button:not([disabled])');
  if (!focusables.length) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault(); last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault(); first.focus();
  }
});

// ---------- Certificate cards (whole-card click opens the document) ----------
document.querySelectorAll('.cert').forEach(card => {
  card.addEventListener('click', (e) => {
    // if the click landed on an inner link (View / Verify), let it behave normally
    if (e.target.closest('a')) return;
    const href = card.dataset.href;
    if (href) window.open(href, '_blank', 'noopener');
  });
});

// ---------- Subtle doodle parallax (pointer + scroll) ----------
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const doodles = Array.from(document.querySelectorAll('.doodle'));

if (!reduceMotion && window.matchMedia('(hover: hover)').matches) {
  // give each doodle a different parallax depth
  doodles.forEach((d, i) => { d.dataset.depth = (0.4 + (i % 4) * 0.25).toFixed(2); });

  let targetX = 0, targetY = 0, curX = 0, curY = 0;
  let running = false;

  function loop() {
    curX += (targetX - curX) * 0.06;
    curY += (targetY - curY) * 0.06;
    doodles.forEach(d => {
      const depth = parseFloat(d.dataset.depth);
      d.style.setProperty('--px', (curX * depth * 16).toFixed(2) + 'px');
      d.style.setProperty('--py', (curY * depth * 16).toFixed(2) + 'px');
    });
    // stop the loop once we've essentially reached the target (lets the page go idle)
    if (Math.abs(targetX - curX) > 0.001 || Math.abs(targetY - curY) > 0.001) {
      requestAnimationFrame(loop);
    } else {
      running = false;
    }
  }

  window.addEventListener('mousemove', (e) => {
    targetX = (e.clientX / window.innerWidth - 0.5) * 2;   // -1 .. 1
    targetY = (e.clientY / window.innerHeight - 0.5) * 2;
    if (!running) { running = true; requestAnimationFrame(loop); }
  }, { passive: true });
}
