/* ============================================================
   CINEVAULT — Movie Detail Page (movie.js)
   ============================================================ */

document.addEventListener('DOMContentLoaded', async () => {
  initNavbar();
  initMobileMenu();
  updateFavoritesCount();

  // Get movie ID from URL
  const params = new URLSearchParams(window.location.search);
  const movieId = parseInt(params.get('id'));

  if (!movieId) {
    showError('Movie not found.');
    return;
  }

  // Load skeleton
  showDetailSkeleton();

  // Fetch all movies
  const movies = await fetchMovies();
  const movie = movies.find(m => m.id === movieId);

  if (!movie) {
    showError('The movie you requested could not be found.');
    return;
  }

  // Render movie details
  renderMovieDetail(movie);
  renderRelatedMovies(movies, movie);

  // Scroll to top
  window.scrollTo({ top: 0, behavior: 'instant' });
});

/* ============================================================
   RENDER MOVIE DETAIL
   ============================================================ */
function renderMovieDetail(movie) {
  document.title = `${movie.title} — CineVault`;

  // Set banner background
  const bannerBg = document.getElementById('player-banner-bg');
  if (bannerBg) bannerBg.style.backgroundImage = `url('${movie.banner}')`;

  // Render video player
  const playerContainer = document.getElementById('video-player');
  if (playerContainer) {
    playerContainer.innerHTML = `
      <div class="video-wrapper">
        <iframe
          src="${movie.video}?autoplay=0&rel=0&modestbranding=1"
          title="${escapeHtml(movie.title)} Trailer"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen
        ></iframe>
      </div>
    `;
  }

  // Render movie info
  const infoContainer = document.getElementById('movie-info');
  if (!infoContainer) return;

  const isFav = isFavorite(movie.id);
  const genres = Array.isArray(movie.genre) ? movie.genre : [movie.genre];
  const starsHtml = renderStars(movie.rating);

  infoContainer.innerHTML = `
    <div class="movie-detail-grid page-enter">
      <!-- Poster -->
      <div>
        <div class="detail-poster">
          <img
            src="${movie.poster}"
            alt="${escapeHtml(movie.title)}"
            onerror="this.src='https://picsum.photos/seed/fallback${movie.id}/300/450'"
          />
        </div>
      </div>

      <!-- Info -->
      <div class="detail-info">
        <h1 class="detail-title">${escapeHtml(movie.title)}</h1>
        <p class="detail-tagline">"${escapeHtml(movie.tagline || '')}"</p>

        <div class="detail-meta-row">
          <div class="detail-rating">
            ${starsHtml}
            <span>${movie.rating.toFixed(1)}</span>
            <span class="rating-max">/ 10</span>
          </div>
          <span class="detail-badge">${movie.year}</span>
          <span class="detail-badge">${movie.duration}</span>
        </div>

        <div class="detail-genres">
          ${genres.map(g => `<span class="detail-genre-pill">${escapeHtml(g)}</span>`).join('')}
        </div>

        <p class="detail-description">${escapeHtml(movie.description)}</p>

        <div class="detail-credits">
          <div class="credit-item">
            <label>Director</label>
            <span>${escapeHtml(movie.director)}</span>
          </div>
          <div class="credit-item">
            <label>Cast</label>
            <span>${movie.cast.slice(0, 3).map(escapeHtml).join(', ')}</span>
          </div>
          <div class="credit-item">
            <label>Genre</label>
            <span>${genres.map(escapeHtml).join(', ')}</span>
          </div>
          <div class="credit-item">
            <label>Release Year</label>
            <span>${movie.year}</span>
          </div>
        </div>

        <div class="detail-actions">
          <a href="#video-player" class="btn-primary" onclick="scrollToPlayer()">
            ${playSVG()} Watch Trailer
          </a>
          <button
            class="btn-secondary fav-detail-btn ${isFav ? 'fav-active' : ''}"
            id="detail-fav-btn"
            onclick="handleDetailFav(${movie.id})"
          >
            ${isFav ? heartFilledSVG() : heartSVG()}
            <span id="fav-btn-text">${isFav ? 'Remove Favorite' : 'Add to Favorites'}</span>
          </button>
        </div>
      </div>
    </div>
  `;
}

