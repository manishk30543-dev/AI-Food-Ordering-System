// =========================================================
// CRAVE CLUB - GLASS UI CART & CHECKOUT MANAGER
// Passes User ID for dynamic taste profile updates upon checkout
// =========================================================

const CartManager = {
  items: [], // [{ id, name, price, veg, hotel_name, qty, photo }]

  addItem(dish, hotelName) {
    if (this.items.length > 0 && this.items[0].hotel_name !== hotelName) {
      const confirmReset = confirm(
        `Your cart contains items from "${this.items[0].hotel_name}". Start a fresh cart from "${hotelName}"?`
      );
      if (!confirmReset) return false;
      this.items = [];
    }

    const existing = this.items.find(i => i.id === dish.id);
    if (existing) {
      existing.qty += 1;
    } else {
      this.items.push({
        id: dish.id,
        name: dish.name,
        price: dish.price,
        veg: dish.veg,
        hotel_name: hotelName,
        photo: getDishPhoto(dish.name, dish.cuisine),
        qty: 1
      });
    }

    this.render();
    return true;
  },

  updateQty(id, delta) {
    const item = this.items.find(i => i.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      this.items = this.items.filter(i => i.id !== id);
    }
    this.render();
  },

  clear() {
    this.items = [];
    this.render();
  },

  getTotals() {
    const itemTotal = this.items.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const deliveryFee = itemTotal > 0 ? (itemTotal >= 300 ? 0 : 35) : 0;
    const platformFee = itemTotal > 0 ? 5 : 0;
    const taxes = itemTotal > 0 ? Math.round(itemTotal * 0.05) : 0;
    const grandTotal = itemTotal + deliveryFee + platformFee + taxes;

    return { itemTotal, deliveryFee, platformFee, taxes, grandTotal };
  },

  render() {
    const badge = document.getElementById('cartCountBadge');
    const totalQty = this.items.reduce((sum, item) => sum + item.qty, 0);

    if (badge) {
      badge.textContent = totalQty;
      if (totalQty > 0) {
        badge.classList.remove('hidden');
      } else {
        badge.classList.add('hidden');
      }
    }

    const list = document.getElementById('cartItemsList');
    if (!list) return;

    if (this.items.length === 0) {
      list.innerHTML = `
        <div class="py-20 text-center px-4">
          <div class="w-16 h-16 border border-[var(--glass-border)] flex items-center justify-center mx-auto mb-4 glass-surface">
            <i class="ph-bold ph-bag text-3xl text-[var(--text-muted)]"></i>
          </div>
          <h4 class="text-base font-black tracking-tight text-[var(--text-main)] uppercase">Your Bag is Empty</h4>
          <p class="text-xs text-[var(--text-muted)] mt-1 max-w-xs mx-auto">Explore handpicked restaurants and add your cravings.</p>
        </div>
      `;
    } else {
      list.innerHTML = `
        <div class="mb-4 pb-3 border-b border-[var(--glass-border)] flex items-center justify-between">
          <div>
            <span class="text-[10px] font-black uppercase tracking-widest text-[#F05423]">Ordering From</span>
            <h4 class="text-sm font-black text-[var(--text-main)] uppercase">${this.items[0].hotel_name}</h4>
          </div>
          <button onclick="CartManager.clear()" class="text-[10px] font-bold uppercase tracking-wider text-[var(--text-dim)] hover:text-[#F05423]">
            Clear All
          </button>
        </div>
      `;

      this.items.forEach(item => {
        const itemDiv = document.createElement('div');
        itemDiv.className = "flex items-center gap-3 p-3 glass-surface border border-[var(--glass-border)] mb-3";

        const vegIndicator = item.veg
          ? `<span class="veg-box mr-1"><span class="veg-dot"></span></span>`
          : `<span class="non-veg-box mr-1"><span class="non-veg-triangle"></span></span>`;

        itemDiv.innerHTML = `
          <img src="${item.photo}" alt="${item.name}" class="w-14 h-14 object-cover border border-[var(--glass-border)] flex-shrink-0" />
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-1.5 mb-0.5">
              ${vegIndicator}
              <h5 class="text-xs font-black text-[var(--text-main)] uppercase truncate">${item.name}</h5>
            </div>
            <p class="text-xs font-bold text-[var(--text-muted)]">₹${item.price} each</p>
          </div>
          <div class="flex items-center border border-[var(--glass-border)] bg-[var(--glass-surface)]">
            <button onclick="CartManager.updateQty('${item.id}', -1)" class="w-7 h-7 hover:bg-[#F05423] hover:text-white text-xs font-black flex items-center justify-center transition">-</button>
            <span class="w-7 h-7 flex items-center justify-center text-xs font-black text-[var(--text-main)]">${item.qty}</span>
            <button onclick="CartManager.updateQty('${item.id}', 1)" class="w-7 h-7 hover:bg-[#F05423] hover:text-white text-xs font-black flex items-center justify-center transition">+</button>
          </div>
          <span class="text-xs font-black text-[var(--text-main)] w-12 text-right">₹${item.price * item.qty}</span>
        `;
        list.appendChild(itemDiv);
      });
    }

    const { itemTotal, deliveryFee, platformFee, taxes, grandTotal } = this.getTotals();
    const subtotalEl = document.getElementById('menuCartSubtotal');
    if (subtotalEl) subtotalEl.textContent = `₹${itemTotal}`;

    const billItem = document.getElementById('billItemTotal');
    const billDelivery = document.getElementById('billDeliveryFee');
    const billTaxes = document.getElementById('billTaxes');
    const billGrand = document.getElementById('billGrandTotal');
    const checkoutBtn = document.getElementById('checkoutBtn');

    if (billItem) billItem.textContent = `₹${itemTotal}`;
    if (billDelivery) billDelivery.textContent = itemTotal >= 300 ? 'FREE' : `₹${deliveryFee}`;
    if (billTaxes) billTaxes.textContent = `₹${taxes}`;
    if (billGrand) billGrand.textContent = `₹${grandTotal}`;

    if (checkoutBtn) {
      checkoutBtn.disabled = itemTotal === 0;
      if (itemTotal === 0) {
        checkoutBtn.classList.add('opacity-40', 'cursor-not-allowed');
      } else {
        checkoutBtn.classList.remove('opacity-40', 'cursor-not-allowed');
      }
    }
  }
};
