const apiKey = 'f1644f629d7f4db08fe91a5eb3a16900';

// Global Language Variable (Default: 'id')
let currentLang = 'id';

// Gambar Fallback Lokal (SVG Base64) - Aman 100% tanpa jaringan luar
const localPlaceholder = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='150' viewBox='0 0 300 150'%3E%3Crect width='300' height='150' fill='%23cccccc'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='16' fill='%23666666'%3ENo Image Available%3C/text%3E%3C/svg%3E";

// Cadangan online yang lebih stabil jika memerlukan URL eksternal
const onlinePlaceholder = 'https://placehold.co/300x150/cccccc/666666?text=No+Image';

const newsContainer = document.getElementById('news-container');
const loadingElement = document.getElementById('loading');
const searchForm = document.getElementById('search-form');
const searchInput = document.getElementById('search-input');

const apiStatus = document.getElementById('api-status');
const statusText = document.getElementById('status-text');
const dateDisplay = document.getElementById('date-display');

const themeToggleBtn = document.getElementById('theme-toggle');
const themeIcon = document.getElementById('theme-icon');
const themeText = document.getElementById('theme-text');
const categoryButtons = document.querySelectorAll('.nav-item');

const langSelectTop = document.getElementById('lang-select-top');
const langNavButtons = document.querySelectorAll('.lang-btn');

// Kamus Teks untuk UI Multibahasa
const i18n = {
  id: {
    placeholder: "Cari berita, ID (2352), atau source:bbc...",
    loading: "Memuat berita untuk",
    notFound: "Berita tidak ditemukan untuk",
    apiConnected: "API Terhubung",
    apiDisconnected: "API Terputus",
    cat_all: "SEMUA",
    cat_politics: "POLITIK",
    cat_business: "BISNIS",
    cat_world: "DUNIA",
    cat_tech: "TEKNOLOGI",
    cat_science: "SAINS",
    cat_entertainment: "HIBURAN",
    cat_health: "KESEHATAN",
    cat_sports: "OLAHRAGA"
  },
  en: {
    placeholder: "Search news, ID (2352), or source:bbc...",
    loading: "Loading news for",
    notFound: "No news found for",
    apiConnected: "API Connected",
    apiDisconnected: "API Disconnected",
    cat_all: "ALL",
    cat_politics: "POLITICS",
    cat_business: "BUSINESS",
    cat_world: "WORLD",
    cat_tech: "TECH",
    cat_science: "SCIENCE",
    cat_entertainment: "ENTERTAINMENT",
    cat_health: "HEALTH",
    cat_sports: "SPORTS"
  }
};

// 1. Tanggal Realtime Sesuai Bahasa
function setRealtimeDate() {
  const locale = currentLang === 'id' ? 'id-ID' : 'en-US';
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  dateDisplay.innerText = new Date().toLocaleDateString(locale, options);
}

// 2. Fungsi Mengubah Bahasa Aplikasi & Fetch Ulang
function changeLanguage(newLang) {
  currentLang = newLang;

  // Sync Dropdown & Button UI
  if (langSelectTop) langSelectTop.value = newLang;
  langNavButtons.forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-lang') === newLang);
  });

  // Update Teks UI
  if (searchInput) searchInput.placeholder = i18n[currentLang].placeholder;
  categoryButtons.forEach(btn => {
    const key = btn.getAttribute('data-key');
    if (i18n[currentLang][key]) btn.innerText = i18n[currentLang][key];
  });

  setRealtimeDate();

  // Reload Berita dengan Bahasa Baru
  const activeCategoryBtn = document.querySelector('.nav-item.active');
  const currentCategory = activeCategoryBtn ? activeCategoryBtn.getAttribute('data-category') : 'earthquake';
  fetchNews(searchInput.value.trim() || currentCategory);
}

// Event Listeners Bahasa
if (langSelectTop) {
  langSelectTop.addEventListener('change', (e) => changeLanguage(e.target.value));
}
langNavButtons.forEach(btn => {
  btn.addEventListener('click', () => changeLanguage(btn.getAttribute('data-lang')));
});

// 3. Dark / Light Mode Toggle
themeToggleBtn.addEventListener('click', () => {
  document.body.classList.toggle('dark-mode');
  const isDark = document.body.classList.contains('dark-mode');
  themeIcon.innerText = isDark ? '☀️' : '🌙';
  themeText.innerText = isDark ? 'Light' : 'Dark';
});

// 4. Update Status API Badge
function updateApiStatus(isConnected, message = '') {
  if (isConnected) {
    apiStatus.className = 'status-badge connected';
    statusText.innerText = i18n[currentLang].apiConnected;
  } else {
    apiStatus.className = 'status-badge disconnected';
    statusText.innerText = message || i18n[currentLang].apiDisconnected;
  }
}

// 5. Fetch Berita (Termasuk Parameter Language)
function fetchNews(query) {
  loadingElement.style.display = 'block';
  loadingElement.innerText = `${i18n[currentLang].loading} "${query}"...`;
  newsContainer.innerHTML = '';

  const lowerQuery = query.toLowerCase().trim();

  if (lowerQuery.startsWith('suggest:')) {
    const targetUrl = query.replace(/^suggest:/i, '').trim();
    suggestSource(targetUrl);
    return;
  }

  if (lowerQuery.startsWith('source:')) {
    const sourceName = query.replace(/^source:/i, '').trim();
    searchSources(sourceName);
    return;
  }

  const isIdQuery = /^[\d, ]+$/.test(query);
  if (isIdQuery) {
    retrieveNewsById(query);
    return;
  }

  searchStandardNews(query);
}

