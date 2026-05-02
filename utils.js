/* ============================================================
   CINEVAULT — Shared Utilities
   ============================================================ */

/**
 * Fetch all movies from JSON database
 */
async function fetchMovies() {
  try {
    const res = await fetch('assets/data/movies.json');
    if (!res.ok) throw new Error('Failed to load movies');
    return await res.json();
  } catch (err) {
    console.error('Error loading movies:', err);
    return [];
  }
}

/**
 * Get favorites from localStorage
 */
function getFavorites() {
  try {
    return JSON.parse(localStorage.getItem('cinevault_favorites') || '[]');
  } catch { return []; }
}

/**
 * Save favorites to localStorage
 */
function saveFavorites(favs) {
  localStorage.setItem('cinevault_favorites', JSON.stringify(favs));
}

/**
 * Toggle a movie in favorites
 */
function toggleFavorite(movieId) {
  const favs = getFavorites();
  const idx = favs.indexOf(movieId);
  if (idx === -1) {
    favs.push(movieId);
  } else {
    favs.splice(idx, 1);
  }
  saveFavorites(favs);
  updateAllFavButtons();
  updateFavoritesCount();
  return idx === -1; // returns true if added
}

/**
 * Check if a movie is in favorites
 */
function isFavorite(movieId) {
  return getFavorites().includes(movieId);
}

/**
 * Update all favorite buttons on the page
 */
function updateAllFavButtons() {
  document.querySelectorAll('.card-fav-btn').forEach(btn => {
    const id = parseInt(btn.dataset.id);
    btn.classList.toggle('active', isFavorite(id));
    btn.setAttribute('aria-label', isFavorite(id) ? 'Remove from favorites' : 'Add to favorites');
    btn.innerHTML = isFavorite(id) ? heartFilledSVG() : heartSVG();
  });
}

/**
 * Update favorites count badge in navbar
 */
function updateFavoritesCount() {
  const count = getFavorites().length;
  const badge = document.getElementById('fav-badge');
  if (!badge) return;
  badge.textContent = count;
  badge.classList.toggle('visible', count > 0);
}

/**
 * Generate movie card HTML
 */
function renderMovieCard(movie) {
  const fav = isFavorite(movie.id);
  const genreLabel = Array.isArray(movie.genre) ? movie.genre[0] : movie.genre;
  return `
    <div class="movie-card page-enter" data-id="${movie.id}">
      <a href="movie.html?id=${movie.id}">
        <div class="movie-poster">
          <img
            src="${movie.poster}"
            alt="${escapeHtml(movie.title)}"
            loading="lazy"
            onerror="this.src='https://picsum.photos/seed/fallback${movie.id}/300/450'"
          />
          <div class="card-overlay">
            <div class="card-rating">
              ${starSVG()}
              ${movie.rating.toFixed(1)}
            </div>
            <div class="card-genre">${escapeHtml(genreLabel)}</div>
            <button class="card-play-btn" onclick="event.preventDefault(); window.location='movie.html?id=${movie.id}'">
              ${playSVG()} Watch Now
            </button>
          </div>
        </div>
      </a>
      <button
        class="card-fav-btn ${fav ? 'active' : ''}"
        data-id="${movie.id}"
        onclick="handleFavClick(${movie.id}, event)"
        aria-label="${fav ? 'Remove from favorites' : 'Add to favorites'}"
      >
        ${fav ? heartFilledSVG() : heartSVG()}
      </button>
      <a href="movie.html?id=${movie.id}" style="text-decoration:none;color:inherit;">
        <div class="card-info">
          <div class="card-title">${escapeHtml(movie.title)}</div>
          <div class="card-meta">${movie.year} · ${movie.duration}</div>
        </div>
      </a>
    </div>
  `;
}

/**
 * Handle favorite button click
 */
function handleFavClick(id, event) {
  event.preventDefault();
  event.stopPropagation();
  const added = toggleFavorite(id);
  // Animate the button
  const btn = event.currentTarget;
  btn.style.transform = 'scale(1.3)';
  setTimeout(() => { btn.style.transform = ''; }, 200);
}

/**
 * Generate skeleton card HTML
 */
function renderSkeletonCard() {
  return `
    <div class="skeleton-card">
      <div class="skeleton-poster"></div>
      <div class="skeleton-info">
        <div class="skeleton-line"></div>
        <div class="skeleton-line short"></div>
      </div>
    </div>
  `;
}

/**
 * Show skeleton loaders in a carousel track
 */
function showSkeletons(trackId, count = 8) {
  const track = document.getElementById(trackId);
  if (!track) return;
  track.innerHTML = Array(count).fill(renderSkeletonCard()).join('');
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ---- SVG Icons ---- */
function starSVG() {
  return `<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`;
}
function heartSVG() {
  return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`;
}
function heartFilledSVG() {
  return `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`;
}
function playSVG() {
  return `<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><polygon points="5,3 19,12 5,21"/></svg>`;
}
function searchSVG() {
  return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>`;
}
function chevronLeftSVG() {
  return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`;
}
function chevronRightSVG() {
  return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>`;
}
function infoSVG() {
  return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;
}

/**
 * Initialize horizontal carousel with arrow buttons
 */
function initCarousel(trackId, prevBtnId, nextBtnId) {
  const track = document.getElementById(trackId);
  const prevBtn = document.getElementById(prevBtnId);
  const nextBtn = document.getElementById(nextBtnId);
  if (!track || !prevBtn || !nextBtn) return;

  const scrollAmount = () => Math.min(track.clientWidth * 0.75, 700);

  prevBtn.addEventListener('click', () => {
    track.scrollBy({ left: -scrollAmount(), behavior: 'smooth' });
  });
  nextBtn.addEventListener('click', () => {
    track.scrollBy({ left: scrollAmount(), behavior: 'smooth' });
  });
}

/**
 * Initialize sticky navbar scroll effect
 */
function initNavbar() {
  const navbar = document.getElementById('navbar');
  if (!navbar) return;
  const onScroll = () => {
    navbar.classList.toggle('scrolled', window.scrollY > 40);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/**
 * Initialize mobile hamburger menu
 */
function initMobileMenu() {
  const hamburger = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobile-menu');
  const overlay = document.getElementById('menu-overlay');
  if (!hamburger || !mobileMenu || !overlay) return;

  const close = () => {
    hamburger.classList.remove('open');
    mobileMenu.classList.remove('open');
    overlay.classList.remove('open');
    document.body.style.overflow = '';
  };

  hamburger.addEventListener('click', () => {
    const isOpen = mobileMenu.classList.contains('open');
    if (isOpen) { close(); return; }
    hamburger.classList.add('open');
    mobileMenu.classList.add('open');
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  });

  overlay.addEventListener('click', close);
  mobileMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', close));
}
