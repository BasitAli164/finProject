const axios = require('axios');

// Helper to get headers for Hotels.com/Expedia API
function getHeaders(config) {
  return {
    'Authorization': `expedia-apikey ${config.apiKey}`,
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };
}

// Hotels.com endpoint logic for all operations

// --- PROPERTY MANAGEMENT ---
/** Create or update a property */
async function createOrUpdateProperty(config, propertyData) {
  const url = `${config.baseUrl}/properties`;
  try {
    const response = await axios.post(url, propertyData, { headers: getHeaders(config) });
    return { success: true, data: response.data };
  } catch (err) {
    return { success: false, error: err.message, details: err.response?.data };
  }
}
/** Get property details */
async function getProperty(config, propertyId) {
  const url = `${config.baseUrl}/properties/${propertyId}`;
  try {
    const response = await axios.get(url, { headers: getHeaders(config) });
    return { success: true, data: response.data };
  } catch (err) {
    return { success: false, error: err.message, details: err.response?.data };
  }
}

// --- ROOMS MANAGEMENT ---
/** Create or update a room */
async function createOrUpdateRoom(config, roomData) {
  const url = `${config.baseUrl}/properties/${roomData.propertyId}/rooms`;
  try {
    const response = await axios.post(url, roomData, { headers: getHeaders(config) });
    return { success: true, data: response.data };
  } catch (err) {
    return { success: false, error: err.message, details: err.response?.data };
  }
}
/** Get room details */
async function getRoom(config, { propertyId, roomId }) {
  const url = `${config.baseUrl}/properties/${propertyId}/rooms/${roomId}`;
  try {
    const response = await axios.get(url, { headers: getHeaders(config) });
    return { success: true, data: response.data };
  } catch (err) {
    return { success: false, error: err.message, details: err.response?.data };
  }
}

// --- RATES & AVAILABILITY ---
/** Update rates for a property */
async function updateRates(config, { propertyId, rates }) {
  const url = `${config.baseUrl}/properties/${propertyId}/rates`;
  try {
    const response = await axios.put(url, { rates }, { headers: getHeaders(config) });
    return { success: true, data: response.data };
  } catch (err) {
    return { success: false, error: err.message, details: err.response?.data };
  }
}
/** Update availability for a property */
async function updateAvailability(config, { propertyId, availability }) {
  const url = `${config.baseUrl}/properties/${propertyId}/availability`;
  try {
    const response = await axios.put(url, { availability }, { headers: getHeaders(config) });
    return { success: true, data: response.data };
  } catch (err) {
    return { success: false, error: err.message, details: err.response?.data };
  }
}

// --- CONTENT MANAGEMENT ---
async function updateContent(config, { propertyId, content }) {
  const url = `${config.baseUrl}/properties/${propertyId}/content`;
  try {
    const response = await axios.put(url, { content }, { headers: getHeaders(config) });
    return { success: true, data: response.data };
  } catch (err) {
    return { success: false, error: err.message, details: err.response?.data };
  }
}
async function getContent(config, { propertyId }) {
  const url = `${config.baseUrl}/properties/${propertyId}/content`;
  try {
    const response = await axios.get(url, { headers: getHeaders(config) });
    return { success: true, data: response.data };
  } catch (err) {
    return { success: false, error: err.message, details: err.response?.data };
  }
}

// --- PHOTOS ---
async function uploadPhoto(config, { propertyId, photo }) {
  const url = `${config.baseUrl}/properties/${propertyId}/photos`;
  try {
    const response = await axios.post(url, { photo }, { headers: getHeaders(config) });
    return { success: true, data: response.data };
  } catch (err) {
    return { success: false, error: err.message, details: err.response?.data };
  }
}

// --- FACILITIES ---
async function updateFacilities(config, { propertyId, facilities }) {
  const url = `${config.baseUrl}/properties/${propertyId}/facilities`;
  try {
    const response = await axios.put(url, { facilities }, { headers: getHeaders(config) });
    return { success: true, data: response.data };
  } catch (err) {
    return { success: false, error: err.message, details: err.response?.data };
  }
}

// --- CHARGES ---
async function updateCharges(config, { propertyId, charges }) {
  const url = `${config.baseUrl}/properties/${propertyId}/charges`;
  try {
    const response = await axios.put(url, { charges }, { headers: getHeaders(config) });
    return { success: true, data: response.data };
  } catch (err) {
    return { success: false, error: err.message, details: err.response?.data };
  }
}

// --- CONTACTS ---
async function updateContacts(config, { propertyId, contacts }) {
  const url = `${config.baseUrl}/properties/${propertyId}/contacts`;
  try {
    const response = await axios.put(url, { contacts }, { headers: getHeaders(config) });
    return { success: true, data: response.data };
  } catch (err) {
    return { success: false, error: err.message, details: err.response?.data };
  }
}

// --- PAYMENTS ---
async function getPayments(config, { propertyId, ...query }) {
  const url = `${config.baseUrl}/properties/${propertyId}/payments`;
  try {
    const response = await axios.get(url, { headers: getHeaders(config), params: query });
    return { success: true, data: response.data };
  } catch (err) {
    return { success: false, error: err.message, details: err.response?.data };
  }
}

// --- MESSAGING ---
async function sendMessage(config, { propertyId, message }) {
  const url = `${config.baseUrl}/properties/${propertyId}/messages`;
  try {
    const response = await axios.post(url, { message }, { headers: getHeaders(config) });
    return { success: true, data: response.data };
  } catch (err) {
    return { success: false, error: err.message, details: err.response?.data };
  }
}

// --- REVIEWS ---
async function getReviews(config, { propertyId }) {
  const url = `${config.baseUrl}/properties/${propertyId}/reviews`;
  try {
    const response = await axios.get(url, { headers: getHeaders(config) });
    return { success: true, data: response.data };
  } catch (err) {
    return { success: false, error: err.message, details: err.response?.data };
  }
}

// --- PROMOTIONS ---
async function createPromotion(config, { propertyId, promotion }) {
  const url = `${config.baseUrl}/properties/${propertyId}/promotions`;
  try {
    const response = await axios.post(url, { promotion }, { headers: getHeaders(config) });
    return { success: true, data: response.data };
  } catch (err) {
    return { success: false, error: err.message, details: err.response?.data };
  }
}

// --- REPORTING ---
async function getReports(config, { propertyId, ...query }) {
  const url = `${config.baseUrl}/properties/${propertyId}/reports`;
  try {
    const response = await axios.get(url, { headers: getHeaders(config), params: query });
    return { success: true, data: response.data };
  } catch (err) {
    return { success: false, error: err.message, details: err.response?.data };
  }
}

module.exports = {
  createOrUpdateProperty,
  getProperty,
  createOrUpdateRoom,
  getRoom,
  updateRates,
  updateAvailability,
  updateContent,
  getContent,
  uploadPhoto,
  updateFacilities,
  updateCharges,
  updateContacts,
  getPayments,
  sendMessage,
  getReviews,
  createPromotion,
  getReports,
};

 