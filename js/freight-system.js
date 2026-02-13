// ==================== SISTEMA DE FRETE POR CEP ====================

// ==================== CONSTANTES ====================
const FREIGHT_RATES = {
  'SP': { rate: 0.0, label: 'São Paulo' },
  'RJ': { rate: 15.0, label: 'Rio de Janeiro' },
  'MG': { rate: 20.0, label: 'Minas Gerais' },
  'BA': { rate: 25.0, label: 'Bahia' },
  'RS': { rate: 22.0, label: 'Rio Grande do Sul' },
  'PR': { rate: 18.0, label: 'Paraná' },
  'SC': { rate: 20.0, label: 'Santa Catarina' },
  'GO': { rate: 25.0, label: 'Goiás' },
  'DF': { rate: 25.0, label: 'Distrito Federal' },
  'PE': { rate: 30.0, label: 'Pernambuco' },
  'CE': { rate: 32.0, label: 'Ceará' },
  'PA': { rate: 35.0, label: 'Pará' },
  'MA': { rate: 33.0, label: 'Maranhão' }
};

const SPEED_MULTIPLIER = {
  'gratis': 1.0,
  'rapido': 1.5,
  'expresso': 2.0,
  'same_day': 3.0
};

// ==================== ESTADO ====================
let freightCache = {};

// ==================== INICIALIZAÇÃO ====================
function initFreightSystem() {
  loadFreightCache();
}

// ==================== BUSCAR CEP ====================
async function fetchAddressByCEP(cep) {
  try {
    // Validar CEP
    const cleanCEP = cep.replace(/\D/g, '');
    if (cleanCEP.length !== 8) {
      return { success: false, message: 'CEP inválido (deve ter 8 dígitos)' };
    }

    // Verificar cache
    if (freightCache[cleanCEP]) {
      return freightCache[cleanCEP];
    }

    // Chamar ViaCEP API
    const response = await fetch(`https://viacep.com.br/ws/${cleanCEP}/json/`);
    const data = await response.json();

    if (data.erro) {
      return { success: false, message: 'CEP não encontrado' };
    }

    const result = {
      success: true,
      cep: cleanCEP,
      street: data.logradouro,
      district: data.bairro,
      city: data.localidade,
      state: data.uf,
      full_address: `${data.logradouro}, ${data.localidade} - ${data.uf}`
    };

    freightCache[cleanCEP] = result;
    saveFreightCache();

    return result;
  } catch (error) {
    return { 
      success: false, 
      message: 'Erro ao buscar CEP: ' + error.message 
    };
  }
}

// ==================== CALCULAR FRETE ====================
function calculateFreight(cep, weight = 1, speed = 'rapido') {
  try {
    const cleanCEP = cep.replace(/\D/g, '');
    if (cleanCEP.length !== 8) {
      return { success: false, message: 'CEP inválido' };
    }

    // Extrair estado (2 últimos dígitos do CEP)
    const stateCode = cleanCEP.substring(0, 2);
    
    // Encontrar estado correspondente
    let baseRate = 20.0;
    
    // Usar API Viacep para obter estado (cache)
    if (freightCache[cleanCEP]) {
      const state = freightCache[cleanCEP].state;
      const rates = FREIGHT_RATES[state];
      if (rates) {
        baseRate = rates.rate;
      }
    }

    // Aplicar multiplicador de velocidade
    const speedMultiplier = SPEED_MULTIPLIER[speed] || 1.5;
    
    // Aplicar peso (+ R$ 0.50 por kg)
    const weightCost = (weight - 1) * 0.5;

    const freightCost = parseFloat(((baseRate * speedMultiplier + weightCost).toFixed(2)));

    return {
      success: true,
      freight: freightCost,
      baseRate: baseRate,
      speedMultiplier: speedMultiplier,
      weightCost: weightCost,
      estimated_days: getEstimatedDays(speed),
      speed_type: speed
    };
  } catch (error) {
    return { 
      success: false, 
      message: 'Erro ao calcular frete: ' + error.message 
    };
  }
}

// ==================== DIAS ESTIMADOS ====================
function getEstimatedDays(speed) {
  const days = {
    'gratis': 15,
    'rapido': 5,
    'expresso': 2,
    'same_day': 1
  };
  return days[speed] || 5;
}

// ==================== SALVAR CACHE ====================
function saveFreightCache() {
  localStorage.setItem('nikeFreightCache', JSON.stringify(freightCache));
}

// ==================== CARREGAR CACHE ====================
function loadFreightCache() {
  const stored = localStorage.getItem('nikeFreightCache');
  if (stored) {
    freightCache = JSON.parse(stored);
  }
}

// ==================== OBTER RATES PARA ESTADO ====================
function getStateFreightRates(state) {
  return FREIGHT_RATES[state] || null;
}

// ==================== LISTAR TODOS OS ESTADOS ====================
function getAvailableStates() {
  return Object.entries(FREIGHT_RATES).map(([code, data]) => ({
    code: code,
    label: data.label,
    baseRate: data.rate
  }));
}

// ==================== INICIAR ====================
document.addEventListener('DOMContentLoaded', initFreightSystem);
