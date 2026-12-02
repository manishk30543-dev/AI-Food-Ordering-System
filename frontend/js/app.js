// =========================================================
// CRAVE CLUB - GLASS UI APPLICATION CONTROLLER
// Supports: Dark/Light Glass Themes, Veg/Non-Veg Filters, Smart Photos, Auth & Taste Feed
// =========================================================

const App = {
  state: {
    restaurants: [],
    cuisines: [],
    locations: [],
    selectedCuisines: new Set(),
    selectedLocation: 'All',
    selectedCuisineChip: 'all',
    dietaryFilter: 'all', // 'all' | 'veg' | 'non-veg'
    sortBy: 'rating',
    currentPage: 1,
    totalPages: 1,
    isRecommendedView: false,
    activeHotel: null,
    activeMenuData: null,
    theme: 'dark'
  },

  async init() {
    this.initTheme();
    await this.loadMetadata();
    await this.loadRestaurants();
    VoiceAgent.init();
    CartManager.render();
  },

  // ----------------- THEME CONTROLLER -----------------
  initTheme() {
    const saved = localStorage.getItem('crave_theme') || 'dark';
    this.setTheme(saved);
  },

  toggleTheme() {
    const newTheme = this.state.theme === 'dark' ? 'light' : 'dark';
    this.setTheme(newTheme);
  },

  setTheme(theme) {
    this.state.theme = theme;
    localStorage.setItem('crave_theme', theme);
    const html = document.documentElement;
    const themeIcon = document.getElementById('themeToggleIcon');
    const themeText = document.getElementById('themeToggleText');

    if (theme === 'dark') {
      html.classList.add('dark');
      if (themeIcon) themeIcon.className = 'ph-bold ph-sun text-amber-400';
      if (themeText) themeText.textContent = 'LIGHT';
    } else {
      html.classList.remove('dark');
      if (themeIcon) themeIcon.className = 'ph-bold ph-moon text-slate-700';
      if (themeText) themeText.textContent = 'DARK';
    }
  },

  // ----------------- DIETARY CONTROLLER -----------------
  setDietFilter(type) {
    this.state.dietaryFilter = type;
    
    ['all', 'veg', 'non-veg'].forEach(t => {
      const btn = document.getElementById(`dietBtn_${t}`);
      if (btn) {
        if (t === type) {
          btn.classList.add('bg-[#F05423]', 'text-white', 'border-[#F05423]');
          btn.classList.remove('bg-transparent', 'text-gray-400');
        } else {
          btn.classList.remove('bg-[#F05423]', 'text-white', 'border-[#F05423]');
          btn.classList.add('bg-transparent', 'text-gray-400');
        }
      }
    });

    this.loadRestaurants(1);
  },

  async loadMetadata() {
    try {
      const [locations, cuisines] = await Promise.all([
        api.getLocations(),
        api.getCuisines()
      ]);
      this.state.locations = locations;
      this.state.cuisines = cuisines;

      this.populateLocationSelectors();
      this.populateCuisines();
      this.populateSidebarCuisines();
    } catch (err) {
      console.error("Failed to load metadata:", err);
    }
  },

  populateLocationSelectors() {
    const headerSel = document.getElementById('headerLocationSelect');
    const recSel = document.getElementById('recLocationSelect');

    this.state.locations.forEach(loc => {
      const opt1 = new Option(loc, loc);
      const opt2 = new Option(loc, loc);
      if (headerSel) headerSel.appendChild(opt1);
      if (recSel) recSel.appendChild(opt2);
    });
  },

  populateCuisines() {
    const container = document.getElementById('cuisineChipsContainer');
    const recList = document.getElementById('recommendCuisinesList');
    if (!container) return;

    const primaryCuisines = [
      { name: "ALL FOOD", key: "all" },
      { name: "ITALIAN & PIZZA", key: "italian" },
      { name: "BIRYANI", key: "biryani" },
      { name: "CHINESE & ASIAN", key: "chinese" },
      { name: "NORTH INDIAN", key: "north indian" },
      { name: "BURGERS & FAST FOOD", key: "burger" },
      { name: "SOUTH INDIAN", key: "south indian" },
      { name: "DESSERTS & BAKERY", key: "desserts" },
      { name: "BEVERAGES", key: "beverages" }
    ];

    container.innerHTML = '';
    primaryCuisines.forEach(c => {
      const btn = document.createElement('button');
      btn.onclick = () => App.filterByCuisine(c.key, btn);
      const isActive = this.state.selectedCuisineChip === c.key;
      btn.className = `cuisine-chip px-4 py-2 text-xs font-black uppercase tracking-wider transition whitespace-nowrap border ${
        isActive 
          ? 'bg-[#F05423] text-white border-[#F05423] shadow-md' 
          : 'btn-glass text-[var(--text-main)] hover:border-[#F05423]'
      }`;
      btn.textContent = c.name;
      container.appendChild(btn);
    });

    if (recList) {
      recList.innerHTML = '';
      this.state.cuisines.slice(0, 16).forEach(c => {
        const recBtn = document.createElement('button');
        recBtn.type = 'button';
        recBtn.onclick = () => App.toggleRecommendCuisine(c.name, recBtn);
        recBtn.className = 'px-3 py-1.5 text-xs font-bold uppercase tracking-wider border border-[var(--glass-border)] text-[var(--text-main)] hover:border-[#F05423] transition';
        recBtn.textContent = c.name;
        recList.appendChild(recBtn);
      });
    }
  },

  populateSidebarCuisines() {
    const list = document.getElementById('sidebarCuisinesList');
    if (!list) return;

    const featuredCuisines = [
      { name: "Italian & Woodfired Pizza", key: "italian", desc: "Authentic Neapolitan woodfired crusts, creamy pastas & garlic bread." },
      { name: "Hyderabadi Dum Biryani", key: "biryani", desc: "Slow-cooked saffron basmati rice layered with royal aromatic spices." },
      { name: "Chinese & Pan-Asian", key: "chinese", desc: "Wok-tossed noodles, steamed dim sums & spicy chili Manchurian." },
      { name: "Craft Burgers & Fries", key: "burger", desc: "Juicy double smash patties, peri peri fries & creamy thickshakes." },
      { name: "North Indian & Mughlai", key: "north indian", desc: "Velvety butter chicken, overnight dal makhani & hot garlic naans." },
      { name: "South Indian Delights", key: "south indian", desc: "Crispy golden ghee roast dosas, fluffy idlis & filter coffee." },
      { name: "Desserts & Bakery Treats", key: "desserts", desc: "Warm chocolate lava cakes, New York cheesecakes & sweet indulgence." },
      { name: "Chilled Beverages & Shakes", key: "beverages", desc: "Cold brews, artisanal mojitos, thick chocolate shakes & coolers." }
    ];

    list.innerHTML = '';
    featuredCuisines.forEach(item => {
      const photo = SMART_FOOD_POOLS[item.key] ? SMART_FOOD_POOLS[item.key][0] : SMART_FOOD_POOLS.ambient[0];
      const el = document.createElement('div');
      el.className = "sidebar-item relative group";
      el.innerHTML = `
        <button onclick="App.filterByCuisine('${item.key}')" class="w-full text-left px-4 py-3 flex items-center justify-between text-xs font-black uppercase tracking-wider text-[var(--text-main)] hover:bg-[#F05423] hover:text-white border-b border-[var(--glass-border)] transition">
          <span>${item.name}</span>
          <i class="ph-bold ph-arrow-right text-sm"></i>
        </button>
        <div class="sidebar-preview absolute left-full top-0 ml-3 w-72 p-3 z-50">
          <img src="${photo}" alt="${item.name}" class="w-full h-36 object-cover border border-[var(--glass-border)] mb-2.5 shadow-sm" />
          <h4 class="text-xs font-black uppercase tracking-wider text-[var(--text-main)]">${item.name}</h4>
          <p class="text-[11px] font-medium text-[var(--text-muted)] mt-1 leading-snug">${item.desc}</p>
          <span class="inline-block mt-2.5 text-[10px] font-black uppercase tracking-widest text-[#F05423]">EXPLORE CUISINE &rarr;</span>
        </div>
      `;
      list.appendChild(el);
    });
  },

  async loadRestaurants(page = 1) {
    this.state.isRecommendedView = false;
    this.state.currentPage = page;
    const query = (document.getElementById('searchInput')?.value || '').trim();

    try {
      const data = await api.getRestaurants({
        page: page,
        perPage: 12,
        sortBy: this.state.sortBy,
        location: this.state.selectedLocation,
        cuisine: this.state.selectedCuisineChip,
        query: query
      });

      let results = data.restaurants || [];

      if (this.state.dietaryFilter === 'veg') {
        results = results.filter(r => {
          const c = (r.cuisines || '').toLowerCase();
          const name = r.hotel_name.toLowerCase();
          return c.includes('veg') || c.includes('jain') || c.includes('gujarati') || c.includes('south indian') || name.includes('veg');
        });
      } else if (this.state.dietaryFilter === 'non-veg') {
        results = results.filter(r => {
          const c = (r.cuisines || '').toLowerCase();
          const name = r.hotel_name.toLowerCase();
          return c.includes('biryani') || c.includes('chicken') || c.includes('mughlai') || c.includes('kebab') || c.includes('meat') || !c.includes('pure veg');
        });
      }

      this.state.restaurants = results;
      this.state.totalPages = data.total_pages || 1;

      document.getElementById('sectionTitle').textContent = `ALL RESTAURANTS (${results.length})`;
      document.getElementById('sectionSubtitle').textContent = `MUMBAI'S VERIFIED RESTAURANTS &bull; ${this.state.dietaryFilter.toUpperCase()} SELECTION`;

      this.renderRestaurantGrid(this.state.restaurants, false);
      this.renderPagination();
    } catch (err) {
      console.error("Failed to load restaurants:", err);
    }
  },

  renderRestaurantGrid(restaurants, isRecommended = false) {
    const grid = document.getElementById('restaurantGrid');
    if (!grid) return;
    grid.innerHTML = '';

    if (!restaurants || restaurants.length === 0) {
      grid.innerHTML = `
        <div class="col-span-full py-20 text-center glass-panel p-8">
          <i class="ph-bold ph-magnifying-glass text-5xl text-[var(--text-dim)] mb-3 block"></i>
          <h3 class="text-lg font-black uppercase tracking-tight text-[var(--text-main)]">No restaurants found</h3>
          <p class="text-xs text-[var(--text-muted)] mt-1">Try relaxing your dietary preference or search keywords.</p>
          <button onclick="App.resetToHome()" class="mt-4 px-6 py-2.5 btn-orange text-xs font-black uppercase tracking-wider">
            Reset All Filters
          </button>
        </div>
      `;
      return;
    }

    restaurants.forEach(r => {
      const photo = getRestaurantPhoto(r.cuisines, r.hotel_name);
      const card = document.createElement('div');
      card.className = "glass-surface overflow-hidden flex flex-col group transition-all duration-300";

      let matchBadge = '';
      if (isRecommended && r.match_score) {
        matchBadge = `
          <div class="absolute top-3 left-3 bg-[#F05423] text-white px-3 py-1 font-black text-xs uppercase tracking-wider border border-white/20 shadow-md">
            ★ ${r.match_score}% MATCH
          </div>
        `;
      }

      let offerBadge = '';
      if (r.offer_percentage && r.offer_percentage > 0) {
        offerBadge = `
          <div class="absolute top-3 right-3 bg-[#00263E] text-white px-2.5 py-1 font-black text-[11px] uppercase tracking-wider border border-white/20">
            ${r.offer_percentage}% OFF
          </div>
        `;
      }

      const isPureVeg = (r.cuisines || '').toLowerCase().includes('pure veg') || (r.cuisines || '').toLowerCase().includes('jain');
      const dietTag = isPureVeg
        ? `<span class="veg-box mr-1.5"><span class="veg-dot"></span></span><span class="text-[10px] font-bold text-green-500 uppercase">PURE VEG</span>`
        : `<span class="non-veg-box mr-1.5"><span class="non-veg-triangle"></span></span><span class="text-[10px] font-bold text-red-400 uppercase">VEG & NON-VEG</span>`;

      let explanationHtml = '';
      if (isRecommended && r.explanation) {
        explanationHtml = `
          <div class="mt-3 p-2.5 bg-[#F05423]/10 border border-[#F05423]/40 text-[11px] font-bold text-[var(--text-main)] flex items-start gap-1.5 leading-snug">
            <i class="ph-bold ph-sparkle text-[#F05423] text-sm flex-shrink-0 mt-0.5"></i>
            <span>${r.explanation}</span>
          </div>
        `;
      }

      card.innerHTML = `
        <div class="relative h-48 overflow-hidden bg-black/20">
          <img src="${photo}" alt="${r.hotel_name}" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
          <div class="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
          ${matchBadge}
          ${offerBadge}
          <div class="absolute bottom-2 left-2 bg-[#00263E]/80 backdrop-blur-md border border-white/20 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
            ${r.location}
          </div>
        </div>

        <div class="p-4 flex-1 flex flex-col justify-between">
          <div>
            <div class="flex items-center gap-1 mb-1">
              ${dietTag}
            </div>

            <div class="flex items-start justify-between gap-2 mb-1.5">
              <h3 class="font-black text-[var(--text-main)] text-base uppercase tracking-tight line-clamp-1 group-hover:text-[#F05423] transition" title="${r.hotel_name}">
                ${r.hotel_name}
              </h3>
              <span class="bg-[#00263E] text-white px-2 py-0.5 text-xs font-black flex items-center gap-1 flex-shrink-0 border border-white/10">
                ★ ${r.rating}
              </span>
            </div>
            
            <p class="text-xs font-medium text-[var(--text-muted)] line-clamp-1 mb-2" title="${r.cuisines || 'Multi-Cuisine'}">
              ${r.cuisines || 'Multi-Cuisine'}
            </p>

            <div class="flex items-center gap-3 text-[11px] font-bold text-[var(--text-dim)] uppercase">
              <span class="flex items-center gap-1 text-[#F05423]">
                <i class="ph-bold ph-timer"></i> ${r.time_minutes} MINS
              </span>
              <span>&bull;</span>
              <span>₹250 FOR TWO</span>
            </div>

            ${explanationHtml}
          </div>

          <div class="mt-4 pt-3 border-t border-[var(--glass-border)]">
            <button onclick="App.openMenu('${r.hotel_name.replace(/'/g, "\\'")}')" class="w-full py-2.5 btn-orange font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5">
              <span>EXPLORE MENU & ORDER</span>
              <i class="ph-bold ph-arrow-right"></i>
            </button>
          </div>
        </div>
      `;

      grid.appendChild(card);
    });
  },

  renderPagination() {
    const container = document.getElementById('paginationContainer');
    if (!container || this.state.isRecommendedView || this.state.totalPages <= 1) {
      if (container) container.innerHTML = '';
      return;
    }

    let html = '';
    if (this.state.currentPage > 1) {
      html += `
        <button onclick="App.loadRestaurants(${this.state.currentPage - 1})" class="px-4 py-2 btn-glass text-xs font-black uppercase tracking-wider">
          &larr; PREVIOUS
        </button>
      `;
    }

    html += `<span class="text-xs font-black uppercase tracking-wider text-[var(--text-main)] px-4">PAGE ${this.state.currentPage} OF ${this.state.totalPages}</span>`;

    if (this.state.currentPage < this.state.totalPages) {
      html += `
        <button onclick="App.loadRestaurants(${this.state.currentPage + 1})" class="px-4 py-2 btn-glass text-xs font-black uppercase tracking-wider">
          NEXT &rarr;
        </button>
      `;
    }

    container.innerHTML = html;
  },

  filterByLocation(loc) {
    this.state.selectedLocation = loc;
    this.loadRestaurants(1);
  },

  filterByCuisine(cuisine, el) {
    this.state.selectedCuisineChip = cuisine;
    document.querySelectorAll('.cuisine-chip').forEach(btn => {
      btn.className = 'cuisine-chip px-4 py-2 text-xs font-black uppercase tracking-wider transition whitespace-nowrap btn-glass text-[var(--text-main)] hover:border-[#F05423]';
    });
    if (el) {
      el.className = 'cuisine-chip px-4 py-2 text-xs font-black uppercase tracking-wider transition whitespace-nowrap bg-[#F05423] text-white border-[#F05423] shadow-md';
    }
    this.loadRestaurants(1);
  },

  changeSort(sortVal) {
    this.state.sortBy = sortVal;
    this.loadRestaurants(1);
  },

  resetToHome() {
    this.state.selectedLocation = 'All';
    this.state.selectedCuisineChip = 'all';
    this.state.dietaryFilter = 'all';
    this.state.sortBy = 'rating';
    const sInput = document.getElementById('searchInput');
    const locSel = document.getElementById('headerLocationSelect');
    if (sInput) sInput.value = '';
    if (locSel) locSel.value = 'All';
    this.populateCuisines();
    this.setDietFilter('all');
    this.loadRestaurants(1);
  },

  // ----------------- RECOMMENDATION MODAL -----------------
  openRecommendModal() {
    document.getElementById('recommendModal')?.classList.remove('hidden');
  },

  closeRecommendModal() {
    document.getElementById('recommendModal')?.classList.add('hidden');
  },

  toggleRecommendCuisine(cName, el) {
    if (this.state.selectedCuisines.has(cName)) {
      this.state.selectedCuisines.delete(cName);
      el.classList.remove('bg-[#F05423]', 'text-white', 'border-[#F05423]');
      el.classList.add('border-[var(--glass-border)]', 'text-[var(--text-main)]');
    } else {
      this.state.selectedCuisines.add(cName);
      el.classList.add('bg-[#F05423]', 'text-white', 'border-[#F05423]');
      el.classList.remove('border-[var(--glass-border)]', 'text-[var(--text-main)]');
    }
  },

  async executeRecommendation() {
    const loc = document.getElementById('recLocationSelect')?.value || '';
    const minRating = parseFloat(document.getElementById('minRatingSlider')?.value || 0);
    const maxTime = parseInt(document.getElementById('maxTimeSlider')?.value || 90);
    const hasOffers = document.getElementById('recOffersToggle')?.checked || false;
    const cuisines = Array.from(this.state.selectedCuisines);

    this.closeRecommendModal();

    try {
      const data = await api.getRecommendations({
        cuisines: cuisines,
        location: loc,
        minRating: minRating,
        maxDeliveryTime: maxTime,
        hasOffers: hasOffers,
        topK: 8
      });

      this.showRecommendedRestaurants(
        data.recommendations || [],
        `AI TASTE MATCHES: ${cuisines.join(', ').toUpperCase() || 'TOP PICKS'}`,
        'Ranked with K-Nearest Neighbors & Cosine Distance against your exact taste criteria'
      );
    } catch (err) {
      console.error("Recommendation error:", err);
    }
  },

  showRecommendedRestaurants(restaurants, title, subtitle) {
    this.state.isRecommendedView = true;
    document.getElementById('sectionTitle').textContent = title;
    document.getElementById('sectionSubtitle').textContent = subtitle;
    this.renderRestaurantGrid(restaurants, true);

    const pag = document.getElementById('paginationContainer');
    if (pag) {
      pag.innerHTML = `
        <button onclick="App.loadRestaurants(1)" class="px-6 py-3 btn-orange text-xs font-black uppercase tracking-wider">
          CLEAR MATCHES & VIEW ALL RESTAURANTS &rarr;
        </button>
      `;
    }
    window.scrollTo({ top: 380, behavior: 'smooth' });
  },

  // ----------------- VOICE MODAL -----------------
  openVoiceModal() {
    document.getElementById('voiceModal')?.classList.remove('hidden');
  },

  closeVoiceModal() {
    VoiceAgent.stop();
    document.getElementById('voiceModal')?.classList.add('hidden');
  },

  // ----------------- MENU MODAL -----------------
  async openMenu(hotelName) {
    this.state.activeHotel = hotelName;
    const modal = document.getElementById('menuModal');
    const header = document.getElementById('menuHeader');
    const list = document.getElementById('menuList');
    if (!modal || !header || !list) return;

    modal.classList.remove('hidden');
    header.innerHTML = `<h3 class="text-2xl font-black text-[var(--text-main)] uppercase">${hotelName}</h3><p class="text-xs text-[var(--text-muted)] uppercase tracking-wider">LOADING HANDCRAFTED MENU...</p>`;
    list.innerHTML = `<div class="py-16 text-center text-xs font-black uppercase tracking-wider text-[var(--text-dim)]">Loading authentic dishes...</div>`;

    try {
      const data = await api.getRestaurantMenu(hotelName);
      const r = data.restaurant;
      const menu = data.menu;
      this.state.activeMenuData = { restaurant: r, menu: menu };
      const photo = getRestaurantPhoto(r.cuisines, r.hotel_name);

      header.innerHTML = `
        <div class="flex items-center gap-4">
          <img src="${photo}" alt="${r.hotel_name}" class="w-20 h-20 object-cover border border-[var(--glass-border)] flex-shrink-0" />
          <div class="flex-1 min-w-0">
            <h3 class="text-xl font-black text-[var(--text-main)] uppercase tracking-tight truncate">${r.hotel_name}</h3>
            <p class="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">${r.cuisines} &bull; ${r.location}</p>
            <div class="flex items-center gap-3 mt-1.5 text-xs font-black uppercase">
              <span class="bg-[#00263E] text-white px-2 py-0.5 border border-white/20">★ ${r.rating} RATING</span>
              <span class="text-[#F05423]"><i class="ph-bold ph-timer"></i> ${r.time_minutes} MINS DELIVERY</span>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-2 mt-4 pt-3 border-t border-[var(--glass-border)]">
          <span class="text-[10px] font-black uppercase tracking-wider text-[var(--text-muted)]">FILTER MENU:</span>
          <button onclick="App.filterActiveMenu('all')" id="menuFilter_all" class="px-2.5 py-1 text-[10px] font-black uppercase bg-[#F05423] text-white border border-[#F05423]">ALL DISHES</button>
          <button onclick="App.filterActiveMenu('veg')" id="menuFilter_veg" class="px-2.5 py-1 text-[10px] font-black uppercase btn-glass text-[var(--text-main)]">🟢 VEG ONLY</button>
          <button onclick="App.filterActiveMenu('non-veg')" id="menuFilter_non-veg" class="px-2.5 py-1 text-[10px] font-black uppercase btn-glass text-[var(--text-main)]">🔴 NON-VEG ONLY</button>
        </div>
      `;

      this.renderMenuItems(menu, r.hotel_name);
    } catch (err) {
      console.error("Menu fetch error:", err);
    }
  },

  filterActiveMenu(dietType) {
    if (!this.state.activeMenuData) return;
    const { restaurant, menu } = this.state.activeMenuData;

    ['all', 'veg', 'non-veg'].forEach(t => {
      const btn = document.getElementById(`menuFilter_${t}`);
      if (btn) {
        if (t === dietType) {
          btn.className = 'px-2.5 py-1 text-[10px] font-black uppercase bg-[#F05423] text-white border border-[#F05423]';
        } else {
          btn.className = 'px-2.5 py-1 text-[10px] font-black uppercase btn-glass text-[var(--text-main)]';
        }
      }
    });

    let filtered = menu;
    if (dietType === 'veg') filtered = menu.filter(d => d.veg);
    if (dietType === 'non-veg') filtered = menu.filter(d => !d.veg);

    this.renderMenuItems(filtered, restaurant.hotel_name);
  },

  renderMenuItems(menu, hotelName) {
    const list = document.getElementById('menuList');
    if (!list) return;
    list.innerHTML = '';

    if (menu.length === 0) {
      list.innerHTML = `<div class="py-12 text-center text-xs font-black uppercase tracking-wider text-[var(--text-dim)]">No dishes found matching filter.</div>`;
      return;
    }

    menu.forEach(dish => {
      const dishPhoto = getDishPhoto(dish.name, dish.cuisine);
      const dishEl = document.createElement('div');
      dishEl.className = "flex items-center gap-4 p-3.5 glass-surface border border-[var(--glass-border)]";

      const vegBadge = dish.veg
        ? `<span class="veg-box mr-1"><span class="veg-dot"></span></span>`
        : `<span class="non-veg-box mr-1"><span class="non-veg-triangle"></span></span>`;

      dishEl.innerHTML = `
        <img src="${dishPhoto}" alt="${dish.name}" class="w-16 h-16 object-cover border border-[var(--glass-border)] flex-shrink-0" />
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-1.5 mb-1">
            ${vegBadge}
            <h4 class="font-black text-[var(--text-main)] text-sm uppercase tracking-tight truncate">${dish.name}</h4>
          </div>
          <p class="text-xs font-black text-[var(--text-main)] mb-1">₹${dish.price}</p>
          <p class="text-[11px] font-medium text-[var(--text-muted)] line-clamp-1">${dish.desc}</p>
        </div>
        <div>
          <button onclick="CartManager.addItem(${JSON.stringify(dish).replace(/"/g, '&quot;')}, '${hotelName.replace(/'/g, "\\'")}')" class="px-5 py-2 btn-orange font-black text-xs uppercase tracking-wider">
            ADD +
          </button>
        </div>
      `;
      list.appendChild(dishEl);
    });
  },

  closeMenuModal() {
    document.getElementById('menuModal')?.classList.add('hidden');
  },

  // ----------------- CART & CHECKOUT WITH TASTE TRACKING -----------------
  toggleCartDrawer() {
    const drawer = document.getElementById('cartDrawer');
    if (!drawer) return;
    drawer.classList.toggle('translate-x-full');
  },

  async checkoutOrder() {
    if (CartManager.items.length === 0) return;
    const totals = CartManager.getTotals();
    const userId = AuthManager.currentUser ? AuthManager.currentUser.id : null;

    try {
      const data = await api.placeOrder({
        items: CartManager.items,
        hotelName: CartManager.items[0].hotel_name,
        totalAmount: totals.grandTotal,
        userId: userId
      });

      if (data.success) {
        document.getElementById('confirmedOrderId').textContent = `#${data.order_id}`;
        document.getElementById('confirmedPartner').textContent = data.delivery_partner;
        document.getElementById('confirmedEta').textContent = `~${data.estimated_delivery_minutes} MINS`;
        document.getElementById('orderSuccessModal')?.classList.remove('hidden');

        CartManager.clear();
        this.toggleCartDrawer();

        // If user is logged in, immediately refresh their personalized feed with their new taste update!
        if (AuthManager.currentUser) {
          AuthManager.refreshPersonalizedFeed();
        }
      }
    } catch (err) {
      console.error("Order failed:", err);
    }
  },

  closeOrderSuccessModal() {
    document.getElementById('orderSuccessModal')?.classList.add('hidden');
  }
};

window.addEventListener('DOMContentLoaded', () => App.init());
