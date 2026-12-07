const themeButton = document.querySelector('[data-theme-toggle]');
if (themeButton) {
  const root = document.documentElement;
  const themeLabel = themeButton.querySelector('[data-theme-label]');
  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  const nextTheme = () => (root.dataset.theme || (systemTheme.matches ? 'dark' : 'light')) === 'dark' ? 'light' : 'dark';
  const updateThemeButton = () => {
    const next = nextTheme();
    themeLabel.textContent = next === 'dark' ? 'Dark' : 'Light';
    themeButton.setAttribute('aria-label', `Switch to ${next} theme`);
  };

  try {
    const saved = localStorage.getItem('chouket-theme');
    if (saved === 'light' || saved === 'dark') root.dataset.theme = saved;
  } catch { /* storage may be unavailable */ }
  updateThemeButton();
  systemTheme.addEventListener('change', updateThemeButton);
  themeButton.addEventListener('click', () => {
    const next = nextTheme();
    root.dataset.theme = next;
    try { localStorage.setItem('chouket-theme', next); } catch { /* storage may be unavailable */ }
    updateThemeButton();
  });
}

const tabs = [...document.querySelectorAll('[role="tab"]')];
const activateTab = target => {
  tabs.forEach(tab=>{
    const selected = tab===target;
    tab.setAttribute('aria-selected',String(selected));
    tab.tabIndex = selected ? 0 : -1;
    const panel = document.getElementById(tab.getAttribute('aria-controls'));
    if (panel) panel.hidden = !selected;
  });
};
tabs.forEach((tab,index)=>{
  tab.addEventListener('click',()=>activateTab(tab));
  tab.addEventListener('keydown', event=>{
    let next = index;
    if (event.key==='ArrowRight') next=(index+1)%tabs.length;
    else if (event.key==='ArrowLeft') next=(index+tabs.length-1)%tabs.length;
    else if (event.key==='Home') next=0;
    else if (event.key==='End') next=tabs.length-1;
    else return;
    event.preventDefault();activateTab(tabs[next]);tabs[next].focus();
  });
});

const action = document.getElementById('demo-action');
const form = document.getElementById('demo-form');
if (action && form) {
  const actionFeedback = document.getElementById('demo-action-feedback');
  const formFeedback = document.getElementById('demo-form-feedback');
  action.addEventListener('click', () => {
    actionFeedback.textContent = 'Primary action clicked. This is an interactive demonstration.';
  });
  form.addEventListener('input', () => {
    formFeedback.textContent = '';
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    formFeedback.textContent = 'Form validated locally. Nothing was sent or saved.';
  });
}

const dashboardLinks = document.querySelectorAll('.app-nav a');
if (dashboardLinks.length) {
  const updateDashboardLocation = () => {
    const hash = location.hash || '#overview';
    for (const link of dashboardLinks) {
      if (link.hash === hash) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  };
  window.addEventListener('hashchange', updateDashboardLocation);
  updateDashboardLocation();
}

const showroomHeader = document.querySelector('.showroom-header');
if (showroomHeader) {
  const navigation = showroomHeader.querySelector('.ck-section-nav');
  const links = Array.from(navigation.querySelectorAll('a'), link => ({
    link, target: document.getElementById(link.hash.slice(1)),
  }));
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let queued = false;

  function queueScrollUpdate() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const documentScroll = document.scrollingElement;
      const range = documentScroll.scrollHeight - documentScroll.clientHeight;
      const scroll = Math.max(0, documentScroll.scrollTop);
      const line = showroomHeader.getBoundingClientRect().bottom + 28;
      const active = range > 0 && scroll >= range - 2
        ? links.at(-1)
        : links.findLast(({ target }) => target.getBoundingClientRect().top <= line);
      const navBox = navigation.getBoundingClientRect();
      const activeBox = active?.link.getBoundingClientRect();
      links.forEach(item => {
        if (item === active) item.link.setAttribute('aria-current', 'location');
        else item.link.removeAttribute('aria-current');
      });
      if (activeBox) {
        navigation.style.setProperty('--nav-x', `${activeBox.left - navBox.left}px`);
        navigation.style.setProperty('--nav-y', `${activeBox.bottom - navBox.top + 1}px`);
        navigation.style.setProperty('--nav-width', `${activeBox.width}px`);
      }
      navigation.style.setProperty('--nav-opacity', activeBox ? 1 : 0);
      if (reduceMotion.matches) return;
      showroomHeader.style.setProperty('--reading-progress', range > 0 ? Math.min(1, scroll / range) : 0);
      document.documentElement.style.setProperty('--preview-separation', Math.min(1, scroll / (documentScroll.clientHeight * .55)));
    });
  }

  window.addEventListener('scroll', queueScrollUpdate, { passive: true });
  window.addEventListener('resize', queueScrollUpdate);
  reduceMotion.addEventListener('change', queueScrollUpdate);
  if ('ResizeObserver' in window) new ResizeObserver(queueScrollUpdate).observe(document.body);
  queueScrollUpdate();

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) entry.target.classList.toggle('is-in-view', entry.isIntersecting);
    }, { rootMargin: '0px 0px -6% 0px' });
    for (const card of document.querySelectorAll('.ck-reveal')) observer.observe(card);
  }
}
