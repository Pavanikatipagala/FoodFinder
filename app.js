// FoodFinder — Tailwind UI friendly (TheMealDB) with persisted random ratings & prices
const searchBtn = document.getElementById('searchBtn');
const randomBtn = document.getElementById('randomBtn');
const searchInput = document.getElementById('searchInput');
const results = document.getElementById('results');
const areaSelect = document.getElementById('areaSelect');
const categorySelect = document.getElementById('categorySelect');
const viewFavBtn = document.getElementById('viewFavBtn');
const viewAllBtn = document.getElementById('viewAllBtn');
const chipContainer = document.getElementById('chipContainer');

const API_BASE = 'https://www.themealdb.com/api/json/v1/1';
const LS_KEY = 'foodfinder_favorites_v1';
const LS_META = 'foodfinder_meta_v1'; // for ratings/prices

function loadFavorites() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return new Set();
    return new Set(JSON.parse(raw));
  } catch { return new Set(); }
}
function saveFavorites(set) {
  localStorage.setItem(LS_KEY, JSON.stringify(Array.from(set)));
}

function loadMeta() {
  try {
    const raw = localStorage.getItem(LS_META);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch { return {}; }
}
function saveMeta(obj) {
  localStorage.setItem(LS_META, JSON.stringify(obj));
}

async function fetchJSON(url) {
  try {
    const r = await fetch(url);
    return await r.json();
  } catch (e) {
    console.error('Fetch error', e);
    return null;
  }
}

async function searchMeals(query) {
  if (!query) return null;
  const data = await fetchJSON(`${API_BASE}/search.php?s=${encodeURIComponent(query)}`);
  return data ? data.meals : null;
}
async function getRandomMeal() {
  const data = await fetchJSON(`${API_BASE}/random.php`);
  return data ? data.meals : null;
}
async function listAreas() {
  const data = await fetchJSON(`${API_BASE}/list.php?a=list`);
  return data ? data.meals : null;
}
async function listCategories() {
  const data = await fetchJSON(`${API_BASE}/list.php?c=list`);
  return data ? data.meals : null;
}
async function filterByArea(area) {
  const data = await fetchJSON(`${API_BASE}/filter.php?a=${encodeURIComponent(area)}`);
  return data ? data.meals : null;
}
async function filterByCategory(cat) {
  const data = await fetchJSON(`${API_BASE}/filter.php?c=${encodeURIComponent(cat)}`);
  return data ? data.meals : null;
}
async function getMealById(id) {
  const data = await fetchJSON(`${API_BASE}/lookup.php?i=${id}`);
  return data ? (data.meals ? data.meals[0] : null) : null;
}

// ensure rating/price exists for a meal id
function ensureMetaFor(id) {
  const meta = loadMeta();
  if (!meta[id]) {
    // rating 3.5 - 5.0
    const rating = (Math.round((3.4 + Math.random() * 1.6) * 10) / 10);
    // price between 80 - 499 (rupees)
    const price = Math.floor(80 + Math.random() * 420);
    meta[id] = { rating, price };
    saveMeta(meta);
  }
  return loadMeta()[id];
}

// helper to escape HTML in text
function escapeHtml(s) { if (!s) return ''; return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'); }

function renderMeals(meals) {
  results.innerHTML = '';
  if (!meals || meals.length === 0) {
    results.innerHTML = `<div class="col-span-full"><div class="p-6 bg-white rounded-md text-center shadow-sm">No results found.</div></div>`;
    return;
  }

  const favSet = loadFavorites();

  meals.forEach(meal => {
    const id = meal.idMeal;
    const name = meal.strMeal;
    const thumb = meal.strMealThumb || '';
    const category = meal.strCategory || '—';
    const area = meal.strArea || '—';

    const meta = ensureMetaFor(id);
    const rating = meta.rating;
    const price = meta.price;

    const card = document.createElement('div');
    card.className = 'food-card p-0 overflow-hidden';
    card.innerHTML = `
      <div class="relative">
        <img class="img w-full" src="${thumb}" alt="${escapeHtml(name)}" loading="lazy" />
        <div class="absolute left-3 top-3 badge">${escapeHtml(area)}</div>
        <div class="absolute right-3 top-3 badge">${escapeHtml(category)}</div>
        <div class="absolute right-3 bottom-3 flex items-center gap-2">
          <div class="px-2 py-1 bg-white/90 rounded-md text-xs font-semibold">${rating.toFixed(1)} ★</div>
          <div class="px-2 py-1 bg-white/90 rounded-md text-xs">₹${price}</div>
        </div>
      </div>
      <div class="p-3">
        <div class="flex items-start justify-between gap-2">
          <h3 class="text-md font-semibold leading-snug">${escapeHtml(name)}</h3>
          <div class="text-sm text-slate-500">${escapeHtml(area)}</div>
        </div>
        <p class="text-sm text-slate-500 mt-2">${escapeHtml(category)}</p>
        <div class="mt-4 flex items-center gap-2">
          <button class="view-btn text-sm px-3 py-1.5 border rounded-md">View</button>
          <button class="fav-btn text-sm px-3 py-1.5 border rounded-md ${favSet.has(id) ? 'fav-saved' : ''}">${favSet.has(id) ? '♥ Saved' : '♡ Favorite'}</button>
        </div>
      </div>
    `;
    results.appendChild(card);

    // attach handlers
    card.querySelector('.fav-btn').addEventListener('click', () => {
      const s = loadFavorites();
      if (s.has(id)) {
        s.delete(id);
        card.querySelector('.fav-btn').classList.remove('fav-saved');
        card.querySelector('.fav-btn').textContent = '♡ Favorite';
      } else {
        s.add(id);
        card.querySelector('.fav-btn').classList.add('fav-saved');
        card.querySelector('.fav-btn').textContent = '♥ Saved';
      }
      saveFavorites(s);
    });

    card.querySelector('.view-btn').addEventListener('click', async () => {
      const full = await getMealById(id);
      if (full) showMealModal(full, meta);
    });
  });
}

// modal (tailwind-ish markup)
function showMealModal(meal, meta = null) {
  const overlay = document.createElement('div');
  overlay.className = 'fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4';

  const modal = document.createElement('div');
  modal.className = 'bg-white rounded-xl max-w-3xl w-full mx-4 overflow-auto';
  modal.innerHTML = `
    <div class="p-4 sm:p-6">
      <div class="flex items-start justify-between gap-4">
        <div>
          <h2 class="text-xl font-semibold">${escapeHtml(meal.strMeal)}</h2>
          <div class="text-sm text-slate-500 mt-1">${escapeHtml(meal.strCategory || '—')} • ${escapeHtml(meal.strArea || '—')}</div>
        </div>
        <div class="flex items-center gap-3">
          ${meta ? `<div class="text-sm px-3 py-1 bg-slate-100 rounded-md">⭐ ${meta.rating.toFixed(1)}</div><div class="text-sm px-3 py-1 bg-slate-100 rounded-md">₹${meta.price}</div>` : ''}
          <button class="close-btn text-slate-500 hover:text-slate-700">Close</button>
        </div>
      </div>

      <div class="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="md:col-span-1">
          <img src="${meal.strMealThumb}" class="w-full rounded-md" alt="${escapeHtml(meal.strMeal)}" />
        </div>
        <div class="md:col-span-2">
          <h4 class="font-semibold">Ingredients</h4>
          <ul class="list-disc pl-5 mt-2 text-sm text-slate-600">
            ${ingredientsHtml(meal)}
          </ul>

          <h4 class="font-semibold mt-4">Instructions</h4>
          <p class="mt-2 text-sm whitespace-pre-line text-slate-700">${escapeHtml(meal.strInstructions || '')}</p>
        </div>
      </div>
    </div>
  `;
  overlay.appendChild(modal);
  document.body.appendChild(overlay);

  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
  modal.querySelector('.close-btn').addEventListener('click', () => overlay.remove());
}

function ingredientsHtml(meal) {
  const parts = [];
  for (let i=1;i<=20;i++) {
    const ing = meal['strIngredient'+i];
    const ms = meal['strMeasure'+i];
    if (ing && ing.trim()) parts.push(`<li>${escapeHtml(((ms||'') + ' ' + ing).trim())}</li>`);
  }
  return parts.join('');
}

// ---------------------- NEW: fetchPopular ----------------------
async function fetchPopular() {
  // categories we want to combine for a "many items" view
  const categories = ['Chicken','Seafood','Dessert','Vegetarian','Breakfast','Beef'];
  const seen = new Set();
  const combined = [];

  for (const cat of categories) {
    try {
      const filt = await filterByCategory(cat); // returns minimal objects (id, name, thumb)
      if (!filt) continue;
      // for each minimal result, fetch full details to keep consistent display
      for (const m of filt) {
        if (!m || !m.idMeal) continue;
        if (seen.has(m.idMeal)) continue;
        const full = await getMealById(m.idMeal);
        if (full) {
          combined.push(full);
          seen.add(m.idMeal);
        }
        // stop early if we have enough items
        if (combined.length >= 24) break;
      }
    } catch (e) { console.warn('popular fetch err', e); }
    if (combined.length >= 24) break;
  }
  return combined;
}
// ---------------------------------------------------------------

// events
searchBtn.addEventListener('click', async () => {
  const q = searchInput.value.trim();
  if (!q) return;

  // try direct search first
  let meals = await searchMeals(q);

  // if search returned nothing or only 1 item, attempt a fallback:
  if (!meals || meals.length <= 1) {
    // prefer using selected category or area for broader results
    if (categorySelect.value) {
      const filt = await filterByCategory(categorySelect.value);
      if (filt) {
        const arr = [];
        for (const m of filt) {
          const full = await getMealById(m.idMeal);
          if (full) arr.push(full);
          if (arr.length >= 30) break;
        }
        meals = arr;
      }
    } else if (areaSelect.value) {
      const filt = await filterByArea(areaSelect.value);
      if (filt) {
        const arr = [];
        for (const m of filt) {
          const full = await getMealById(m.idMeal);
          if (full) arr.push(full);
          if (arr.length >= 30) break;
        }
        meals = arr;
      }
    } else {
      // fallback to popular combined list
      meals = await fetchPopular();
    }
  }

  renderMeals(meals);
});

randomBtn.addEventListener('click', async () => {
  const meals = await getRandomMeal();
  renderMeals(meals);
});

viewFavBtn.addEventListener('click', async () => {
  const ids = Array.from(loadFavorites());
  if (ids.length === 0) return alert('No favorites yet.');
  const arr = [];
  for (const id of ids) {
    const m = await getMealById(id);
    if (m) arr.push(m);
  }
  renderMeals(arr);
});

if (viewAllBtn) {
  viewAllBtn.addEventListener('click', async () => {
    const q = searchInput.value.trim() || 'Chicken';
    const meals = await searchMeals(q);
    // fallback to many if single
    if (!meals || meals.length <= 1) {
      const many = await fetchPopular();
      renderMeals(many);
    } else {
      renderMeals(meals);
    }
  });
}

// populate filters and chips
async function populateFilters() {
  const areas = await listAreas();
  const cats = await listCategories();
  if (areas) areas.forEach(a => {
    const opt = document.createElement('option'); opt.value = a.strArea; opt.textContent = a.strArea; areaSelect.appendChild(opt);
    // chip
    const chip = document.createElement('button'); chip.className = 'badge mr-2 cursor-pointer text-xs'; chip.textContent = a.strArea;
    chip.addEventListener('click', async () => {
      const meals = await filterByArea(a.strArea);
      if (!meals) return renderMeals(null);
      const arr = [];
      for (const m of meals) {
        const full = await getMealById(m.idMeal);
        if (full) arr.push(full);
      }
      renderMeals(arr);
    });
    chipContainer.appendChild(chip);
  });
  if (cats) cats.forEach(c => {
    const opt = document.createElement('option'); opt.value = c.strCategory; opt.textContent = c.strCategory; categorySelect.appendChild(opt);
    const chip = document.createElement('button'); chip.className = 'badge mr-2 cursor-pointer text-xs'; chip.textContent = c.strCategory;
    chip.addEventListener('click', async () => {
      const meals = await filterByCategory(c.strCategory);
      if (!meals) return renderMeals(null);
      const arr = [];
      for (const m of meals) {
        const full = await getMealById(m.idMeal);
        if (full) arr.push(full);
      }
      renderMeals(arr);
    });
    chipContainer.appendChild(chip);
  });
}

// init (shows many items on load)
async function init() {
  await populateFilters();
  const many = await fetchPopular();
  if (many && many.length) {
    renderMeals(many);
  } else {
    const meals = await searchMeals('Arrabiata');
    renderMeals(meals);
  }
}

init();
