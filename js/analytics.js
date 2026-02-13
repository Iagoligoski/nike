// ==================== SISTEMA DE ANALYTICS ====================

// ==================== CONSTANTES ====================
const ANALYTICS_EVENTS = {
  'page_view': 'Visualização de página',
  'product_view': 'Visualização de produto',
  'add_to_cart': 'Adicionado ao carrinho',
  'remove_from_cart': 'Removido do carrinho',
  'add_to_wishlist': 'Adicionado aos favoritos',
  'remove_from_wishlist': 'Removido dos favoritos',
  'apply_coupon': 'Cupom aplicado',
  'checkout_start': 'Iniciou checkout',
  'checkout_complete': 'Checkout completo',
  'payment_processed': 'Pagamento processado',
  'error': 'Erro'
};

// ==================== ESTADO ====================
let analyticsEvents = [];
let sessionId = null;
let sessionStartTime = Date.now();

// ==================== INICIALIZAÇÃO ====================
function initAnalytics() {
  generateSessionId();
  loadAnalytics();
  trackPageView();
}

// ==================== GERAR SESSION ID ====================
function generateSessionId() {
  sessionId = `SES-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  sessionStartTime = Date.now();
}

// ==================== CARREGAR ANALYTICS ====================
function loadAnalytics() {
  const stored = localStorage.getItem('nikeAnalytics');
  if (stored) {
    analyticsEvents = JSON.parse(stored);
  } else {
    analyticsEvents = [];
  }
}

// ==================== SALVAR ANALYTICS ====================
function saveAnalytics() {
  // Manter apenas últimos 10000 eventos
  if (analyticsEvents.length > 10000) {
    analyticsEvents = analyticsEvents.slice(-10000);
  }
  localStorage.setItem('nikeAnalytics', JSON.stringify(analyticsEvents));
}

// ==================== RASTREAR EVENTO ====================
function trackEvent(eventName, eventData = {}) {
  const event = {
    id: `EVT-${Date.now()}`,
    sessionId: sessionId,
    eventName: eventName,
    eventLabel: ANALYTICS_EVENTS[eventName] || 'Evento desconhecido',
    data: eventData,
    timestamp: new Date().toISOString(),
    url: window.location.href,
    userAgent: navigator.userAgent,
    language: navigator.language
  };

  analyticsEvents.push(event);
  saveAnalytics();

  console.log(`📊 Analytics: ${event.eventLabel}`, event);

  return event;
}

// ==================== RASTREAR VISUALIZAÇÃO DE PÁGINA ====================
function trackPageView(pageName = null) {
  const page = pageName || window.location.pathname;
  
  trackEvent('page_view', {
    page: page,
    referrer: document.referrer,
    title: document.title
  });
}

// ==================== RASTREAR VISUALIZAÇÃO DE PRODUTO ====================
function trackProductView(productName, productColor, productPrice) {
  trackEvent('product_view', {
    product: productName,
    color: productColor,
    price: productPrice
  });
}

// ==================== RASTREAR ADIÇÃO AO CARRINHO ====================
function trackAddToCart(productName, color, size, quantity, price) {
  trackEvent('add_to_cart', {
    product: productName,
    color: color,
    size: size,
    quantity: quantity,
    price: price
  });
}

// ==================== RASTREAR REMOÇÃO DO CARRINHO ====================
function trackRemoveFromCart(productName, color, size) {
  trackEvent('remove_from_cart', {
    product: productName,
    color: color,
    size: size
  });
}

// ==================== RASTREAR CHECKOUT ====================
function trackCheckoutStart(cartValue, itemCount) {
  trackEvent('checkout_start', {
    cartValue: cartValue,
    itemCount: itemCount
  });
}

function trackCheckoutComplete(orderId, total, coupon = null) {
  trackEvent('checkout_complete', {
    orderId: orderId,
    total: total,
    coupon: coupon
  });
}

// ==================== RASTREAR PAGAMENTO ====================
function trackPaymentProcessed(orderId, paymentMethod, amount) {
  trackEvent('payment_processed', {
    orderId: orderId,
    paymentMethod: paymentMethod,
    amount: amount
  });
}

// ==================== RASTREAR ERRO ====================
function trackError(errorMessage, errorStack = null) {
  trackEvent('error', {
    message: errorMessage,
    stack: errorStack,
    timestamp: new Date().toISOString()
  });
}

// ==================== OBTER ANALYTICS ====================
function getAnalytics() {
  return analyticsEvents;
}

// ==================== GERAR RELATÓRIO ====================
function generateAnalyticsReport() {
  const report = {
    totalEvents: analyticsEvents.length,
    sessionId: sessionId,
    sessionDuration: Math.round((Date.now() - sessionStartTime) / 1000) + 's',
    eventBreakdown: {},
    topProducts: {},
    conversionRate: 0,
    averageCartValue: 0,
    timeRange: {
      start: analyticsEvents[0]?.timestamp || null,
      end: analyticsEvents[analyticsEvents.length - 1]?.timestamp || null
    }
  };

  // Contar eventos por tipo
  analyticsEvents.forEach(event => {
    report.eventBreakdown[event.eventName] = 
      (report.eventBreakdown[event.eventName] || 0) + 1;
  });

  // Top produtos visualizados
  analyticsEvents.filter(e => e.eventName === 'product_view').forEach(event => {
    const product = event.data.product;
    report.topProducts[product] = (report.topProducts[product] || 0) + 1;
  });

  // Taxa de conversão
  const checkoutStarts = report.eventBreakdown['checkout_start'] || 0;
  const checkoutComplete = report.eventBreakdown['checkout_complete'] || 0;
  if (checkoutStarts > 0) {
    report.conversionRate = ((checkoutComplete / checkoutStarts) * 100).toFixed(2) + '%';
  }

  // Valor médio do carrinho
  const cartEvents = analyticsEvents.filter(e => e.eventName === 'checkout_complete');
  if (cartEvents.length > 0) {
    const totalValue = cartEvents.reduce((acc, e) => {
      const value = parseFloat(e.data.total.replace('R$ ', '').replace(',', '.'));
      return acc + value;
    }, 0);
    report.averageCartValue = `R$ ${(totalValue / cartEvents.length).toFixed(2).replace('.', ',')}`;
  }

  return report;
}

// ==================== EXPORTAR ANALYTICS ====================
function exportAnalytics() {
  const data = JSON.stringify(analyticsEvents, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `analytics-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  return { success: true, message: 'Analytics exportados com sucesso' };
}

// ==================== LIMPAR ANALYTICS ====================
function clearAnalytics() {
  analyticsEvents = [];
  localStorage.removeItem('nikeAnalytics');
  return { success: true, message: 'Analytics limpos' };
}

// ==================== INICIAR ====================
document.addEventListener('DOMContentLoaded', initAnalytics);
