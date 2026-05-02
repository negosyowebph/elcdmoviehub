/* ============================================================
   CINEVAULT — Homepage (main.js)
   ============================================================ */

// --- State ---
let movies = [];
let heroMovies = [];
let currentHeroIdx = 0;
let heroTimer = null;
let activeCategory = 'All';

// --- Entry Point ---
document.addEventListener('DOMContentLoaded', async () => {
  initNavbar();
  initMobileMenu();
  updateFavoritesCount();

  // Show skeletons immediately
  showSkeletons('trending-track', 8);
  showSkeletons('latest-track', 8);
  showSkeletons('popular-track', 8);

  // Load data
  movies = await fetchMovies();

  if (!movies.length) {
    console.error('No movies loaded');
    return;
  }

  // Render everything
  buildHero();
  buildCarousels();
  initCategoryTabs();
  initCarousels();
  initFloatButton();

  // Animate page
  document.querySelector('.page-content')?.classList.add('page-enter');
});

/* ============================================================
   HERO BANNER
   ============================================================ */
function buildHero() {
  // Pick featured movies (or top trending)
  heroMovies = movies.filter(m => m.featured);
  if (heroMovies.length < 3) {
    heroMovies = movies.filter(m => m.categories.includes('Trending')).slice(0, 6);
  }

  const slidesContainer = document.getElementById('hero-slides');
  const indicatorsContainer = document.getElementById('hero-indicators');
  if (!slidesContainer || !indicatorsContainer) return;

  // Build slides
  slidesContainer.innerHTML = heroMovies.map((movie, i) => `
    <div class="hero-slide ${i === 0 ? 'active' : ''}" data-index="${i}">
      <div class="hero-bg" style="background-image: url('${movie.banner}')"></div>
      <div class="hero-gradient"></div>
      <div class="hero-content">
        <div class="hero-inner">
          <div class="hero-category-badge">
            ${movie.categories[0] || 'Featured'}
          </div>
          <h1 class="hero-title">${escapeHtml(movie.title)}</h1>
          <p class="hero-tagline">${escapeHtml(movie.tagline || '')}</p>
          <div class="hero-meta">
            <div class="hero-rating">
              ${starSVG()}
              ${movie.rating.toFixed(1)}
            </div>
            <span class="hero-year">${movie.year}</span>
            <span class="hero-duration">${movie.duration}</span>
          </div>
          <div class="hero-genres">
            ${(Array.isArray(movie.genre) ? movie.genre : [movie.genre])
              .map(g => `<span class="genre-pill">${escapeHtml(g)}</span>`)
              .join('')}
          </div>
          <p class="hero-description">${escapeHtml(movie.description)}</p>
          <div class="hero-actions">
            <a href="movie.html?id=${movie.id}" class="btn-primary">
              ${playSVG()} Watch Now
            </a>
            <a href="movie.html?id=${movie.id}" class="btn-secondary">
              ${infoSVG()} More Info
            </a>
          </div>
        </div>
      </div>
    </div>
  `).join('');

  // Build indicators
  indicatorsContainer.innerHTML = heroMovies.map((_, i) => `
    <button
      class="hero-dot ${i === 0 ? 'active' : ''}"
      data-index="${i}"
      aria-label="Go to slide ${i + 1}"
    ></button>
  `).join('');

  // Bind indicator clicks
  indicatorsContainer.querySelectorAll('.hero-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      goToSlide(parseInt(dot.dataset.index));
    });
  });

  // Bind arrow buttons
  document.getElementById('hero-prev')?.addEventListener('click', () => {
    goToSlide((currentHeroIdx - 1 + heroMovies.length) % heroMovies.length);
  });
  document.getElementById('hero-next')?.addEventListener('click', () => {
    goToSlide((currentHeroIdx + 1) % heroMovies.length);
  });

  // Start autoplay
  startHeroAutoplay();

  // Pause on hover
  const hero = document.getElementById('hero');
  hero?.addEventListener('mouseenter', stopHeroAutoplay);
  hero?.addEventListener('mouseleave', startHeroAutoplay);
}

