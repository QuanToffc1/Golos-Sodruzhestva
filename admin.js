(() => {
  const $ = id => document.getElementById(id), S = sessionStorage;
  let repo, sha, data;

  const msg = (t, ok) => { const m = $('msg'); m.textContent = t; m.className = ok ? 'ok' : 'err'; };
  const b64e = s => { let x = ''; new TextEncoder().encode(s).forEach(c => x += String.fromCharCode(c)); return btoa(x); };
  const b64d = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));
  const safeUrl = s => { try { const u = new URL(s); return /^https?:$/.test(u.protocol) ? u.href : null; } catch (e) { return null; } };

  const api = (method, body) => fetch(
    `https://api.github.com/repos/${repo.o}/${repo.n}/contents/news.json` + (method === 'GET' ? `?ref=${encodeURIComponent(repo.b)}` : ''),
    { method, headers: { Authorization: 'Bearer ' + S.getItem('tk'), Accept: 'application/vnd.github+json' }, body: body && JSON.stringify(body) }
  ).then(r => {
    if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? 'Токен неверный или у него нет прав на запись' : r.status === 404 ? 'Репозиторий или файл news.json не найден' : r.status === 409 || r.status === 422 ? 'Файл изменился. Войдите заново' : 'Ошибка GitHub: ' + r.status);
    return r.json();
  });

  const load = async () => {
    const j = await api('GET');
    sha = j.sha; data = JSON.parse(b64d(j.content));
    if (!Array.isArray(data.items)) data.items = [];
    draw();
  };

  const save = async text => {
    const r = await api('PUT', { message: text, content: b64e(JSON.stringify(data, null, 2)), sha, branch: repo.b });
    sha = r.content.sha;
  };

  const draw = () => {
    const l = $('list'); l.textContent = '';
    if (!data.items.length) { l.textContent = 'Пока пусто.'; return; }
    data.items.forEach(it => {
      const row = document.createElement('div'); row.className = 'row';
      const t = document.createElement('span'); t.textContent = String(it.title);
      const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Удалить';
      b.addEventListener('click', async () => {
        if (!confirm('Удалить эту новость?')) return;
        const old = data.items;
        data.items = old.filter(x => x.id !== it.id);
        try { await save('Удалена новость'); draw(); msg('Удалено. Сайт обновится через минуту.', true); }
        catch (e) { data.items = old; msg(e.message); }
      });
      row.append(t, b); l.appendChild(row);
    });
  };

  const show = () => { $('login').hidden = true; $('ed').hidden = false; };

  $('go').addEventListener('click', async () => {
    const o = $('o').value.trim(), n = $('n').value.trim(), b = $('b').value.trim() || 'main', tk = $('tk').value.trim();
    const ok = /^[\w.-]+$/;
    if (!ok.test(o) || !ok.test(n) || !/^[\w./-]+$/.test(b) || !tk) return msg('Проверьте поля: логин, репозиторий, ветка и токен');
    repo = { o, n, b }; S.setItem('tk', tk);
    try { localStorage.setItem('repo', JSON.stringify(repo)); } catch (e) {}
    $('tk').value = '';
    try { await load(); show(); msg('Вы вошли.', true); }
    catch (e) { S.removeItem('tk'); msg(e.message); }
  });

  $('pub').addEventListener('click', async () => {
    const title = $('ti').value.trim(), text = $('tx').value.trim(), tag = $('tg2').value.trim(), lk = $('lk').value.trim();
    if (!title || !text) return msg('Заполните заголовок и текст');
    if (lk && !safeUrl(lk)) return msg('Ссылка должна начинаться с http:// или https://');
    const item = { id: Date.now(), title, tag, text, link: lk ? safeUrl(lk) : '', date: new Date().toISOString() };
    const old = data.items;
    data.items = [item, ...old];
    try {
      await save('Новость: ' + title.slice(0, 60));
      ['ti', 'tg2', 'tx', 'lk'].forEach(i => $(i).value = '');
      draw(); msg('Опубликовано. Сайт обновится примерно через минуту.', true);
    } catch (e) { data.items = old; msg(e.message); }
  });

  $('out').addEventListener('click', () => { S.removeItem('tk'); location.reload(); });

  // Подставляем несекретные данные репозитория
  try {
    const r = JSON.parse(localStorage.getItem('repo') || 'null');
    if (r) { $('o').value = r.o; $('n').value = r.n; $('b').value = r.b; }
  } catch (e) {}
  if (S.getItem('tk') && $('o').value) { repo = { o: $('o').value, n: $('n').value, b: $('b').value }; load().then(show).catch(() => S.removeItem('tk')); }
})();
