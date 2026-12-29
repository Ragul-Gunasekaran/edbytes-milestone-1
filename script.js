(() => {
  const RAW_TEMPLATE = [
    'I am starting a free, project-based EdBytes internship in [your domain]. I plan to practise [one skill] by building [one project goal]. I will share what I learn as I complete the guided tasks.',
    '',
    '#EdBytes'
  ].join('\n');

  const STORAGE_KEYS = {
    theme: 'edbytes_m1_theme',
    checks: 'edbytes_m1_checks'
  };

  // --- Theme management ---
  const themeToggle = document.getElementById('themeToggle');
  const rootEl = document.documentElement;

  function applyTheme(theme) {
    if (theme === 'dark') {
      rootEl.setAttribute('data-theme', 'dark');
    } else {
      rootEl.removeAttribute('data-theme');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem(STORAGE_KEYS.theme);
    } catch {
      saved = null;
    }
    if (saved === 'dark' || saved === 'light') {
      applyTheme(saved);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      applyTheme('dark');
    }
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const isDark = rootEl.getAttribute('data-theme') === 'dark';
      applyTheme(isDark ? 'light' : 'dark');
    });
  }

  initTheme();

  // --- Responsive navigation drawer ---
  const menuToggle = document.getElementById('menuToggle');
  const primaryNav = document.getElementById('primaryNav');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));

  function setMenuOpen(open) {
    if (!menuToggle || !primaryNav) return;
    menuToggle.setAttribute('aria-expanded', String(open));
    primaryNav.classList.toggle('is-open', open);
  }

  if (menuToggle && primaryNav) {
    menuToggle.addEventListener('click', () => {
      const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!expanded);
    });

    navLinks.forEach((link) => {
      link.addEventListener('click', () => setMenuOpen(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    });

    document.addEventListener('click', (event) => {
      if (!primaryNav.classList.contains('is-open')) return;
      const target = event.target;
      if (target instanceof Node && !primaryNav.contains(target) && !menuToggle.contains(target)) {
        setMenuOpen(false);
      }
    });
  }

  // --- Scroll progress bar & active section tracking ---
  const scrollProgressBar = document.getElementById('scrollProgressBar');
  const sections = Array.from(document.querySelectorAll('main section[id]'));

  function updateScrollProgress() {
    if (!scrollProgressBar) return;
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
    scrollProgressBar.style.width = `${pct.toFixed(1)}%`;
  }

  function setActiveNav(sectionId) {
    navLinks.forEach((link) => {
      const matches = link.getAttribute('href') === `#${sectionId}`;
      link.classList.toggle('active', matches);
    });
  }

  window.addEventListener('scroll', updateScrollProgress, { passive: true });
  updateScrollProgress();

  if ('IntersectionObserver' in window && sections.length > 0) {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveNav(visible[0].target.id);
        }
      },
      {
        rootMargin: '-20% 0px -65% 0px',
        threshold: [0.05, 0.25, 0.5]
      }
    );
    sections.forEach((sec) => observer.observe(sec));
  }

  // --- LinkedIn URL shape checker ---
  const urlInput = document.getElementById('urlCheckerInput');
  const urlResult = document.getElementById('urlCheckerResult');
  const clearUrlBtn = document.getElementById('clearUrlBtn');

  function evaluateLinkedInUrl(rawValue) {
    if (!urlResult) return;
    const trimmed = rawValue.trim();
    urlResult.className = 'validator-result';

    if (!trimmed) {
      urlResult.textContent = 'Enter a URL above to check its format.';
      return;
    }

    let parsed;
    try {
      parsed = new URL(trimmed);
    } catch {
      urlResult.classList.add('is-error');
      urlResult.textContent = 'Invalid URL format. Paste a full https:// link copied from LinkedIn.';
      return;
    }

    if (parsed.protocol !== 'https:') {
      urlResult.classList.add('is-error');
      urlResult.textContent = 'Expected an HTTPS URL (https://...).';
      return;
    }

    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname;

    if (!host.endsWith('linkedin.com')) {
      urlResult.classList.add('is-warning');
      urlResult.textContent = 'This does not point to linkedin.com. Deliverable must be a public HTTPS LinkedIn post link.';
      return;
    }

    if (/^\/in\//i.test(path)) {
      urlResult.classList.add('is-error');
      urlResult.textContent = 'This looks like a LinkedIn profile URL (/in/...). Copy the individual post link instead.';
      return;
    }

    if (/^\/company\//i.test(path)) {
      urlResult.classList.add('is-error');
      urlResult.textContent = 'This looks like a LinkedIn company page URL (/company/...). Copy the individual post link instead.';
      return;
    }

    if (/^\/posts\//i.test(path) || /^\/feed\/update\/urn:li:activity:/i.test(path)) {
      urlResult.classList.add('is-valid');
      urlResult.textContent = 'Valid individual LinkedIn post URL pattern. Verify it opens cleanly in a private browser window before submitting.';
      return;
    }

    urlResult.classList.add('is-warning');
    urlResult.textContent = 'LinkedIn link detected, but verify it opens a single public post directly (normally /posts/... or /feed/update/urn:li:activity:...).';
  }

  if (urlInput) {
    urlInput.addEventListener('input', () => evaluateLinkedInUrl(urlInput.value));
  }

  if (clearUrlBtn && urlInput) {
    clearUrlBtn.addEventListener('click', () => {
      urlInput.value = '';
      evaluateLinkedInUrl('');
      urlInput.focus();
    });
  }

  // --- Interactive LinkedIn announcement template composer ---
  const domainInput = document.getElementById('domainInput');
  const skillInput = document.getElementById('skillInput');
  const goalInput = document.getElementById('goalInput');
  const draftTextarea = document.getElementById('draftPreviewTextarea');
  const draftDiagnostics = document.getElementById('draftDiagnostics');
  const copyFeedback = document.getElementById('copyFeedback');
  const copyRawTemplateBtn = document.getElementById('copyRawTemplateBtn');
  const copyDraftBtn = document.getElementById('copyDraftBtn');
  const resetTemplateBtn = document.getElementById('resetTemplateBtn');

  let toastTimer = null;

  function showToast(message) {
    if (!copyFeedback) return;
    copyFeedback.textContent = message;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      copyFeedback.textContent = '';
    }, 2600);
  }

  async function copyText(text, label) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const helper = document.createElement('textarea');
        helper.value = text;
        helper.setAttribute('readonly', '');
        helper.style.position = 'absolute';
        helper.style.left = '-9999px';
        document.body.appendChild(helper);
        helper.select();
        document.execCommand('copy');
        document.body.removeChild(helper);
      }
      showToast(`${label} copied to clipboard.`);
    } catch {
      showToast('Unable to access clipboard automatically — select and copy the text manually.');
    }
  }

  function buildTemplateText() {
    const domain = domainInput && domainInput.value.trim() ? domainInput.value.trim() : '[your domain]';
    const skill = skillInput && skillInput.value.trim() ? skillInput.value.trim() : '[one skill]';
    const goal = goalInput && goalInput.value.trim() ? goalInput.value.trim() : '[one project goal]';

    return [
      `I am starting a free, project-based EdBytes internship in ${domain}. I plan to practise ${skill} by building ${goal}. I will share what I learn as I complete the guided tasks.`,
      '',
      '#EdBytes'
    ].join('\n');
  }

  function renderDiagnostics(text) {
    if (!draftDiagnostics) return;
    const items = [];

    const hasPlaceholders = /\[(your domain|one skill|one project goal)\]/i.test(text);
    items.push({
      ok: !hasPlaceholders,
      text: hasPlaceholders
        ? 'Replace every bracketed placeholder ([your domain], [one skill], [one project goal]) before publishing.'
        : 'All bracketed placeholders have been replaced.'
    });

    const hasTag = /#EdBytes\b/i.test(text);
    items.push({
      ok: hasTag,
      text: hasTag ? 'Includes #EdBytes.' : 'Include #EdBytes in your post.'
    });

    const hasEdBytesWord = /\bedbytes\b/i.test(text);
    items.push({
      ok: hasEdBytesWord,
      text: hasEdBytesWord ? 'Mentions EdBytes.' : 'Mention EdBytes in your own words.'
    });

    const sensitiveEmail = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(text);
    const sensitivePhone = /(?:\+?\d[\s-]?){7,}/.test(text);
    const prohibitedClaim = /\b(stipend|salary|guaranteed job|guaranteed placement|employed)\b/i.test(text);

    if (sensitiveEmail || sensitivePhone) {
      items.push({
        ok: false,
        text: 'Warning: Remove any email address or phone number before publishing publicly.'
      });
    }
    if (prohibitedClaim) {
      items.push({
        ok: false,
        text: 'Warning: Do not claim employment, a stipend, or guaranteed placement.'
      });
    }

    draftDiagnostics.replaceChildren();
    items.forEach((item) => {
      const div = document.createElement('div');
      div.className = `diag-item ${item.ok ? 'ok' : 'warn'}`;
      div.textContent = item.text;
      draftDiagnostics.appendChild(div);
    });
  }

  function syncDraftFromInputs() {
    if (!draftTextarea) return;
    const generated = buildTemplateText();
    draftTextarea.value = generated;
    renderDiagnostics(generated);
  }

  if (draftTextarea) {
    draftTextarea.value = RAW_TEMPLATE;
    renderDiagnostics(RAW_TEMPLATE);

    [domainInput, skillInput, goalInput].forEach((input) => {
      if (input) {
        input.addEventListener('input', syncDraftFromInputs);
      }
    });

    draftTextarea.addEventListener('input', () => {
      renderDiagnostics(draftTextarea.value);
    });
  }

  if (copyRawTemplateBtn) {
    copyRawTemplateBtn.addEventListener('click', () => copyText(RAW_TEMPLATE, 'Original template'));
  }

  if (copyDraftBtn && draftTextarea) {
    copyDraftBtn.addEventListener('click', () => copyText(draftTextarea.value, 'Draft post'));
  }

  if (resetTemplateBtn && draftTextarea) {
    resetTemplateBtn.addEventListener('click', () => {
      if (domainInput) domainInput.value = '';
      if (skillInput) skillInput.value = '';
      if (goalInput) goalInput.value = '';
      draftTextarea.value = RAW_TEMPLATE;
      renderDiagnostics(RAW_TEMPLATE);
      showToast('Template reset to original wording.');
    });
  }

  // --- Interactive checklists with local persistence ---
  const checkboxes = Array.from(document.querySelectorAll('input[data-check-id]'));
  const completionCount = document.getElementById('completionCount');
  const completionProgress = document.getElementById('completionProgress');
  const privacyCount = document.getElementById('privacyCount');
  const privacyProgress = document.getElementById('privacyProgress');
  const resetCompletionBtn = document.getElementById('resetCompletionBtn');
  const resetPrivacyBtn = document.getElementById('resetPrivacyBtn');

  function loadCheckState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.checks);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveCheckState(state) {
    try {
      localStorage.setItem(STORAGE_KEYS.checks, JSON.stringify(state));
    } catch {
      // Ignore storage failures
    }
  }

  function updateChecklistProgress() {
    const compBoxes = checkboxes.filter((cb) => cb.dataset.checkId.startsWith('comp-'));
    const privBoxes = checkboxes.filter((cb) => cb.dataset.checkId.startsWith('priv-'));

    const compDone = compBoxes.filter((cb) => cb.checked).length;
    const privDone = privBoxes.filter((cb) => cb.checked).length;

    if (completionCount) {
      completionCount.textContent = `${compDone} of ${compBoxes.length} completed`;
    }
    if (completionProgress && compBoxes.length > 0) {
      completionProgress.style.width = `${(compDone / compBoxes.length) * 100}%`;
    }

    if (privacyCount) {
      privacyCount.textContent = `${privDone} of ${privBoxes.length} verified`;
    }
    if (privacyProgress && privBoxes.length > 0) {
      privacyProgress.style.width = `${(privDone / privBoxes.length) * 100}%`;
    }
  }

  function initChecklists() {
    const state = loadCheckState();
    checkboxes.forEach((cb) => {
      const id = cb.dataset.checkId;
      cb.checked = Boolean(state[id]);
      cb.addEventListener('change', () => {
        const nextState = loadCheckState();
        nextState[id] = cb.checked;
        saveCheckState(nextState);
        updateChecklistProgress();
      });
    });
    updateChecklistProgress();
  }

  function resetChecklistGroup(prefix) {
    const state = loadCheckState();
    checkboxes
      .filter((cb) => cb.dataset.checkId.startsWith(prefix))
      .forEach((cb) => {
        cb.checked = false;
        delete state[cb.dataset.checkId];
      });
    saveCheckState(state);
    updateChecklistProgress();
  }

  if (resetCompletionBtn) {
    resetCompletionBtn.addEventListener('click', () => resetChecklistGroup('comp-'));
  }
  if (resetPrivacyBtn) {
    resetPrivacyBtn.addEventListener('click', () => resetChecklistGroup('priv-'));
  }

  initChecklists();
})();
