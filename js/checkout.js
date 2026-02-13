// ==================== SISTEMA DE CHECKOUT MULTI-ETAPAS ====================

// ==================== ETAPAS ====================
const CHECKOUT_STEPS = {
  1: { id: 1, title: 'Carrinho', completed: false },
  2: { id: 2, title: 'Endereço', completed: false },
  3: { id: 3, title: 'Pagamento', completed: false },
  4: { id: 4, title: 'Confirmação', completed: false }
};

// ==================== ESTADO ====================
let checkoutState = {
  currentStep: 1,
  cart: [],
  address: {
    street: '',
    number: '',
    complement: '',
    city: '',
    state: '',
    cep: ''
  },
  shipping: {
    method: 'rapido',
    cost: 0
  },
  payment: {
    method: '', // 'credit_card', 'debit_card', 'pix', 'boleto'
    installments: 1
  },
  coupon: null,
  summary: {}
};

// ==================== INICIALIZAÇÃO ====================
function initCheckout() {
  loadCheckoutState();
}

// ==================== CARREGAR ESTADO ====================
function loadCheckoutState() {
  const stored = localStorage.getItem('nikeCheckoutState');
  if (stored) {
    checkoutState = JSON.parse(stored);
  }
}

// ==================== SALVAR ESTADO ====================
function saveCheckoutState() {
  localStorage.setItem('nikeCheckoutState', JSON.stringify(checkoutState));
}

// ==================== IR PARA PRÓXIMA ETAPA ====================
function nextStep() {
  // Validar etapa atual
  if (!validateCurrentStep()) {
    return { success: false, message: 'Preencha todos os campos obrigatórios' };
  }

  checkoutState.currentStep++;
  if (checkoutState.currentStep > 4) {
    checkoutState.currentStep = 4;
  }

  saveCheckoutState();
  return { success: true, step: checkoutState.currentStep };
}

// ==================== VOLTAR PARA ETAPA ANTERIOR ====================
function previousStep() {
  checkoutState.currentStep--;
  if (checkoutState.currentStep < 1) {
    checkoutState.currentStep = 1;
  }

  saveCheckoutState();
  return { success: true, step: checkoutState.currentStep };
}

// ==================== VALIDAR ETAPA ATUAL ====================
function validateCurrentStep() {
  switch (checkoutState.currentStep) {
    case 1: // Carrinho
      return checkoutState.cart && checkoutState.cart.length > 0;
    
    case 2: // Endereço
      return validateAddress();
    
    case 3: // Pagamento
      return validatePayment();
    
    case 4: // Confirmação
      return true;
    
    default:
      return false;
  }
}

// ==================== VALIDAR ENDEREÇO ====================
function validateAddress() {
  const addr = checkoutState.address;
  return addr.fullName && addr.email && addr.street && addr.number && addr.city && addr.state && addr.cep;
}

// ==================== VALIDAR PAGAMENTO ====================
function validatePayment() {
  return checkoutState.payment.method && checkoutState.payment.installments > 0;
}

// ==================== ATUALIZAR ENDEREÇO ====================
function updateAddress(data) {
  checkoutState.address = {
    ...checkoutState.address,
    ...data
  };

  saveCheckoutState();
  return { success: true, message: 'Endereço atualizado' };
}

// ==================== ATUALIZAR MÉTODO DE PAGAMENTO ====================
function updatePaymentMethod(method, installments = 1) {
  if (!['credit_card', 'debit_card', 'pix', 'boleto'].includes(method)) {
    return { success: false, message: 'Método de pagamento inválido' };
  }

  checkoutState.payment = {
    method: method,
    installments: Math.min(installments, 12) // Máximo 12 parcelas
  };

  saveCheckoutState();
  return { success: true, message: 'Método de pagamento atualizado' };
}

// ==================== CALCULAR RESUMO ====================
function calculateCheckoutSummary() {
  // Calcular subtotal
  const subtotal = checkoutState.cart.reduce((acc, item) => {
    const price = typeof item.price === 'string' 
      ? parseFloat(item.price.replace('R$ ', '').replace(',', '.'))
      : item.price;
    return acc + (price * item.quantity);
  }, 0);

  // Calcular desconto
  let discount = 0;
  if (checkoutState.coupon) {
    discount = subtotal * checkoutState.coupon.discount;
  }

  // Frete
  const shipping = checkoutState.shipping.cost;

  // Juros (se houver parcelamento)
  const interestRate = {
    1: 0,
    2: 0,
    3: 0.99,
    4: 1.99,
    5: 2.99,
    6: 3.99,
    7: 4.99,
    8: 5.99,
    9: 6.99,
    10: 7.99,
    11: 8.99,
    12: 9.99
  };

  const interest = (subtotal - discount + shipping) * (interestRate[checkoutState.payment.installments] || 0) / 100;
  const total = subtotal - discount + shipping + interest;

  checkoutState.summary = {
    subtotal: subtotal,
    discount: discount,
    shipping: shipping,
    interest: interest,
    total: total,
    installment_value: total / checkoutState.payment.installments
  };

  saveCheckoutState();
  return checkoutState.summary;
}

// ==================== PROCESSAR PAGAMENTO ====================
function processPayment() {
  if (!validatePayment()) {
    return { success: false, message: 'Pagamento incompleto' };
  }

  // Simular processamento
  const paymentId = `PAY-${Date.now()}`;
  
  return {
    success: true,
    paymentId: paymentId,
    status: 'processando',
    message: 'Pagamento em processamento'
  };
}

// ==================== CONCLUIR PEDIDO ====================
async function completeCheckout() {
  if (!validateCurrentStep()) {
    return { success: false, message: 'Checkout incompleto' };
  }

  // Dados do usuário
  const currentUser = JSON.parse(localStorage.getItem('nikeCurrentUser') || 'null');
  
  const order = {
    id: `ORD-${Date.now()}`,
    date: new Date().toISOString(),
    userId: currentUser ? currentUser.id : null,
    userEmail: currentUser ? currentUser.email : checkoutState.address.email,
    items: checkoutState.cart,
    address: checkoutState.address,
    shipping: checkoutState.shipping,
    payment: checkoutState.payment,
    summary: checkoutState.summary,
    status: 'confirmed'
  };

  // 1. Salvar no Backend
  try {
      await fetch('http://localhost:3000/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(order)
      });
  } catch (err) {
      console.error('Erro ao salvar no servidor:', err);
      // Fallback ou alerta
  }

  // 2. Backup no LocalStorage (para manter compatibilidade com dashboard antigo se necessário)
  let orders = JSON.parse(localStorage.getItem('nikeOrders') || '[]');
  orders.push(order);
  localStorage.setItem('nikeOrders', JSON.stringify(orders));

  // Limpar estado
  localStorage.removeItem('nikeCheckoutState');
  checkoutState.currentStep = 1;

  // Limpar carrinho
  localStorage.removeItem('nikeCart');

  return { success: true, orderId: order.id, order: order };
}

// ==================== OBTER ESTADO ATUAL ====================
function getCheckoutState() {
  return checkoutState;
}

// ==================== OBTER ETAPA ATUAL ====================
function getCurrentStep() {
  return checkoutState.currentStep;
}

// ==================== INICIAR ====================
document.addEventListener('DOMContentLoaded', initCheckout);
