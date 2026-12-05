(function () {
  'use strict';
  KidsApp.initCommon({ home: false });
  KidsApp.BGM.start('calm');
  const { games, read, update } = PlayCatalog;
  let age = 'all',
    category = 'all';
  const host = document.getElementById('catalog');
  function medalRow(game, data) {
    const row = document.createElement('div');
    row.className = 'medals';
    const levels = Array.from(
      { length: PlayCatalog.LEVEL_COUNT },
      (_, i) => i + 1
    );
    const got = levels.reduce(
      (n, l) => n + (data.stars?.[game.id + ':' + l] || 0),
      0
    );
    const total = PlayCatalog.LEVEL_COUNT * PlayCatalog.MAX_MEDALS_PER_LEVEL;
    row.setAttribute('aria-label', 'メダル ' + got + ' / ' + total);
    for (let i = 0; i < total; i++) {
      const star = document.createElement('span');
      if (i < got) star.className = 'on';
      star.textContent = '★';
      star.setAttribute('aria-hidden', 'true');
      row.append(star);
    }
    return row;
  }
  function card(game, data) {
    const favorites = data.favorites || [];
    const article = document.createElement('article');
    article.className =
      'game-card cat-' + game.category + (game.isNew ? ' is-new' : '');
    const top = document.createElement('div');
    top.className = 'card-top';
    const badge = document.createElement('span');
    badge.className = 'badge';
    if (game.isNew) {
      badge.textContent = '✨';
      badge.setAttribute('aria-label', 'あたらしい');
    } else if (game.age <= 3) {
      badge.textContent = '🐣';
      badge.setAttribute('aria-label', game.age + 'さいから');
    } else {
      badge.textContent = '🚀';
      badge.setAttribute('aria-label', game.age + 'さいから');
    }
    const link = document.createElement('a');
    link.href = 'games/' + game.id + '/index.html';
    const icon = document.createElement('span');
    icon.className = 'icon';
    icon.textContent = game.icon;
    icon.setAttribute('aria-hidden', 'true');
    const title = document.createElement('h3');
    title.textContent = game.title;
    link.append(icon, title);
    if (game.isNew) link.append(medalRow(game, data));
    const favorite = document.createElement('button');
    favorite.type = 'button';
    favorite.dataset.favorite = game.id;
    favorite.className = 'favorite';
    favorite.textContent = favorites.includes(game.id) ? '♥' : '♡';
    favorite.setAttribute('aria-label', game.title + 'を おきにいり');
    favorite.setAttribute('aria-pressed', String(favorites.includes(game.id)));
    favorite.addEventListener('click', () => {
      update((d) => {
        const f = d.favorites || [];
        d.favorites = f.includes(game.id)
          ? f.filter((x) => x !== game.id)
          : [...f, game.id];
      });
      if (category === 'favorites') {
        // The card itself may disappear from this view, so rebuild and
        // move focus somewhere sensible, as before.
        render();
        const target =
          host.querySelector('[data-favorite="' + game.id + '"]') ||
          host.querySelector('.favorite') ||
          document.querySelector('[data-category="favorites"]');
        target.focus({ preventScroll: true });
        return;
      }
      // In other views the card stays put: just sync every heart for
      // this game (it can appear in two sections at once) instead of
      // rebuilding the whole list and losing the scroll/focus position.
      const isFavorite = (read().favorites || []).includes(game.id);
      host
        .querySelectorAll('[data-favorite="' + game.id + '"]')
        .forEach((b) => {
          b.textContent = isFavorite ? '♥' : '♡';
          b.setAttribute('aria-pressed', String(isFavorite));
        });
    });
    top.append(badge, favorite);
    article.append(top, link);
    return article;
  }
  function section(title, list, data, room) {
    if (!list.length) return;
    const s = document.createElement('section'),
      h = document.createElement('h2'),
      grid = document.createElement('div');
    if (room) s.dataset.room = room;
    h.className = 'section-title';
    h.textContent = title;
    grid.className = 'cards';
    list.forEach((g) => grid.append(card(g, data)));
    s.append(h, grid);
    host.append(s);
  }
  function matches(g, data) {
    return (
      (age === 'all' ||
        (age === 'little'
          ? g.age <= 3
          : g.age >= 3 && g.category !== 'free')) &&
      (category === 'all' || category === 'favorites'
        ? category !== 'favorites' || (data.favorites || []).includes(g.id)
        : g.category === category)
    );
  }
  function render() {
    host.replaceChildren();
    // Read the saved state once per render: card()/matches() used to
    // re-read and re-parse localStorage for every single game.
    const data = read();
    const visible = games.filter((g) => matches(g, data));
    document.getElementById('filterStatus').textContent =
      visible.length + 'この あそび';
    document
      .querySelectorAll('[data-age]')
      .forEach((b) =>
        b.setAttribute('aria-pressed', String(b.dataset.age === age))
      );
    document
      .querySelectorAll('[data-category]')
      .forEach((b) =>
        b.setAttribute('aria-pressed', String(b.dataset.category === category))
      );
    if (age === 'all' && category === 'all') {
      section(
        '🔁 もういちど あそぶ',
        (data.recent || [])
          .map((id) => games.find((g) => g.id === id))
          .filter(Boolean),
        data,
        'recent'
      );
      section(
        '✨ あたらしい ひらめき',
        visible.filter((g) => g.isNew),
        data,
        'new'
      );
    }
    const normal =
      age === 'all' && category === 'all'
        ? visible.filter((g) => !g.isNew)
        : visible;
    [
      ['think', '🧩 ひらめきの へや'],
      ['life', '🛒 くらしの へや'],
      ['free', '🎨 じゆうあそびの へや'],
    ].forEach(([key, title]) =>
      section(
        title,
        normal.filter((g) => g.category === key),
        data,
        key
      )
    );
    if (!visible.length) {
      const p = document.createElement('p');
      p.className = 'empty';
      const img = document.createElement('img');
      img.className = 'empty-mascot';
      img.src = 'icons/characters/neko.png';
      img.alt = 'みけ';
      const span = document.createElement('span');
      span.textContent =
        category === 'favorites'
          ? '♡ すきな あそびの ハートを おしてね。'
          : 'この くみあわせの あそびは まだ ないよ。「すべて」から えらんでね。';
      p.append(img, span);
      host.append(p);
    }
  }
  document.querySelectorAll('[data-age]').forEach((b) =>
    b.addEventListener('click', () => {
      age = b.dataset.age;
      render();
    })
  );
  document.querySelectorAll('[data-category]').forEach((b) =>
    b.addEventListener('click', () => {
      category = b.dataset.category;
      render();
    })
  );
  function version() {
    KidsApp.getServiceWorkerVersion().then((v) => {
      document.getElementById('versionTag').textContent = v
        ? 'バージョン ' + v
        : '';
    });
  }
  if ('serviceWorker' in navigator)
    navigator.serviceWorker.addEventListener('controllerchange', version);
  render();
  version();
})();
