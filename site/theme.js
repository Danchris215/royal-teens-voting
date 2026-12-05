// Light/dark: follows the device until the person picks one.
(() => {
  const root = document.documentElement;
  let saved; try { saved = localStorage.getItem('theme'); } catch {}
  root.dataset.theme = saved || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  addEventListener('DOMContentLoaded', () => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'ghost theme';
    const label = () => b.textContent = root.dataset.theme === 'light' ? 'Dark mode' : 'Light mode';
    b.onclick = () => {
      root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
      try { localStorage.setItem('theme', root.dataset.theme); } catch {}
      label();
    };
    label(); document.body.append(b);
  });
})();
