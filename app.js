(() => {
  if (top !== self) top.location = self.location; // защита от встраивания в чужой iframe

  const root = document.documentElement, KEY = 'theme';
  let t; try { t = localStorage.getItem(KEY); } catch (e) {}
  if (t !== 'light' && t !== 'dark') t = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  const btn = document.getElementById('tg');
  const apply = v => {
    root.dataset.theme = v;
    btn.textContent = v === 'dark' ? '☀' : '☾';
    try { localStorage.setItem(KEY, v); } catch (e) {}
  };
  apply(t);
  btn.addEventListener('click', () => apply(root.dataset.theme === 'dark' ? 'light' : 'dark'));

  const grid = document.getElementById('grid');
  if (!grid) return; // admin-страница: дальше не нужно

  // Буквы названия появляются по очереди
  const h = document.getElementById('brand'), name = h.textContent.trim();
  h.textContent = ''; h.setAttribute('aria-label', name);
  [...name].forEach((c, i) => {
    const s = document.createElement('span');
    s.textContent = c === ' ' ? '\u00a0' : c;
    s.setAttribute('aria-hidden', 'true');
    s.style.setProperty('--i', i);
    h.appendChild(s);
  });
  document.getElementById('yr').textContent = new Date().getFullYear();

  const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt) n.textContent = txt; return n; };
  const safeUrl = s => { try { const u = new URL(s); return /^https?:$/.test(u.protocol) ? u.href : null; } catch (e) { return null; } };

  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });

  fetch('news.json', { cache: 'no-store' }).then(r => r.json()).then(d => {
    const items = Array.isArray(d.items) ? d.items : [];
    if (!items.length) { grid.appendChild(el('p', '', 'Пока новостей нет.')); return; }
    const track = document.getElementById('track');
    for (let k = 0; k < 2; k++) items.slice(0, 8).forEach(it => track.appendChild(el('span', '', String(it.title))));
    items.forEach(it => {
      const c = el('article', 'card rv'), m = el('div', 'meta');
      if (it.tag) m.appendChild(el('span', 'tag', String(it.tag)));
      const dt = new Date(it.date);
      if (!isNaN(dt)) m.appendChild(el('time', '', dt.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })));
      c.append(m, el('h2', '', String(it.title)), el('p', '', String(it.text || '')));
      const u = it.link && safeUrl(it.link);
      if (u) { const a = el('a', '', 'Читать источник'); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; c.appendChild(a); }
      c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', e.clientX - r.left + 'px'); c.style.setProperty('--my', e.clientY - r.top + 'px'); });
      grid.appendChild(c); io.observe(c);
    });
  }).catch(() => grid.appendChild(el('p', '', 'Не удалось загрузить новости. Обновите страницу.')));
})();
