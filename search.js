/* ============================================================
   CINEVAULT — Search Page (search.js)
   ============================================================ */

let allMovies = [];
let activeFilter = 'All';
let searchQuery = '';
let searchDebounceTimer = null;

document.addEventListener('DOMContentLoaded', async () => {
  initNavbar();
  initMobileMenu();
  updateFavoritesCount();

  // Show loading skeletons
  const grid = document.getElementById('results-grid');
  if (grid) {
    grid.innerHTML = Array(12).fill(renderSkeletonCard()).join('');
  }

  // Load movies
  allMovies = await fetchMovies();

  // Read URL params
  const params = new URLSearchParams(window.location.search);
  const urlQuery = params.get('q') || '';
  const urlCat   = params.get('cat') || 'All';

  // Set initial search input value
  const searchInput = document.getElementById('search-input');
  if (searchInput && urlQuery) {
    searchInput.value = urlQuery;
    document.getElementById('search-clear')?.classList.add('visible');
  }

  // Set initial filter
  activeFilter = urlCat;
  searchQuery  = urlQuery;

  // Activate correct filter chip
  document.querySelectorAll('.filter-chip').forEach(chip => {
    chip.classList.toggle('active', chip.dataset.cat === activeFilter);
  });

  // Focus search input
  searchInput?.focus();

  // Initial render
  renderResults();

  // Bind search input
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      clearTimeout(searchDebounceTimer);
      const val = searchInput.value.trim();
      document.getElementById('search-clear')?.classList.toggle('visible', val.length > 0);
      searchDebounceTimer = setTimeout(() => {
        searchQuery = val;
        updateUrlParams();
        renderResults();
      }, 200);
    });

    searchInput.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        clearSearch();
        searchInput.blur();
      }
    });
  }

  // Bind clear button
  document.getElementById('search-clear')?.addEventListener('click', clearSearch);

  // Bind filter chips
  document.querySelectorAll('.filter-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      activeFilter = chip.dataset.cat;
      updateUrlParams();
      renderResults();
    });
  });
});

/**
 * Clear search input
 */
function clearSearch() {
  const input = document.getElementById('search-input');
  if (input) { input.value = ''; input.focus(); }
  document.getElementById('search-clear')?.classList.remove('visible');
  searchQuery = '';
  updateUrlParams();
  renderResults();
}

/**
 * Update URL params without page reload
 */
function updateUrlParams() {
  const params = new URLSearchParams();
  if (searchQuery) params.set('q', searchQuery);
  if (activeFilter !== 'All') params.set('cat', activeFilter);
  const newUrl = `${window.location.pathname}${params.toString() ? '?' + params.toString() : ''}`;
  window.history.replaceState({}, '', newUrl);
}

/**
 * Filter and render results
 */
function renderResults() {
  const grid = document.getElementById('results-grid');
  const countEl = document.getElementById('results-count');
  if (!grid) return;

  let results = [...allMovies];

  // Filter by category
  if (activeFilter !== 'All') {
    results = results.filter(m => {
      const genres = Array.isArray(m.genre) ? m.genre : [m.genre];
      return (
        m.categories.some(c => c.toLowerCase() === activeFilter.toLowerCase()) ||
        genres.some(g => g.toLowerCase() === activeFilter.toLowerCase())
      );
    });
  }

  // Filter by search query
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    results = results.filter(m => {
      const genres = Array.isArray(m.genre) ? m.genre : [m.genre];
      return (
        m.title.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        genres.some(g => g.toLowerCase().includes(q)) ||
        m.director.toLowerCase().includes(q) ||
        m.cast.some(c => c.toLowerCase().includes(q)) ||
        String(m.year).includes(q)
      );
    });
  }

  // Update count
  if (countEl) {
    const queryDisplay = searchQuery
      ? `"<strong>${escapeHtml(searchQuery)}"</strong>`
      : (activeFilter !== 'All' ? `<strong>${activeFilter}</strong>` : 'All Movies');
    countEl.innerHTML = results.length
      ? `${results.length} result${results.length !== 1 ? 's' : ''} for ${queryDisplay}`
      : '';
  }

  // Render grid
  if (!results.length) {
    grid.innerHTML = `
      <div class="no-results" style="grid-column:1/-1;">
        <span class="no-results-icon">🔍</span>
        <h3>No Results Found</h3>
        <p>Try different keywords or browse by category</p>
      </div>
    `;
    return;
  }

  // Staggered animation
  grid.innerHTML = results.map((movie, i) => {
    const card = renderMovieCard(movie);
    // Add stagger delay to each card
    return card.replace('class="movie-card page-enter"',
      `class="movie-card page-enter" style="animation-delay:${i * 0.04}s"`);
  }).join('');

  updateAllFavButtons();
}