function searchStandardNews(query) {
  // Tanpa parameter &language= agar API mengembalikan semua berita global secara maksimal
  const url = `https://api.worldnewsapi.com/search-news?text=${encodeURIComponent(query)}&number=50`;
  
  fetchData(url, data => {
    renderArticles(data.news, query);
  });
}

function suggestSource(sourceUrl) {
  const params = new URLSearchParams({ 'url': sourceUrl, 'language': currentLang });
  const endpoint = `https://api.worldnewsapi.com/suggest-news-source?${params.toString()}`;

  fetch(endpoint, { method: 'POST', headers: { 'x-api-key': apiKey } })
    .then(res => res.json())
    .then(data => {
      updateApiStatus(true);
      loadingElement.style.display = 'none';
      newsContainer.innerHTML = `<div style="grid-column: 1/-1; text-align: center; padding: 2rem;"><h3>Success!</h3><p>${data.message}</p></div>`;
    })
    .catch(err => handleError(err));
}

function searchSources(sourceName) {
  fetchData(`https://api.worldnewsapi.com/search-news-sources?name=${encodeURIComponent(sourceName)}`, data => {
    renderSources(data.sources, sourceName);
  });
}

function retrieveNewsById(ids) {
  fetchData(`https://api.worldnewsapi.com/retrieve-news?ids=${encodeURIComponent(ids)}`, data => {
    renderArticles(data.news, ids);
  });
}

function fetchData(url, onSuccess) {
  fetch(url, { method: 'GET', headers: { 'x-api-key': apiKey } })
    .then(res => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then(data => {
      updateApiStatus(true);
      loadingElement.style.display = 'none';
      onSuccess(data);
    })
    .catch(err => handleError(err));
}

function renderArticles(articles, query) {
  if (!articles || articles.length === 0) {
    newsContainer.innerHTML = `<p style="grid-column: 1/-1; text-align:center; padding: 2rem;">${i18n[currentLang].notFound} "<b>${query}</b>".</p>`;
    return;
  }

  // Menyaring artikel duplikat berdasarkan judul
  const uniqueArticles = [];
  const seenTitles = new Set();

  articles.forEach(article => {
    const normalizedTitle = article.title ? article.title.trim().toLowerCase() : '';
    if (normalizedTitle && !seenTitles.has(normalizedTitle)) {
      seenTitles.add(normalizedTitle);
      uniqueArticles.push(article);
    }
  });

  uniqueArticles.forEach(article => {
    const card = document.createElement('div');
    card.className = 'news-card';

    const hasValidImage = article.image && (article.image.startsWith('http://') || article.image.startsWith('https://'));
    const imageUrl = hasValidImage ? article.image : localPlaceholder;

    const snippetText = article.summary || (article.text ? article.text.substring(0, 100) + '...' : 'Tidak ada deskripsi.');
    const locale = currentLang === 'id' ? 'id-ID' : 'en-US';
    const formattedDate = article.publish_date 
      ? new Date(article.publish_date).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })
      : 'N/A';

    // PERBAIKAN UTAMA: this.src=localPlaceholder (Tanpa tanda kutip string SVG)
    card.innerHTML = `
      <img src="${imageUrl}" alt="${article.title || 'News'}" onerror="this.onerror=null; this.src=localPlaceholder;">
      <div class="news-content">
        <h2 class="news-title">
          <a href="${article.url}" target="_blank" rel="noopener noreferrer">${article.title}</a>
        </h2>
        <p class="news-snippet">${snippetText}</p>
        <div class="news-footer">
          Published: ${formattedDate}
        </div>
      </div>
    `;

    newsContainer.appendChild(card);
  });
}

function renderSources(sources, query) {
  if (!sources || sources.length === 0) {
    newsContainer.innerHTML = `<p style="grid-column: 1/-1; text-align:center; padding: 2rem;">${i18n[currentLang].notFound} "<b>${query}</b>".</p>`;
    return;
  }

  sources.forEach(source => {
    const card = document.createElement('div');
    card.className = 'news-card';
    card.innerHTML = `
      <div class="news-content">
        <span style="font-size: 0.7rem; font-weight: bold; color: var(--topbar-bg);">NEWS SOURCE</span>
        <h2 class="news-title" style="margin-top: 6px;"><a href="${source.url}" target="_blank">${source.name}</a></h2>
        <p class="news-snippet">Language: <b>${source.language ? source.language.toUpperCase() : 'N/A'}</b></p>
        <div class="news-footer">
          <a href="${source.url}" target="_blank" style="color: var(--topbar-bg); font-weight: bold; text-decoration: none;">Visit Site &rarr;</a>
        </div>
      </div>
    `;
    newsContainer.appendChild(card);
  });
}

function handleError(error) {
  updateApiStatus(false, `API Error (${error.message})`);
  console.error('Fetch Error:', error);
  loadingElement.innerHTML = `<p style="color: #e74c3c; font-weight: bold;">Gagal memuat data: ${error.message}</p>`;
}

// Event Listeners Search & Kategori
searchForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const keyword = searchInput.value.trim();
  if (keyword) fetchNews(keyword);
});

categoryButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    categoryButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const category = btn.getAttribute('data-category');
    searchInput.value = '';
    fetchNews(category);
  });
});

// Load awal
changeLanguage('id');