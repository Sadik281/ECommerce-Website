const css = document.createElement('link');
css.rel = 'stylesheet';
css.href = 'css/global-effects.css';
document.head.appendChild(css);

const curtain = document.createElement('div');
curtain.className = 'global-curtain';
curtain.innerHTML = '<div class="global-curtain-panel global-curtain-top"></div><div class="global-curtain-panel global-curtain-bottom"></div>';
document.body.appendChild(curtain);
window.setTimeout(() => curtain.remove(), 1100);

const shapes = document.createElement('div');
shapes.className = 'global-grey-shapes';
document.body.appendChild(shapes);

document.body.classList.add('global-page-enter');

window.addEventListener('pagehide', () => {
  document.body.classList.remove('global-page-leave');
});

window.addEventListener('pageshow', (event) => {
  if (!event.persisted) return;
  document.body.classList.remove('global-page-leave');
  document.body.classList.add('global-page-enter');
  document.querySelector('.global-curtain')?.remove();
});

const revealTargets = document.querySelectorAll('.premium-section,.premium-feature,.premium-collection,.premium-product-card');
revealTargets.forEach((element) => element.classList.add('premium-reveal'));
if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: .12 });
  revealTargets.forEach((element) => revealObserver.observe(element));
} else {
  revealTargets.forEach((element) => element.classList.add('visible'));
}

document.querySelectorAll('a[href]').forEach((link) => {
  link.classList.add('global-drawn-underline');
});

document.querySelectorAll('button').forEach((button) => {
  if (button.classList.contains('role-tab') ||
      button.id === 'mobile-menu-btn' ||
      button.id === 'logout-btn' ||
      button.id === 'logout-btn-mobile') return;
  button.classList.add('global-button-tick');
});

document.addEventListener('click', (event) => {
  const button = event.target.closest('button.global-button-tick');
  if (!button || button.disabled) return;
  button.classList.add('global-ticked');
  window.setTimeout(() => button.classList.remove('global-ticked'), 650);
});

document.addEventListener('invalid', (event) => {
  const form = event.target.closest('form');
  if (!form) return;
  form.classList.remove('global-soft-shake');
  void form.offsetWidth;
  form.classList.add('global-soft-shake');
}, true);

function updateHeadlineScale() {
  const scale = window.scrollY > 24 ? .97 : 1;
  document.querySelectorAll('h1,h2').forEach((heading) => {
    heading.style.setProperty('--global-headline-scale', scale);
  });
}
window.addEventListener('scroll', updateHeadlineScale, { passive: true });
updateHeadlineScale();

document.querySelectorAll('[role="tablist"]').forEach((tablist) => {
  const tabs = [...tablist.querySelectorAll('[role="tab"], .role-tab')];
  if (tabs.length < 2) return;
  tablist.classList.add('tab-glide-host');
  const indicator = document.createElement('span');
  indicator.className = 'tab-glide-indicator';
  tablist.appendChild(indicator);
  const move = () => {
    const active = tabs.find((tab) => tab.classList.contains('bg-white') ||
      tab.getAttribute('aria-selected') === 'true') || tabs[0];
    const index = tabs.indexOf(active);
    indicator.style.transform = `translateX(${index * 100}%)`;
  };
  tabs.forEach((tab) => tab.addEventListener('click', () => window.setTimeout(move, 0)));
  move();
});

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href]');
  if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
      link.target === '_blank' || link.hasAttribute('download')) return;
  const url = new URL(link.href, location.href);
  if (url.origin !== location.origin || url.pathname === location.pathname && url.hash) return;
  event.preventDefault();
  document.body.classList.remove('global-page-enter');
  document.body.classList.add('global-page-leave');
  window.setTimeout(() => location.href = url.href, 170);
});
