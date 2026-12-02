// =========================================================
// CRAVE CLUB - AUTHENTICATION & USER TASTE PROFILE MANAGER
// Manages User Login, Registration, Order History & Taste Archetypes
// =========================================================

const AuthManager = {
  currentUser: null,

  init() {
    const saved = localStorage.getItem('crave_current_user');
    if (saved) {
      try {
        this.currentUser = JSON.parse(saved);
      } catch (e) {
        this.currentUser = null;
      }
    }
    this.updateHeaderUI();
    if (this.currentUser) {
      this.refreshPersonalizedFeed();
    }
  },

  updateHeaderUI() {
    const container = document.getElementById('headerAuthContainer');
    if (!container) return;

    if (this.currentUser) {
      const archetype = this.currentUser.taste_profile?.taste_archetype || "Foodie";
      container.innerHTML = `
        <div class="relative group">
          <button onclick="AuthManager.openProfileModal()" class="flex items-center gap-2 px-3 py-1.5 btn-glass text-xs font-black uppercase tracking-wider">
            <span class="w-2 h-2 bg-green-500 rounded-full inline-block"></span>
            <span class="truncate max-w-[100px]">${this.currentUser.name}</span>
            <i class="ph-bold ph-caret-down text-xs"></i>
          </button>
          
          <!-- Dropdown Menu -->
          <div class="absolute right-0 top-full mt-1 w-64 glass-panel p-3 shadow-xl opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-all duration-200 z-50">
            <div class="border-b border-[var(--glass-border)] pb-2 mb-2">
              <span class="text-[9px] font-black uppercase tracking-widest text-[#F05423]">TASTE ARCHETYPE</span>
              <p class="text-xs font-black uppercase text-[var(--text-main)] truncate">${archetype}</p>
              <p class="text-[10px] text-[var(--text-muted)] truncate">${this.currentUser.email}</p>
            </div>
            <div class="space-y-1">
              <button onclick="AuthManager.openProfileModal()" class="w-full text-left px-2 py-1.5 text-xs font-black uppercase text-[var(--text-main)] hover:bg-[#F05423] hover:text-white transition flex items-center justify-between">
                <span>ORDER HISTORY</span>
                <i class="ph-bold ph-receipt"></i>
              </button>
              <button onclick="AuthManager.refreshPersonalizedFeed()" class="w-full text-left px-2 py-1.5 text-xs font-black uppercase text-[var(--text-main)] hover:bg-[#F05423] hover:text-white transition flex items-center justify-between">
                <span>MY TASTE MATCHES</span>
                <i class="ph-bold ph-sparkle text-[#F05423]"></i>
              </button>
              <button onclick="AuthManager.logout()" class="w-full text-left px-2 py-1.5 text-xs font-black uppercase text-red-400 hover:bg-red-600 hover:text-white transition flex items-center justify-between border-t border-[var(--glass-border)] mt-1 pt-1.5">
                <span>SIGN OUT</span>
                <i class="ph-bold ph-sign-out"></i>
              </button>
            </div>
          </div>
        </div>
      `;
    } else {
      container.innerHTML = `
        <button onclick="AuthManager.openAuthModal('login')" class="btn-glass px-3.5 py-1.5 text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
          <i class="ph-bold ph-user text-sm text-[#F05423]"></i>
          <span>SIGN IN</span>
        </button>
      `;
    }
  },

  openAuthModal(tab = 'login') {
    const modal = document.getElementById('authModal');
    if (!modal) return;
    modal.classList.remove('hidden');
    this.switchTab(tab);
  },

  closeAuthModal() {
    const modal = document.getElementById('authModal');
    if (modal) modal.classList.add('hidden');
  },

  switchTab(tab) {
    const loginTab = document.getElementById('authTabBtn_login');
    const signupTab = document.getElementById('authTabBtn_signup');
    const loginForm = document.getElementById('authForm_login');
    const signupForm = document.getElementById('authForm_signup');
    const errorBox = document.getElementById('authErrorBox');

    if (errorBox) errorBox.classList.add('hidden');

    if (tab === 'login') {
      loginTab.className = "flex-1 py-2 text-xs font-black uppercase tracking-wider bg-[#F05423] text-white transition";
      signupTab.className = "flex-1 py-2 text-xs font-black uppercase tracking-wider btn-glass text-[var(--text-main)] transition";
      loginForm.classList.remove('hidden');
      signupForm.classList.add('hidden');
    } else {
      signupTab.className = "flex-1 py-2 text-xs font-black uppercase tracking-wider bg-[#F05423] text-white transition";
      loginTab.className = "flex-1 py-2 text-xs font-black uppercase tracking-wider btn-glass text-[var(--text-main)] transition";
      signupForm.classList.remove('hidden');
      loginForm.classList.add('hidden');
    }
  },

  async handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value.trim();
    const errorBox = document.getElementById('authErrorBox');

    try {
      const data = await api.login(email, password);
      if (data.success) {
        this.currentUser = data.user;
        localStorage.setItem('crave_current_user', JSON.stringify(data.user));
        this.closeAuthModal();
        this.updateHeaderUI();
        this.refreshPersonalizedFeed();
      } else {
        errorBox.textContent = data.error || "Login failed.";
        errorBox.classList.remove('hidden');
      }
    } catch (err) {
      console.error(err);
      errorBox.textContent = "Server communication error.";
      errorBox.classList.remove('hidden');
    }
  },

  async handleSignup(e) {
    e.preventDefault();
    const name = document.getElementById('signupName').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const password = document.getElementById('signupPassword').value.trim();
    const phone = document.getElementById('signupPhone').value.trim();
    const location = document.getElementById('signupLocation').value.trim() || "Borivali West";
    const dietaryPref = document.getElementById('signupDiet').value || "all";
    const errorBox = document.getElementById('authErrorBox');

    // Get checked favorite cuisines
    const checkedCuisines = Array.from(document.querySelectorAll('.signup-cuisine-checkbox:checked')).map(cb => cb.value);

    try {
      const data = await api.signup({
        name,
        email,
        password,
        phone,
        location,
        favoriteCuisines: checkedCuisines,
        dietaryPref
      });

      if (data.success) {
        this.currentUser = data.user;
        localStorage.setItem('crave_current_user', JSON.stringify(data.user));
        this.closeAuthModal();
        this.updateHeaderUI();
        this.refreshPersonalizedFeed();
      } else {
        errorBox.textContent = data.error || "Registration failed.";
        errorBox.classList.remove('hidden');
      }
    } catch (err) {
      console.error(err);
      errorBox.textContent = "Server communication error.";
      errorBox.classList.remove('hidden');
    }
  },

  logout() {
    this.currentUser = null;
    localStorage.removeItem('crave_current_user');
    this.updateHeaderUI();
    const personalizedSec = document.getElementById('personalizedSection');
    if (personalizedSec) personalizedSec.classList.add('hidden');
    alert("You have been signed out.");
  },

  // ----------------- DYNAMIC TASTE RECOMMENDATIONS FEED -----------------
  async refreshPersonalizedFeed() {
    if (!this.currentUser) return;

    const section = document.getElementById('personalizedSection');
    const container = document.getElementById('personalizedCardsContainer');
    const badgeText = document.getElementById('userTasteBadge');
    const subtitle = document.getElementById('personalizedSubtitle');
    if (!section || !container) return;

    section.classList.remove('hidden');
    container.innerHTML = `<div class="col-span-full py-8 text-center text-xs font-black uppercase text-[var(--text-dim)]">CALCULATING YOUR TASTE VECTORS...</div>`;

    try {
      const data = await api.getPersonalizedRecommendations(this.currentUser.id);
      if (data.success && data.recommendations && data.recommendations.length > 0) {
        if (badgeText) badgeText.textContent = data.taste_archetype;
        if (subtitle) subtitle.textContent = `Custom-curated for ${data.user_name} based on your favorite ${data.top_cuisines.join(', ')} in ${data.favorite_locality}`;

        container.innerHTML = '';
        data.recommendations.forEach(r => {
          const photo = getRestaurantPhoto(r.cuisines, r.hotel_name);
          const card = document.createElement('div');
          card.className = "glass-surface overflow-hidden flex flex-col group border border-[#F05423]/40 shadow-md";

          card.innerHTML = `
            <div class="relative h-40 overflow-hidden bg-black/20">
              <img src="${photo}" alt="${r.hotel_name}" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
              <div class="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
              <div class="absolute top-2.5 left-2.5 bg-[#F05423] text-white px-2.5 py-0.5 font-black text-[10px] uppercase tracking-wider border border-white/20">
                ★ ${r.match_score}% TASTE MATCH
              </div>
              <div class="absolute bottom-2 left-2 bg-black/80 px-2 py-0.5 text-[10px] font-black text-white">
                ${r.location}
              </div>
            </div>

            <div class="p-3.5 flex-1 flex flex-col justify-between">
              <div>
                <div class="flex items-center justify-between mb-1">
                  <h4 class="font-black text-[var(--text-main)] text-sm uppercase truncate" title="${r.hotel_name}">${r.hotel_name}</h4>
                  <span class="text-xs font-black text-[var(--text-main)]">★ ${r.rating}</span>
                </div>
                <p class="text-[11px] font-medium text-[var(--text-muted)] truncate mb-2">${r.cuisines}</p>
                <div class="p-2 bg-[#F05423]/10 border border-[#F05423]/30 text-[10px] font-bold text-[var(--text-main)] leading-snug">
                  ${r.personalized_reason}
                </div>
              </div>

              <div class="mt-3 pt-2 border-t border-[var(--glass-border)]">
                <button onclick="App.openMenu('${r.hotel_name.replace(/'/g, "\\'")}')" class="w-full py-2 btn-orange text-[10px] font-black uppercase tracking-wider">
                  EXPLORE MENU &rarr;
                </button>
              </div>
            </div>
          `;
          container.appendChild(card);
        });
      } else {
        section.classList.add('hidden');
      }
    } catch (err) {
      console.error("Personalized feed error:", err);
      section.classList.add('hidden');
    }
  },

  // ----------------- USER PROFILE & ORDER HISTORY MODAL -----------------
  async openProfileModal() {
    if (!this.currentUser) {
      this.openAuthModal('login');
      return;
    }

    const modal = document.getElementById('profileModal');
    if (!modal) return;
    modal.classList.remove('hidden');

    // Populate user info
    document.getElementById('profileNameDisplay').textContent = this.currentUser.name;
    document.getElementById('profileEmailDisplay').textContent = this.currentUser.email;
    document.getElementById('profileLocDisplay').textContent = this.currentUser.location;
    document.getElementById('profileArchetypeBadge').textContent = this.currentUser.taste_profile?.taste_archetype || "Foodie Explorer";
    document.getElementById('profileOrdersCount').textContent = this.currentUser.taste_profile?.total_orders || 0;
    document.getElementById('profileSpentTotal').textContent = `₹${this.currentUser.taste_profile?.total_spent || 0}`;

    // Load orders
    const ordersList = document.getElementById('profileOrdersList');
    ordersList.innerHTML = `<div class="py-12 text-center text-xs font-black uppercase text-[var(--text-dim)]">RETRIEVING ORDER LOGS...</div>`;

    try {
      const data = await api.getUserOrders(this.currentUser.id);
      if (data.success && data.orders && data.orders.length > 0) {
        ordersList.innerHTML = '';
        data.orders.forEach(o => {
          const orderEl = document.createElement('div');
          orderEl.className = "p-4 glass-surface border border-[var(--glass-border)] space-y-2";

          const itemsText = o.items.map(i => `${i.name} (x${i.qty})`).join(', ');

          orderEl.innerHTML = `
            <div class="flex items-center justify-between border-b border-[var(--glass-border)] pb-2">
              <div>
                <span class="text-[10px] font-black uppercase tracking-wider text-[#F05423]">#${o.order_id}</span>
                <h4 class="text-xs font-black uppercase text-[var(--text-main)]">${o.hotel_name}</h4>
              </div>
              <div class="text-right">
                <span class="text-xs font-black text-[var(--text-main)]">₹${o.total_amount}</span>
                <span class="block text-[9px] font-bold text-green-500 uppercase">${o.status}</span>
              </div>
            </div>

            <p class="text-[11px] font-medium text-[var(--text-muted)] line-clamp-1">${itemsText}</p>

            <div class="flex items-center justify-between pt-1 text-[10px] font-bold uppercase text-[var(--text-dim)]">
              <span>Rider: ${o.delivery_partner} &bull; Delivered in ~${o.estimated_delivery_minutes}m</span>
              <button onclick="App.openMenu('${o.hotel_name.replace(/'/g, "\\'")}')" class="text-[#F05423] hover:underline font-black">
                RE-ORDER &rarr;
              </button>
            </div>
          `;
          ordersList.appendChild(orderEl);
        });
      } else {
        ordersList.innerHTML = `<div class="py-12 text-center text-xs font-black uppercase text-[var(--text-dim)]">No past orders yet. Place your first order to build your taste profile!</div>`;
      }
    } catch (err) {
      console.error(err);
      ordersList.innerHTML = `<div class="py-12 text-center text-xs font-black uppercase text-red-400">Failed to load order history.</div>`;
    }
  },

  closeProfileModal() {
    const modal = document.getElementById('profileModal');
    if (modal) modal.classList.add('hidden');
  }
};

window.addEventListener('DOMContentLoaded', () => AuthManager.init());