/**
 * Render star rating display
 */
function renderStars(rating) {
  const stars = Math.round(rating / 2);
  return Array.from({ length: 5 }, (_, i) => `
    <svg width="14" height="14" viewBox="0 0 24 24"
      fill="${i < stars ? '#f5c518' : 'none'}"
      stroke="#f5c518"
      stroke-width="1.5"
    >
      <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"/>
    </svg>
  `).join('');
}

/**
 * Toggle favorite from detail page
 */
function handleDetailFav(movieId) {
  const added = toggleFavorite(movieId);
  const btn = document.getElementById('detail-fav-btn');
  const text = document.getElementById('fav-btn-text');
  if (!btn || !text) return;

  if (added) {
    btn.classList.add('fav-active');
    btn.style.borderColor = 'var(--accent)';
    btn.style.color = 'var(--accent)';
    text.textContent = 'Remove Favorite';
    btn.querySelector('svg')?.replaceWith(createSVGElement(heartFilledSVG()));
  } else {
    btn.classList.remove('fav-active');
    btn.style.borderColor = '';
    btn.style.color = '';
    text.textContent = 'Add to Favorites';
    btn.querySelector('svg')?.replaceWith(createSVGElement(heartSVG()));
  }

  // Pulse animation
  btn.style.transform = 'scale(1.05)';
  setTimeout(() => { btn.style.transform = ''; }, 200);
}

function createSVGElement(svgString) {
  const div = document.createElement('div');
  div.innerHTML = svgString;
  return div.firstChild;
}

function scrollToPlayer() {
  document.getElementById('video-player')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

/* ============================================================
   RELATED MOVIES
   ============================================================ */
function renderRelatedMovies(allMovies, currentMovie) {
  const container = document.getElementById('related-movies-grid');
  if (!container) return;

  // Find movies with matching genre or category
  const currentGenres = Array.isArray(currentMovie.genre)
    ? currentMovie.genre
    : [currentMovie.genre];

  const related = allMovies
    .filter(m => {
      if (m.id === currentMovie.id) return false;
      const mGenres = Array.isArray(m.genre) ? m.genre : [m.genre];
      const hasGenreMatch = mGenres.some(g => currentGenres.includes(g));
      const hasCatMatch   = m.categories.some(c => currentMovie.categories.includes(c));
      return hasGenreMatch || hasCatMatch;
    })
    .slice(0, 8);

  if (!related.length) {
    container.innerHTML = '<p style="color:var(--text-muted);">No related movies found.</p>';
    return;
  }

  container.innerHTML = related.map(m => renderMovieCard(m)).join('');
  updateAllFavButtons();
}

/* ============================================================
   SKELETON / ERROR STATES
   ============================================================ */
function showDetailSkeleton() {
  const infoContainer = document.getElementById('movie-info');
  if (!infoContainer) return;
  infoContainer.innerHTML = `
    <div class="movie-detail-grid">
      <div>
        <div class="skeleton-poster" style="width:220px;aspect-ratio:2/3;border-radius:10px;background:var(--bg-card);position:relative;overflow:hidden;">
          <div style="position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,0.04),transparent);animation:shimmer 1.6s infinite;"></div>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:16px;">
        ${[180, 120, 80, 60, 300, 300, 240].map(w => `
          <div style="height:16px;width:${w}px;max-width:100%;background:var(--bg-card);border-radius:4px;position:relative;overflow:hidden;">
            <div style="position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,0.04),transparent);animation:shimmer 1.6s infinite;"></div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function showError(message) {
  const infoContainer = document.getElementById('movie-info');
  if (!infoContainer) return;
  infoContainer.innerHTML = `
    <div style="text-align:center;padding:80px 20px;">
      <div style="font-size:56px;margin-bottom:16px;">🎬</div>
      <h2 style="font-family:'Bebas Neue',sans-serif;font-size:32px;letter-spacing:2px;color:var(--text-secondary);margin-bottom:8px;">Oops!</h2>
      <p style="color:var(--text-muted);margin-bottom:24px;">${message}</p>
      <a href="index.html" class="btn-primary">← Back to Home</a>
    </div>
  `;
}
