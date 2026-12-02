// =========================================================
// CRAVE CLUB - MODULAR REST API CLIENT WITH USER AUTH & TASTE ML
// =========================================================

const api = {
  // ----------------- AUTH & USER PROFILE -----------------
  async login(email, password) {
    const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return await res.json();
  },

  async signup({ name, email, password, phone = '', location = 'Borivali West', favoriteCuisines = [], dietaryPref = 'all' }) {
    const res = await fetch(`${API_BASE_URL}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        email,
        password,
        phone,
        location,
        favorite_cuisines: favoriteCuisines,
        dietary_pref: dietaryPref
      })
    });
    return await res.json();
  },

  async getUserProfile(userId) {
    const res = await fetch(`${API_BASE_URL}/api/user/${userId}/profile`);
    return await res.json();
  },

  async getUserOrders(userId) {
    const res = await fetch(`${API_BASE_URL}/api/user/${userId}/orders`);
    return await res.json();
  },

  async getPersonalizedRecommendations(userId) {
    const res = await fetch(`${API_BASE_URL}/api/user/${userId}/personalized-recommendations`);
    return await res.json();
  },

  // ----------------- CATALOG & SEARCH -----------------
  async getHealth() {
    const res = await fetch(`${API_BASE_URL}/api/health`);
    return await res.json();
  },

  async getLocations() {
    const res = await fetch(`${API_BASE_URL}/api/locations`);
    const data = await res.json();
    return data.locations || [];
  },

  async getCuisines() {
    const res = await fetch(`${API_BASE_URL}/api/cuisines`);
    const data = await res.json();
    return data.cuisines || [];
  },

  async getRestaurants({ page = 1, perPage = 12, sortBy = 'rating', location = '', cuisine = '', query = '' }) {
    const params = new URLSearchParams({
      page: page,
      per_page: perPage,
      sort_by: sortBy
    });

    if (location && location !== 'All') params.append('location', location);
    if (cuisine && cuisine !== 'all') params.append('cuisine', cuisine);
    if (query) params.append('query', query);

    const res = await fetch(`${API_BASE_URL}/api/restaurants?${params.toString()}`);
    return await res.json();
  },

  async getRestaurantMenu(hotelName) {
    const res = await fetch(`${API_BASE_URL}/api/restaurants/${encodeURIComponent(hotelName)}/menu`);
    return await res.json();
  },

  // ----------------- GENERAL RECOMMENDATION -----------------
  async getRecommendations({ cuisines = [], location = '', minRating = 0, maxDeliveryTime = 90, hasOffers = false, topK = 8 }) {
    const res = await fetch(`${API_BASE_URL}/api/recommend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cuisines: cuisines,
        location: location,
        min_rating: minRating,
        max_delivery_time: maxDeliveryTime,
        has_offers: hasOffers,
        top_k: topK
      })
    });
    return await res.json();
  },

  // ----------------- VOICE NLP ASSISTANT -----------------
  async sendVoiceQuery(queryText) {
    const res = await fetch(`${API_BASE_URL}/api/voice-assistant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: queryText })
    });
    return await res.json();
  },

  // ----------------- ORDER CHECKOUT WITH USER ID -----------------
  async placeOrder({ items, hotelName, totalAmount, userId = null }) {
    const res = await fetch(`${API_BASE_URL}/api/order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: items,
        hotel_name: hotelName,
        total_amount: totalAmount,
        user_id: userId
      })
    });
    return await res.json();
  }
};