function goToSlide(index) {
  const slides = document.querySelectorAll('.hero-slide');
  const dots = document.querySelectorAll('.hero-dot');

  slides[currentHeroIdx]?.classList.remove('active');
  dots[currentHeroIdx]?.classList.remove('active');

  currentHeroIdx = index;

  slides[currentHeroIdx]?.classList.add('active');
  dots[currentHeroIdx]?.classList.add('active');
}

function startHeroAutoplay() {
  stopHeroAutoplay();
  heroTimer = setInterval(() => {
    goToSlide((currentHeroIdx + 1) % heroMovies.length);
  }, 5500);
}

function stopHeroAutoplay() {
  if (heroTimer) {
    clearInterval(heroTimer);
    heroTimer = null;
  }
}

/* ============================================================
   CAROUSEL SECTIONS
   ============================================================ */
function buildCarousels() {
  renderSection('trending-track',
    movies.filter(m => m.categories.includes('Trending'))
  );
  renderSection('latest-track',
    movies.filter(m => m.categories.includes('Latest'))
  );
  renderSection('popular-track',
    movies.filter(m => m.categories.includes('Popular'))
  );

  // After rendering, update fav buttons
  updateAllFavButtons();
}

function renderSection(trackId, movieList) {
  const track = document.getElementById(trackId);
  if (!track) return;

  if (!movieList.length) {
    track.innerHTML = '<p style="color:var(--text-muted);padding:20px;">No movies found.</p>';
    return;
  }

  track.innerHTML = movieList.map(m => renderMovieCard(m)).join('');
}

function initCarousels() {
  initCarousel('trending-track', 'trending-prev', 'trending-next');
  initCarousel('latest-track',   'latest-prev',   'latest-next');
  initCarousel('popular-track',  'popular-prev',  'popular-next');
}

/* ============================================================
   CATEGORY TABS
   ============================================================ */
function initCategoryTabs() {
  const tabs = document.querySelectorAll('.cat-tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      activeCategory = tab.dataset.cat;
      filterByCategory(activeCategory);
    });
  });
}

function filterByCategory(cat) {
  const sections = [
    { id: 'trending-section',  labelId: 'trending-label',  cat: 'Trending' },
    { id: 'latest-section',    labelId: 'latest-label',    cat: 'Latest'   },
    { id: 'popular-section',   labelId: 'popular-label',   cat: 'Popular'  },
  ];

  if (cat === 'All') {
    // Restore all sections
    sections.forEach(s => {
      const el = document.getElementById(s.id);
      if (el) el.style.display = '';
    });
    renderSection('trending-track', movies.filter(m => m.categories.includes('Trending')));
    renderSection('latest-track',   movies.filter(m => m.categories.includes('Latest')));
    renderSection('popular-track',  movies.filter(m => m.categories.includes('Popular')));
  } else {
    // Show filtered results in trending section, hide others
    const filtered = movies.filter(m =>
      m.categories.some(c => c.toLowerCase() === cat.toLowerCase()) ||
      (Array.isArray(m.genre) ? m.genre : [m.genre]).some(g => g.toLowerCase() === cat.toLowerCase())
    );

    const trendingSection = document.getElementById('trending-section');
    const latestSection   = document.getElementById('latest-section');
    const popularSection  = document.getElementById('popular-section');
    const trendingLabel   = document.getElementById('trending-label');

    if (trendingSection) trendingSection.style.display = '';
    if (latestSection)   latestSection.style.display   = 'none';
    if (popularSection)  popularSection.style.display  = 'none';
    if (trendingLabel)   trendingLabel.textContent = `${cat} Movies`;

    renderSection('trending-track', filtered);
  }

  updateAllFavButtons();
}

/* ============================================================
   FLOATING WATCH BUTTON
   ============================================================ */
function initFloatButton() {
  const btn = document.getElementById('float-watch-btn');
  if (!btn) return;

  window.addEventListener('scroll', () => {
    btn.classList.toggle('visible', window.scrollY > 300);
  }, { passive: true });

  // Link to top trending movie
  const topTrending = movies.find(m => m.categories.includes('Trending'));
  if (topTrending) {
    btn.href = `movie.html?id=${topTrending.id}`;
  }
}
