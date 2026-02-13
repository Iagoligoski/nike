// ==================== CORE UTILITIES ====================
// Centraliza operações de carrinho, favoritos, usuário e formatação
(function(){
  const STORAGE_KEYS = {
    cart: 'nikeCart',
    wishlist: 'nikeWishlist',
    users: 'nikeUsers',
    currentUser: 'nikeCurrentUser'
  };

  const currencyFormatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

  function formatCurrency(value){
    const num = typeof value === 'string' ? parseFloat(value.replace('R$','').replace('.','').replace(',','.')) : value;
    if (isNaN(num)) return 'R$ 0,00';
    return currencyFormatter.format(num);
  }

  function loadCart(){
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.cart);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(normalizeItem) : [];
    } catch { return []; }
  }

  function normalizeItem(item){
    return {
      id: item.id || `ITEM-${Date.now()}`,
      name: item.name || 'Produto',
      color: item.color || 'Único',
      size: item.size || 'U',
      price: typeof item.price === 'number' ? item.price : parseFloat((item.price||'0').toString().replace('R$','').replace('.','').replace(',','.')) || 0,
      image: item.image || '',
      quantity: item.quantity || 1
    };
  }

  function saveCart(cart){
    localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart.map(normalizeItem)));
  }

  function addToCart(item){
    const cart = loadCart();
    const normalized = normalizeItem(item);
    const key = `${normalized.id}-${normalized.size}`;
    const existing = cart.find(i => `${i.id}-${i.size}` === key);
    if (existing) {
      existing.quantity += normalized.quantity || 1;
    } else {
      cart.push(normalized);
    }
    saveCart(cart);
    updateCounters(cart);
    return cart;
  }

  function removeFromCart(key){
    const cart = loadCart().filter(i => `${i.id}-${i.size}` !== key);
    saveCart(cart);
    updateCounters(cart);
    return cart;
  }

  function clearCart(){
    localStorage.removeItem(STORAGE_KEYS.cart);
    updateCounters([]);
  }

  function getCartTotals(cart = loadCart()){
    const subtotal = cart.reduce((acc,i)=>acc + i.price * i.quantity, 0);
    const weight = cart.reduce((acc,i)=>acc + 1 * i.quantity, 0); // 1kg padrão por item
    const totalItems = cart.reduce((acc,i)=>acc + i.quantity, 0);
    return { subtotal, weight, totalItems };
  }

  function loadWishlist(){
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.wishlist);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  }

  function toggleWishlist(item){
    const list = loadWishlist();
    const normalized = normalizeItem(item);
    const exists = list.find(i => i.id === normalized.id);
    let added = false;
    if (exists) {
      const updated = list.filter(i => i.id !== normalized.id);
      localStorage.setItem(STORAGE_KEYS.wishlist, JSON.stringify(updated));
      updateCounters(undefined, updated);
      return { added: false, list: updated };
    }
    normalized.addedAt = new Date().toISOString();
    list.push(normalized);
    localStorage.setItem(STORAGE_KEYS.wishlist, JSON.stringify(list));
    updateCounters(undefined, list);
    added = true;
    return { added, list };
  }

  function clearWishlist(){
    localStorage.removeItem(STORAGE_KEYS.wishlist);
    updateCounters();
  }

  function loadUsers(){
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.users);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  }

  function saveUsers(users){
    localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
  }

  function getCurrentUser(){
    try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.currentUser) || 'null'); } catch { return null; }
  }

  function setCurrentUser(user){
    localStorage.setItem(STORAGE_KEYS.currentUser, JSON.stringify(user));
    updateCounters();
  }

  function ensureUser(email, name){
    const users = loadUsers();
    let user = users.find(u => u.email === email);
    if (!user) {
      user = { id: `U${Date.now()}`, email, name: name || email.split('@')[0], createdAt: new Date().toISOString() };
      users.push(user);
      saveUsers(users);
    }
    setCurrentUser(user);
    return user;
  }

  function updateCounters(cartOpt, wishlistOpt){
    const cart = cartOpt || loadCart();
    const wishlist = wishlistOpt || loadWishlist();
    const cartCount = cart.reduce((n,i)=>n + (i.quantity||1),0);
    const wishCount = wishlist.length;

    const cartEls = document.querySelectorAll('#cart-counter, .cart-counter');
    cartEls.forEach(el => {
      el.textContent = cartCount;
      el.style.display = cartCount > 0 ? 'flex' : 'none';
    });

    const wishEls = document.querySelectorAll('#wishlist-counter');
    wishEls.forEach(el => { el.textContent = `Favoritos: ${wishCount}`; });
  }

  window.AppCore = {
    formatCurrency,
    loadCart,
    saveCart,
    addToCart,
    removeFromCart,
    clearCart,
    getCartTotals,
    loadWishlist,
    toggleWishlist,
    clearWishlist,
    loadUsers,
    saveUsers,
    getCurrentUser,
    setCurrentUser,
    ensureUser,
    updateCounters,
    STORAGE_KEYS
  };
})();
