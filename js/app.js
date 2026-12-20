export function initTheBurrow() {

  const STORAGE_KEYS = {
    catalog: 'deskplay_custom_catalog_v1',
    favorites: 'deskplay_favorites_v1',
    recent: 'deskplay_recent_v1',
    plays: 'deskplay_play_counts_v1',
    theme: 'deskplay_theme_v1',
  };

  const CATEGORIES = [
    'All',
    'Action',
    'Arcade',
    'Cooking',
    'Horror',
    'Platformer',
    'Point & Click',
    'Puzzle',
    'Rhythm',
    'RPG',
    'Simulation',
    'Strategy',
  ];

  const STANDALONE_LABEL = 'Standalone';

  const state = {
    defaultGames: [],
    games: [],
    activeView: 'library', // 'library' | 'favorites' | 'recent' | 'json' | 'player'
    browseMode: 'all', // 'all' | 'series' | 'genre'
    activeFolder: null,
    activeCategory: 'All',
    searchQuery: '',
    sortBy: 'featured',
    currentGameId: null,
    favorites: new Set(readJsonStorage(STORAGE_KEYS.favorites, [])),
    recent: readJsonStorage(STORAGE_KEYS.recent, []),
    playCounts: readJsonStorage(STORAGE_KEYS.plays, {}),
    toastTimer: null,
  };

  const els = {
    brandLink: document.getElementById('brandLink'),
    navLinks: Array.from(document.querySelectorAll('.nav-link')),
    footerLinks: Array.from(document.querySelectorAll('.footer-link[data-view]')),
    openAddModalBtn: document.getElementById('openAddModalBtn'),
    footerAddBtn: document.getElementById('footerAddBtn'),

    catalogView: document.getElementById('catalogView'),
    heroBanner: document.getElementById('heroBanner'),
    heroMeta: document.getElementById('heroMeta'),
    heroPlayBtn: document.getElementById('heroPlayBtn'),
    heroManageBtn: document.getElementById('heroManageBtn'),

    subViewHeader: document.getElementById('subViewHeader'),
    subViewTitle: document.getElementById('subViewTitle'),
    subViewSubtitle: document.getElementById('subViewSubtitle'),
    clearSubViewBtn: document.getElementById('clearSubViewBtn'),

    catalogToolbar: document.getElementById('catalogToolbar'),
    searchInput: document.getElementById('searchInput'),
    browseModeTabs: document.getElementById('browseModeTabs'),
    browseModeBtns: Array.from(document.querySelectorAll('[data-browse-mode]')),
    genreFilterSelect: document.getElementById('genreFilterSelect'),
    sortSelect: document.getElementById('sortSelect'),
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    themeIconSun: document.getElementById('themeIconSun'),
    themeIconMoon: document.getElementById('themeIconMoon'),

    folderBackRow: document.getElementById('folderBackRow'),
    folderBackBtn: document.getElementById('folderBackBtn'),
    folderBackLabel: document.getElementById('folderBackLabel'),
    folderHeading: document.getElementById('folderHeading'),
    catalogSummary: document.getElementById('catalogSummary'),
    foldersGrid: document.getElementById('foldersGrid'),
    gamesGrid: document.getElementById('gamesGrid'),
    emptyState: document.getElementById('emptyState'),
    emptyTitle: document.getElementById('emptyTitle'),
    emptyDesc: document.getElementById('emptyDesc'),
    emptyActionBtn: document.getElementById('emptyActionBtn'),

    playerView: document.getElementById('playerView'),
    backToLibraryBtn: document.getElementById('backToLibraryBtn'),
    playerTitle: document.getElementById('playerTitle'),
    playerMeta: document.getElementById('playerMeta'),
    playerFavBtn: document.getElementById('playerFavBtn'),
    playerReloadBtn: document.getElementById('playerReloadBtn'),
    playerOpenTabBtn: document.getElementById('playerOpenTabBtn'),
    playerFullscreenBtn: document.getElementById('playerFullscreenBtn'),
    playerStage: document.getElementById('playerStage'),
    playerFrameMount: document.getElementById('playerFrameMount'),
    playerErrorState: document.getElementById('playerErrorState'),
    playerErrorMsg: document.getElementById('playerErrorMsg'),
    playerErrorRetryBtn: document.getElementById('playerErrorRetryBtn'),
    playerDescription: document.getElementById('playerDescription'),
    playerControlsNote: document.getElementById('playerControlsNote'),
    playerJsonSnippet: document.getElementById('playerJsonSnippet'),
    copySnippetBtn: document.getElementById('copySnippetBtn'),
    relatedGrid: document.getElementById('relatedGrid'),

    jsonView: document.getElementById('jsonView'),
    jsonTextarea: document.getElementById('jsonTextarea'),
    jsonStatusText: document.getElementById('jsonStatusText'),
    importJsonBtn: document.getElementById('importJsonBtn'),
    importJsonInput: document.getElementById('importJsonInput'),
    copyJsonBtn: document.getElementById('copyJsonBtn'),
    downloadJsonBtn: document.getElementById('downloadJsonBtn'),
    formatJsonBtn: document.getElementById('formatJsonBtn'),
    resetJsonBtn: document.getElementById('resetJsonBtn'),
    applyJsonBtn: document.getElementById('applyJsonBtn'),
    jsonEntryList: document.getElementById('jsonEntryList'),

    addGameModal: document.getElementById('addGameModal'),
    closeAddModalBtn: document.getElementById('closeAddModalBtn'),
    cancelAddModalBtn: document.getElementById('cancelAddModalBtn'),
    addGameForm: document.getElementById('addGameForm'),
    newGameTitle: document.getElementById('newGameTitle'),
    newGameCategory: document.getElementById('newGameCategory'),
    newGameSeries: document.getElementById('newGameSeries'),
    newGameControls: document.getElementById('newGameControls'),
    newGameIframe: document.getElementById('newGameIframe'),
    newGameDescription: document.getElementById('newGameDescription'),
    newGameThumbnail: document.getElementById('newGameThumbnail'),
    addFormError: document.getElementById('addFormError'),

    toast: document.getElementById('toast'),
  };

  function readJsonStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJsonStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }

  function slugify(value) {
    return String(value || 'game')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'game';
  }

  function validateGameUrl(rawUrl) {
    const trimmed = String(rawUrl || '').trim();
    if (!trimmed) return null;

    if (trimmed.startsWith('//')) return null;
    if (trimmed.startsWith('/') || trimmed.startsWith('./') || trimmed.startsWith('../')) {
      return trimmed;
    }
    if (!trimmed.includes(':') && /^[a-zA-Z0-9._/-]+(\?[a-zA-Z0-9=&._%-]*)?$/.test(trimmed)) {
      return trimmed;
    }

    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.href;
      }
      return null;
    } catch {
      return null;
    }
  }

  function parseIframeInput(rawInput, fallbackTitle = 'Embedded Game') {
    const trimmed = String(rawInput || '').trim();
    if (!trimmed) return null;

    if (trimmed.toLowerCase().includes('<iframe')) {
      const parser = new DOMParser();
      const doc = parser.parseFromString(trimmed, 'text/html');
      const iframeEl = doc.querySelector('iframe');
      if (!iframeEl) return null;
      const src = validateGameUrl(iframeEl.getAttribute('src'));
      if (!src) return null;
      return {
        src,
        title: iframeEl.getAttribute('title') || fallbackTitle,
        iframe: buildIframeTag(src, iframeEl.getAttribute('title') || fallbackTitle),
      };
    }

    const src = validateGameUrl(trimmed);
    if (!src) return null;
    return {
      src,
      title: fallbackTitle,
      iframe: buildIframeTag(src, fallbackTitle),
    };
  }

  function buildIframeTag(src, title) {
    const safeTitle = String(title || 'Game').replace(/"/g, '&quot;');
    const safeSrc = String(src).replace(/"/g, '&quot;');
    return `<iframe src="${safeSrc}" title="${safeTitle}" loading="lazy" allowfullscreen></iframe>`;
  }

  function normalizeGameRecord(raw, index = 0) {
    if (!raw || typeof raw !== 'object') return null;
    const title = String(raw.title || '').trim();
    if (!title) return null;

    const rawEmbed = raw.iframe || raw.url || raw.src || '';
    const parsed = parseIframeInput(rawEmbed, title);
    if (!parsed) return null;

    const id = slugify(raw.id || `${title}-${index}`);
    const thumb = raw.thumbnail ? validateGameUrl(raw.thumbnail) || '' : '';

    return {
      id,
      title,
      series: String(raw.series || '').trim(),
      category: String(raw.category || 'Arcade').trim() || 'Arcade',
      controls: String(raw.controls || 'Keyboard or mouse').trim() || 'Keyboard or mouse',
      description:
        String(raw.description || '').trim() ||
        'Play this embedded browser game right inside the frame.',
      thumbnail: thumb,
      accent: String(raw.accent || '').trim(),
      iframe: parsed.iframe,
      src: parsed.src,
    };
  }

  function sanitizeGamesArray(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const out = [];
    list.forEach((item, idx) => {
      const normalized = normalizeGameRecord(item, idx);
      if (!normalized) return;
      let uniqueId = normalized.id;
      let suffix = 2;
      while (seen.has(uniqueId)) {
        uniqueId = `${normalized.id}-${suffix++}`;
      }
      normalized.id = uniqueId;
      seen.add(uniqueId);
      out.push(normalized);
    });
    return out;
  }

  function exportableGames(list) {
    return list.map((g) => {
      const entry = {
        id: g.id,
        title: g.title,
        category: g.category,
        series: g.series || '',
        controls: g.controls,
        description: g.description,
        thumbnail: g.thumbnail || '',
        iframe: g.iframe,
      };
      if (g.accent) entry.accent = g.accent;
      return entry;
    });
  }

  function applyTheme(theme) {
    const resolved = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', resolved);
    writeJsonStorage(STORAGE_KEYS.theme, resolved);
    if (els.themeIconSun && els.themeIconMoon && els.themeToggleBtn) {
      const isDark = resolved === 'dark';
      els.themeIconSun.hidden = isDark;
      els.themeIconMoon.hidden = !isDark;
      els.themeToggleBtn.setAttribute(
        'aria-label',
        isDark ? 'Switch to light theme' : 'Switch to dark theme'
      );
    }
  }

  function showToast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.classList.remove('is-hidden');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      els.toast.classList.add('is-hidden');
    }, 2400);
  }

  function createFallbackSvg(game) {
    const wrapper = document.createElement('div');
    wrapper.className = 'card-art';

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 400 300');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', game.title);

    const addEl = (tag, attrs) => {
      const el = document.createElementNS(svgNS, tag);
      Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
      svg.appendChild(el);
      return el;
    };

    const palettes = ['#1d2432', '#173836', '#33241f', '#242938'];
    const hash = game.title.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const bg = palettes[hash % palettes.length];
    addEl('rect', { width: 400, height: 300, fill: bg });
    addEl('rect', { x: 136, y: 86, width: 128, height: 128, rx: 18, fill: 'rgba(255,255,255,0.08)', stroke: 'rgba(255,255,255,0.18)', 'stroke-width': 2 });
    const text = addEl('text', {
      x: 200,
      y: 168,
      'text-anchor': 'middle',
      fill: '#f4f6f9',
      'font-family': 'Bricolage Grotesque, sans-serif',
      'font-size': '56',
      'font-weight': '700',
    });
    text.textContent = game.title.slice(0, 2).toUpperCase();

    wrapper.appendChild(svg);
    return wrapper;
  }

  function createGameCard(game) {
    const card = document.createElement('article');
    card.className = 'game-card';

    const launchBtn = document.createElement('button');
    launchBtn.type = 'button';
    launchBtn.className = 'card-launch';
    launchBtn.setAttribute('aria-label', `Play ${game.title}`);
    launchBtn.addEventListener('click', () => openGame(game.id));

    const media = document.createElement('div');
    media.className = 'card-media';

    if (game.thumbnail) {
      const img = document.createElement('img');
      img.src = game.thumbnail;
      img.alt = `${game.title} artwork`;
      img.setAttribute('referrerpolicy', 'no-referrer');
      img.loading = 'lazy';
      img.addEventListener('error', () => {
        media.replaceChildren(createFallbackSvg(game));
      });
      media.appendChild(img);
    } else {
      media.appendChild(createFallbackSvg(game));
    }

    const body = document.createElement('div');
    body.className = 'card-body';

    const titleRow = document.createElement('div');
    titleRow.className = 'card-title-row';

    const title = document.createElement('h3');
    title.className = 'card-title';
    title.textContent = game.title;
    titleRow.appendChild(title);

    const meta = document.createElement('div');
    meta.className = 'card-meta';
    const plays = state.playCounts[game.id] || 0;
    const parts = game.series
      ? [game.series, game.category]
      : [game.category, plays > 0 ? `${plays} ${plays === 1 ? 'play' : 'plays'}` : game.controls];
    if (game.series && plays > 0) {
      parts.push(`${plays} ${plays === 1 ? 'play' : 'plays'}`);
    }
    parts.forEach((part, idx) => {
      if (idx > 0) {
        const sep = document.createElement('span');
        sep.setAttribute('aria-hidden', 'true');
        sep.textContent = '·';
        meta.appendChild(sep);
      }
      const span = document.createElement('span');
      span.textContent = part;
      meta.appendChild(span);
    });

    body.appendChild(titleRow);
    body.appendChild(meta);
    launchBtn.appendChild(media);
    launchBtn.appendChild(body);

    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    favBtn.className = 'card-fav-btn';
    const isFav = state.favorites.has(game.id);
    favBtn.setAttribute('aria-pressed', String(isFav));
    favBtn.setAttribute('aria-label', isFav ? `Remove ${game.title} from favorites` : `Save ${game.title} to favorites`);
    favBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="${isFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`;
    favBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleFavorite(game.id);
    });

    card.appendChild(launchBtn);
    card.appendChild(favBtn);
    return card;
  }

  function buildFolderGroups(mode) {
    const map = new Map();
    state.games.forEach((game) => {
      const key =
        mode === 'series'
          ? game.series || STANDALONE_LABEL
          : game.category || 'Arcade';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(game);
    });

    const groups = Array.from(map.entries()).map(([name, games]) => {
      const secondarySet = new Set(
        mode === 'series'
          ? games.map((g) => g.category)
          : games.map((g) => g.series).filter(Boolean)
      );
      return {
        name,
        games,
        secondaryLabel:
          mode === 'series'
            ? secondarySet.size === 1
              ? Array.from(secondarySet)[0]
              : `${secondarySet.size} genres`
            : secondarySet.size > 0
              ? `${secondarySet.size} ${secondarySet.size === 1 ? 'series' : 'series'}`
              : 'Standalone',
      };
    });

    if (mode === 'series') {
      groups.sort((a, b) => {
        if (a.name === STANDALONE_LABEL) return 1;
        if (b.name === STANDALONE_LABEL) return -1;
        if (b.games.length !== a.games.length) return b.games.length - a.games.length;
        return a.name.localeCompare(b.name);
      });
    } else {
      groups.sort((a, b) => {
        if (b.games.length !== a.games.length) return b.games.length - a.games.length;
        return a.name.localeCompare(b.name);
      });
    }

    return groups;
  }

  function createFolderCard(folder) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'folder-card';
    card.setAttribute('aria-label', `Open ${folder.name} folder (${folder.games.length} ${folder.games.length === 1 ? 'game' : 'games'})`);
    card.addEventListener('click', () => {
      state.activeFolder = folder.name;
      renderCatalog();
    });

    const previewGames = folder.games.slice(0, 4);
    const mosaic = document.createElement('div');
    const countClass =
      previewGames.length === 1
        ? 'count-1'
        : previewGames.length === 2
          ? 'count-2'
          : 'count-multi';
    mosaic.className = `folder-mosaic ${countClass}`;

    previewGames.forEach((game) => {
      const tile = document.createElement('div');
      tile.className = 'folder-mosaic-tile';

      const appendFallback = () => {
        const fb = document.createElement('div');
        fb.className = 'folder-mosaic-fallback';
        fb.textContent = game.title.slice(0, 2).toUpperCase();
        tile.replaceChildren(fb);
      };

      if (game.thumbnail) {
        const img = document.createElement('img');
        img.src = game.thumbnail;
        img.alt = '';
        img.setAttribute('referrerpolicy', 'no-referrer');
        img.loading = 'lazy';
        img.addEventListener('error', appendFallback);
        tile.appendChild(img);
      } else {
        appendFallback();
      }
      mosaic.appendChild(tile);
    });

    const body = document.createElement('div');
    body.className = 'folder-body';

    const title = document.createElement('h3');
    title.className = 'folder-title';
    title.textContent = folder.name;

    const meta = document.createElement('div');
    meta.className = 'folder-meta';
    const countText = `${folder.games.length} ${folder.games.length === 1 ? 'game' : 'games'}`;
    [countText, folder.secondaryLabel].forEach((part, idx) => {
      if (idx > 0) {
        const sep = document.createElement('span');
        sep.setAttribute('aria-hidden', 'true');
        sep.textContent = '·';
        meta.appendChild(sep);
      }
      const span = document.createElement('span');
      span.textContent = part;
      meta.appendChild(span);
    });

    body.appendChild(title);
    body.appendChild(meta);
    card.appendChild(mosaic);
    card.appendChild(body);
    return card;
  }

  function renderCategoryFilters() {
    if (!els.genreFilterSelect) return;
    const present = new Set(state.games.map((g) => g.category).filter(Boolean));
    const ordered = [...CATEGORIES.filter((c) => c === 'All' || present.has(c))];
    Array.from(present)
      .sort((a, b) => a.localeCompare(b))
      .forEach((cat) => {
        if (!ordered.includes(cat)) ordered.push(cat);
      });

    if (!ordered.includes(state.activeCategory)) {
      state.activeCategory = 'All';
    }

    els.genreFilterSelect.replaceChildren();
    ordered.forEach((cat) => {
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = cat === 'All' ? 'Genre: All' : cat;
      els.genreFilterSelect.appendChild(opt);
    });
    els.genreFilterSelect.value = state.activeCategory;
  }

  function updateBrowseModeTabs() {
    els.browseModeBtns.forEach((btn) => {
      const active = btn.dataset.browseMode === state.browseMode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
  }

  function getFilteredGames() {
    let list = [...state.games];

    if (state.activeView === 'favorites') {
      list = list.filter((g) => state.favorites.has(g.id));
    } else if (state.activeView === 'recent') {
      const byId = new Map(list.map((g) => [g.id, g]));
      list = state.recent.map((id) => byId.get(id)).filter(Boolean);
    }

    if (state.activeView === 'library') {
      if (state.browseMode === 'series' && state.activeFolder) {
        list = list.filter((g) => (g.series || STANDALONE_LABEL) === state.activeFolder);
      } else if (state.browseMode === 'genre' && state.activeFolder) {
        list = list.filter((g) => g.category === state.activeFolder);
      } else if (state.browseMode === 'all' && state.activeCategory !== 'All') {
        list = list.filter((g) => g.category === state.activeCategory);
      }
    }

    const q = state.searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter((g) =>
        `${g.title} ${g.series} ${g.category} ${g.controls} ${g.description}`.toLowerCase().includes(q)
      );
    }

    if (state.sortBy === 'az') {
      list.sort((a, b) => a.title.localeCompare(b.title));
    } else if (state.sortBy === 'played') {
      list.sort((a, b) => (state.playCounts[b.id] || 0) - (state.playCounts[a.id] || 0));
    }

    return list;
  }

  function renderCatalog() {
    const isLibrary = state.activeView === 'library';
    const isFav = state.activeView === 'favorites';
    const isRecent = state.activeView === 'recent';
    const hasSearch = state.searchQuery.trim().length > 0;
    const showFoldersOverview =
      isLibrary && state.browseMode !== 'all' && !state.activeFolder && !hasSearch;
    const showFolderContents =
      isLibrary && state.browseMode !== 'all' && Boolean(state.activeFolder);

    els.heroBanner.classList.toggle('is-hidden', !isLibrary);
    els.subViewHeader.classList.toggle('is-hidden', isLibrary);
    els.browseModeTabs.classList.toggle('is-hidden', !isLibrary);
    els.genreFilterSelect.classList.toggle('is-hidden', !isLibrary || state.browseMode !== 'all');
    updateBrowseModeTabs();

    if (isFav) {
      els.subViewTitle.textContent = 'Favorites';
      els.subViewSubtitle.textContent = 'Saved games kept in this browser for instant access.';
      els.clearSubViewBtn.classList.toggle('is-hidden', state.favorites.size === 0);
      els.clearSubViewBtn.textContent = 'Clear Favorites';
    } else if (isRecent) {
      els.subViewTitle.textContent = 'Recently Played';
      els.subViewSubtitle.textContent = 'Pick up right where you left off.';
      els.clearSubViewBtn.classList.toggle('is-hidden', state.recent.length === 0);
      els.clearSubViewBtn.textContent = 'Clear History';
    }

    if (isLibrary && els.heroMeta) {
      els.heroMeta.replaceChildren();
      [
        `${state.games.length} ${state.games.length === 1 ? 'game' : 'games'}`,
        'JSON iframe catalog',
        'Keyboard & touch',
      ].forEach((text, i) => {
        if (i > 0) {
          const sep = document.createElement('span');
          sep.setAttribute('aria-hidden', 'true');
          sep.textContent = '·';
          els.heroMeta.appendChild(sep);
        }
        const span = document.createElement('span');
        span.textContent = text;
        els.heroMeta.appendChild(span);
      });
      els.heroPlayBtn.textContent = state.games[0] ? `Play ${state.games[0].title}` : 'Add a Game';
    }

    els.folderBackRow.classList.toggle('is-hidden', !showFolderContents);
    if (showFolderContents) {
      els.folderBackLabel.textContent = state.browseMode === 'series' ? 'All Series' : 'All Genres';
      els.folderHeading.textContent = state.activeFolder;
    }

    if (showFoldersOverview) {
      const folders = buildFolderGroups(state.browseMode);
      els.gamesGrid.classList.add('is-hidden');
      els.gamesGrid.replaceChildren();
      els.foldersGrid.replaceChildren();

      if (folders.length === 0) {
        els.foldersGrid.classList.add('is-hidden');
        els.catalogSummary.textContent = '0 folders';
        els.emptyState.classList.remove('is-hidden');
        els.emptyTitle.textContent = 'No games in the catalog yet';
        els.emptyDesc.textContent = 'Click Add Game to embed an iframe, or paste entries in Manage JSON.';
        els.emptyActionBtn.textContent = 'Add Game';
        return;
      }

      els.emptyState.classList.add('is-hidden');
      els.foldersGrid.classList.remove('is-hidden');
      const noun = state.browseMode === 'series' ? 'series folders' : 'genre folders';
      els.catalogSummary.textContent = `${folders.length} ${noun} · ${state.games.length} games`;
      folders.forEach((folder) => els.foldersGrid.appendChild(createFolderCard(folder)));
      return;
    }

    els.foldersGrid.classList.add('is-hidden');
    els.foldersGrid.replaceChildren();
    els.gamesGrid.classList.remove('is-hidden');

    const filtered = getFilteredGames();
    els.gamesGrid.replaceChildren();

    if (filtered.length === 0) {
      els.catalogSummary.textContent = '0 games';
      els.emptyState.classList.remove('is-hidden');
      if (isLibrary && state.games.length === 0 && !state.searchQuery) {
        els.emptyTitle.textContent = 'No games in the catalog yet';
        els.emptyDesc.textContent = 'Click Add Game to embed an iframe, or paste entries in Manage JSON.';
        els.emptyActionBtn.textContent = 'Add Game';
      } else if (isFav && !state.searchQuery) {
        els.emptyTitle.textContent = 'No favorites saved yet';
        els.emptyDesc.textContent = 'Click the heart button on any game card to pin it here.';
        els.emptyActionBtn.textContent = 'Browse Library';
      } else if (isRecent && !state.searchQuery) {
        els.emptyTitle.textContent = 'No recent games yet';
        els.emptyDesc.textContent = 'Launch a game from the library and it will show up here.';
        els.emptyActionBtn.textContent = 'Browse Library';
      } else {
        els.emptyTitle.textContent = 'No games match your search';
        els.emptyDesc.textContent = 'Try another keyword or switch back to all games.';
        els.emptyActionBtn.textContent = 'Reset Filters';
      }
      return;
    }

    els.emptyState.classList.add('is-hidden');
    els.catalogSummary.textContent = `Showing ${filtered.length} ${filtered.length === 1 ? 'game' : 'games'}`;
    filtered.forEach((game) => els.gamesGrid.appendChild(createGameCard(game)));
  }

  function renderJsonView() {
    const formatted = JSON.stringify(exportableGames(state.games), null, 2);
    els.jsonTextarea.value = formatted;
    setJsonStatus(`${state.games.length} entries loaded`, 'neutral');

    els.jsonEntryList.replaceChildren();
    state.games.forEach((game) => {
      const li = document.createElement('li');
      li.className = 'entry-row';

      const info = document.createElement('div');
      info.className = 'entry-row-info';
      const title = document.createElement('div');
      title.className = 'entry-row-title';
      title.textContent = game.title;
      const meta = document.createElement('div');
      meta.className = 'entry-row-meta';
      meta.textContent = `${game.series ? `${game.series} · ` : ''}${game.category} · ${game.src}`;
      info.appendChild(title);
      info.appendChild(meta);

      const actions = document.createElement('div');
      actions.className = 'entry-row-actions';

      const playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = 'text-btn';
      playBtn.textContent = 'Play';
      playBtn.addEventListener('click', () => openGame(game.id));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'delete-btn';
      delBtn.textContent = 'Remove';
      delBtn.addEventListener('click', () => removeGame(game.id));

      actions.appendChild(playBtn);
      actions.appendChild(delBtn);

      li.appendChild(info);
      li.appendChild(actions);
      els.jsonEntryList.appendChild(li);
    });
  }

  function setJsonStatus(text, tone = 'neutral') {
    els.jsonStatusText.textContent = text;
    els.jsonStatusText.classList.remove('is-error', 'is-success');
    if (tone === 'error') els.jsonStatusText.classList.add('is-error');
    if (tone === 'success') els.jsonStatusText.classList.add('is-success');
  }

  function mountPlayerIframe(game) {
    els.playerFrameMount.replaceChildren();
    els.playerErrorState.classList.add('is-hidden');

    const safeSrc = validateGameUrl(game.src);
    if (!safeSrc) {
      els.playerErrorMsg.textContent = 'This entry does not have a valid http, https, or relative iframe URL.';
      els.playerErrorState.classList.remove('is-hidden');
      return;
    }

    const iframe = document.createElement('iframe');
    iframe.src = safeSrc;
    iframe.title = game.title;
    iframe.allowFullscreen = true;
    iframe.setAttribute(
      'sandbox',
      'allow-scripts allow-same-origin allow-pointer-lock allow-forms allow-popups'
    );
    iframe.addEventListener('error', () => {
      els.playerErrorMsg.textContent = 'The game file could not be loaded inside the iframe.';
      els.playerErrorState.classList.remove('is-hidden');
    });

    els.playerFrameMount.appendChild(iframe);
  }

  function openGame(gameId) {
    const game = state.games.find((g) => g.id === gameId);
    if (!game) return;

    state.currentGameId = game.id;
    state.playCounts[game.id] = (state.playCounts[game.id] || 0) + 1;
    writeJsonStorage(STORAGE_KEYS.plays, state.playCounts);

    state.recent = [game.id, ...state.recent.filter((id) => id !== game.id)].slice(0, 12);
    writeJsonStorage(STORAGE_KEYS.recent, state.recent);

    els.playerTitle.textContent = game.title;
    els.playerMeta.replaceChildren();
    const plays = state.playCounts[game.id];
    const playerParts = game.series
      ? [game.series, game.category, game.controls, `${plays} ${plays === 1 ? 'play' : 'plays'}`]
      : [game.category, game.controls, `${plays} ${plays === 1 ? 'play' : 'plays'}`];
    playerParts.forEach((part, idx) => {
      if (idx > 0) {
        const sep = document.createElement('span');
        sep.setAttribute('aria-hidden', 'true');
        sep.textContent = '·';
        els.playerMeta.appendChild(sep);
      }
      const span = document.createElement('span');
      span.textContent = part;
      els.playerMeta.appendChild(span);
    });

    updatePlayerFavButton(game.id);
    els.playerDescription.textContent = game.description;
    els.playerControlsNote.textContent = `Controls: ${game.controls}`;
    els.playerJsonSnippet.textContent = JSON.stringify(exportableGames([game])[0], null, 2);

    mountPlayerIframe(game);

    els.relatedGrid.replaceChildren();
    const others = state.games.filter((g) => g.id !== game.id);
    const sameCategory = others.filter((g) => g.category === game.category);
    const diffCategory = others.filter((g) => g.category !== game.category);
    [...sameCategory, ...diffCategory]
      .slice(0, 4)
      .forEach((other) => els.relatedGrid.appendChild(createGameCard(other)));

    switchView('player', false);
    window.history.replaceState(null, '', `#play/${encodeURIComponent(game.id)}`);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function updatePlayerFavButton(gameId) {
    const isFav = state.favorites.has(gameId);
    els.playerFavBtn.setAttribute('aria-pressed', String(isFav));
    els.playerFavBtn.textContent = isFav ? 'Saved' : 'Save';
  }

  function toggleFavorite(gameId) {
    if (state.favorites.has(gameId)) {
      state.favorites.delete(gameId);
      showToast('Removed from favorites');
    } else {
      state.favorites.add(gameId);
      showToast('Saved to favorites');
    }
    writeJsonStorage(STORAGE_KEYS.favorites, Array.from(state.favorites));

    if (state.activeView === 'player' && state.currentGameId === gameId) {
      updatePlayerFavButton(gameId);
      // Re-render related cards so favorite states stay in sync
      const current = state.games.find((g) => g.id === gameId);
      if (current) {
        els.relatedGrid.replaceChildren();
        state.games
          .filter((g) => g.id !== current.id)
          .slice(0, 4)
          .forEach((other) => els.relatedGrid.appendChild(createGameCard(other)));
      }
    } else {
      renderCatalog();
    }
  }

  function saveGames(nextGames) {
    state.games = sanitizeGamesArray(nextGames);
    writeJsonStorage(STORAGE_KEYS.catalog, exportableGames(state.games));
    renderCategoryFilters();
    renderCatalog();
    renderJsonView();
  }

  function removeGame(gameId) {
    const next = state.games.filter((g) => g.id !== gameId);
    if (next.length === state.games.length) return;
    saveGames(next);
    showToast('Game removed from catalog');
  }

  function switchView(view, updateHash = true) {
    if (view !== 'player') {
      // Unmount active iframe when leaving player so audio/loops stop cleanly
      els.playerFrameMount.replaceChildren();
      state.currentGameId = null;
    }

    state.activeView = view;

    els.navLinks.forEach((link) => {
      const target = link.dataset.view;
      const active = target === view || (view === 'player' && target === 'library');
      link.classList.toggle('is-active', active);
    });

    const isCatalog = view === 'library' || view === 'favorites' || view === 'recent';
    els.catalogView.classList.toggle('is-active', isCatalog);
    els.playerView.classList.toggle('is-active', view === 'player');
    els.jsonView.classList.toggle('is-active', view === 'json');

    if (isCatalog) renderCatalog();
    if (view === 'json') renderJsonView();

    if (updateHash) {
      window.history.replaceState(null, '', `#${view}`);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function openAddModal() {
    els.addFormError.classList.add('is-hidden');
    els.addGameForm.reset();
    els.addGameModal.classList.remove('is-hidden');
    els.newGameTitle.focus();
  }

  function closeAddModal() {
    els.addGameModal.classList.add('is-hidden');
  }

  async function copyText(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch {
      showToast('Copy failed — select text manually');
    }
  }

  function downloadJsonFile() {
    const data = JSON.stringify(exportableGames(state.games), null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'games.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Downloaded games.json');
  }

  function bindEvents() {
    els.brandLink.addEventListener('click', (e) => {
      e.preventDefault();
      state.activeCategory = 'All';
      state.browseMode = 'all';
      state.activeFolder = null;
      state.searchQuery = '';
      els.searchInput.value = '';
      renderCategoryFilters();
      switchView('library');
    });

    els.navLinks.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.view === 'library') {
          state.activeFolder = null;
        }
        switchView(btn.dataset.view);
      });
    });

    els.footerLinks.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.view === 'library') {
          state.activeFolder = null;
        }
        switchView(btn.dataset.view);
      });
    });

    els.heroPlayBtn.addEventListener('click', () => {
      if (state.games[0]) openGame(state.games[0].id);
      else openAddModal();
    });

    els.heroManageBtn.addEventListener('click', () => switchView('json'));

    els.browseModeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.browseMode = btn.dataset.browseMode;
        state.activeFolder = null;
        renderCatalog();
      });
    });

    els.genreFilterSelect.addEventListener('change', (e) => {
      state.activeCategory = e.target.value;
      renderCatalog();
    });

    els.folderBackBtn.addEventListener('click', () => {
      state.activeFolder = null;
      renderCatalog();
    });

    els.searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderCatalog();
    });

    els.sortSelect.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      renderCatalog();
    });

    els.themeToggleBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });

    els.clearSubViewBtn.addEventListener('click', () => {
      if (state.activeView === 'favorites') {
        state.favorites.clear();
        writeJsonStorage(STORAGE_KEYS.favorites, []);
        showToast('Favorites cleared');
      } else if (state.activeView === 'recent') {
        state.recent = [];
        writeJsonStorage(STORAGE_KEYS.recent, []);
        showToast('Recent history cleared');
      }
      renderCatalog();
    });

    els.emptyActionBtn.addEventListener('click', () => {
      if (state.activeView === 'library' && state.games.length === 0 && !state.searchQuery) {
        openAddModal();
        return;
      }
      state.searchQuery = '';
      state.activeCategory = 'All';
      state.activeFolder = null;
      els.searchInput.value = '';
      renderCategoryFilters();
      switchView('library');
    });

    // Player controls
    els.backToLibraryBtn.addEventListener('click', () => switchView('library'));
    els.playerFavBtn.addEventListener('click', () => {
      if (state.currentGameId) toggleFavorite(state.currentGameId);
    });
    els.playerReloadBtn.addEventListener('click', () => {
      const game = state.games.find((g) => g.id === state.currentGameId);
      if (game) mountPlayerIframe(game);
    });
    els.playerErrorRetryBtn.addEventListener('click', () => {
      const game = state.games.find((g) => g.id === state.currentGameId);
      if (game) mountPlayerIframe(game);
    });
    els.playerOpenTabBtn.addEventListener('click', () => {
      const game = state.games.find((g) => g.id === state.currentGameId);
      if (game && validateGameUrl(game.src)) {
        const link = document.createElement('a');
        link.href = game.src;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        link.remove();
      }
    });
    els.playerFullscreenBtn.addEventListener('click', () => {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      } else if (els.playerStage.requestFullscreen) {
        els.playerStage.requestFullscreen().catch(() => {
          showToast('Fullscreen is not available in this view');
        });
      }
    });
    els.copySnippetBtn.addEventListener('click', () => {
      copyText(els.playerJsonSnippet.textContent, 'Copied game JSON entry');
    });

    // Manage JSON controls
    els.formatJsonBtn.addEventListener('click', () => {
      try {
        const parsed = JSON.parse(els.jsonTextarea.value);
        els.jsonTextarea.value = JSON.stringify(parsed, null, 2);
        setJsonStatus('Formatted valid JSON', 'success');
      } catch (err) {
        setJsonStatus(`Invalid JSON: ${err.message}`, 'error');
      }
    });

    els.applyJsonBtn.addEventListener('click', () => {
      try {
        const parsed = JSON.parse(els.jsonTextarea.value);
        if (!Array.isArray(parsed)) {
          setJsonStatus('JSON must be an array of game objects', 'error');
          return;
        }
        const cleaned = sanitizeGamesArray(parsed);
        if (parsed.length > 0 && cleaned.length === 0) {
          setJsonStatus('No valid game entries found (check iframe src values)', 'error');
          return;
        }
        saveGames(cleaned);
        setJsonStatus(`Saved ${cleaned.length} ${cleaned.length === 1 ? 'game' : 'games'}`, 'success');
        showToast('Catalog updated');
      } catch (err) {
        setJsonStatus(`Invalid JSON: ${err.message}`, 'error');
      }
    });

    els.resetJsonBtn.addEventListener('click', () => {
      localStorage.removeItem(STORAGE_KEYS.catalog);
      state.games = sanitizeGamesArray(state.defaultGames);
      renderCategoryFilters();
      renderCatalog();
      renderJsonView();
      setJsonStatus('Reset to default games.json', 'success');
      showToast('Restored default games.json');
    });

    els.copyJsonBtn.addEventListener('click', () => {
      copyText(els.jsonTextarea.value, 'Copied games.json');
    });

    els.downloadJsonBtn.addEventListener('click', downloadJsonFile);

    els.importJsonBtn.addEventListener('click', () => els.importJsonInput.click());
    els.importJsonInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || ''));
          if (!Array.isArray(parsed)) {
            setJsonStatus('Imported file must contain a JSON array', 'error');
            return;
          }
          const cleaned = sanitizeGamesArray(parsed);
          if (cleaned.length === 0) {
            setJsonStatus('No valid game entries found in file', 'error');
            return;
          }
          saveGames(cleaned);
          setJsonStatus(`Imported ${cleaned.length} games`, 'success');
          showToast(`Imported ${cleaned.length} games`);
        } catch (err) {
          setJsonStatus(`Import failed: ${err.message}`, 'error');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    // Add Game Modal
    els.openAddModalBtn.addEventListener('click', openAddModal);
    els.footerAddBtn.addEventListener('click', openAddModal);
    els.closeAddModalBtn.addEventListener('click', closeAddModal);
    els.cancelAddModalBtn.addEventListener('click', closeAddModal);
    els.addGameModal.addEventListener('click', (e) => {
      if (e.target === els.addGameModal) closeAddModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !els.addGameModal.classList.contains('is-hidden')) {
        closeAddModal();
      }
    });

    els.addGameForm.addEventListener('submit', (e) => {
      e.preventDefault();
      els.addFormError.classList.add('is-hidden');

      const title = els.newGameTitle.value.trim();
      const rawIframe = els.newGameIframe.value.trim();
      const parsedEmbed = parseIframeInput(rawIframe, title);

      if (!title) {
        els.addFormError.textContent = 'Enter a game title.';
        els.addFormError.classList.remove('is-hidden');
        return;
      }

      if (!parsedEmbed) {
        els.addFormError.textContent =
          'Enter a valid <iframe src="..."> tag or an https://, http://, or /games/... URL.';
        els.addFormError.classList.remove('is-hidden');
        return;
      }

      const thumbRaw = els.newGameThumbnail.value.trim();
      const thumb = thumbRaw ? validateGameUrl(thumbRaw) : '';
      if (thumbRaw && !thumb) {
        els.addFormError.textContent = 'Cover image URL must use https://, http://, or a relative path.';
        els.addFormError.classList.remove('is-hidden');
        return;
      }

      const newEntry = {
        id: slugify(title),
        title,
        series: els.newGameSeries.value.trim(),
        category: els.newGameCategory.value,
        controls: els.newGameControls.value.trim() || 'Keyboard or mouse',
        description:
          els.newGameDescription.value.trim() ||
          'Play this embedded browser game right inside the frame.',
        thumbnail: thumb || '',
        iframe: parsedEmbed.iframe,
      };

      saveGames([newEntry, ...state.games]);
      closeAddModal();
      showToast(`Added ${title} to catalog`);
      if (state.activeView !== 'library' && state.activeView !== 'json') {
        switchView('library');
      }
    });
  }

  async function init() {
    const savedTheme = readJsonStorage(STORAGE_KEYS.theme, 'light');
    applyTheme(savedTheme);
    bindEvents();

    try {
      const response = await fetch('games.json', { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const loaded = await response.json();
      state.defaultGames = sanitizeGamesArray(loaded);
    } catch {
      state.defaultGames = [];
      els.catalogSummary.textContent = 'Could not load games.json. Add a game or import a JSON file.';
    }

    const customSaved = readJsonStorage(STORAGE_KEYS.catalog, null);
    state.games =
      Array.isArray(customSaved) && customSaved.length > 0
        ? sanitizeGamesArray(customSaved)
        : [...state.defaultGames];

    if (state.games[0]) {
      els.heroPlayBtn.textContent = `Play ${state.games[0].title}`;
    }

    renderCategoryFilters();

    const hash = window.location.hash.replace(/^#/, '');
    if (hash.startsWith('play/')) {
      const targetId = decodeURIComponent(hash.slice(5));
      if (state.games.some((g) => g.id === targetId)) {
        openGame(targetId);
        return;
      }
    }
    if (['library', 'favorites', 'recent', 'json'].includes(hash)) {
      switchView(hash, false);
    } else {
      renderCatalog();
    }
  }

  init();
}
