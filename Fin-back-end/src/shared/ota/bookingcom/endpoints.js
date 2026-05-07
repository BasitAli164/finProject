// Booking.com endpoint logic for all operations
const axios = require('axios');
const xml2js = require('xml2js');
const { bookingApiRequest, buildXml, parseXml } = require('../utils');

// --- PROPERTY MANAGEMENT ---
async function createOrUpdateProperty(config, propertyData) {
  const { username, password } = config;
  const url = 'https://supply-xml.booking.com/property/v1/properties';
  const headers = { 'Content-Type': 'application/json' };
  return await bookingApiRequest({
    url,
    method: 'POST',
    data: JSON.stringify(propertyData),
    username,
    password,
    headers,
    responseType: 'json',
  });
}
async function getProperty(config, propertyId) {
  const { username, password } = config;
  const url = `https://supply-xml.booking.com/property/v1/properties/${propertyId}`;
  return await bookingApiRequest({
    url,
    method: 'GET',
    username,
    password,
    headers: { 'Accept': 'application/json' },
    responseType: 'json',
  });
}

// --- ROOMS MANAGEMENT ---
async function createOrUpdateRoom(config, roomData) {
  const { username, password } = config;
  const url = 'https://supply-xml.booking.com/rooms/v1/rooms';
  const headers = { 'Content-Type': 'application/json' };
  return await bookingApiRequest({
    url,
    method: 'POST',
    data: JSON.stringify(roomData),
    username,
    password,
    headers,
    responseType: 'json',
  });
}
async function getRoom(config, roomId) {
  const { username, password } = config;
  const url = `https://supply-xml.booking.com/rooms/v1/rooms/${roomId}`;
  return await bookingApiRequest({
    url,
    method: 'GET',
    username,
    password,
    headers: { 'Accept': 'application/json' },
    responseType: 'json',
  });
}

// --- RATES & AVAILABILITY ---
async function updateRates(config, ratesData) {
  const { username, password } = config;
  const url = 'https://supply-xml.booking.com/ota/OTA_HotelRateAmountNotif';
  const headers = { 'Content-Type': 'application/xml' };
  const xmlPayload = buildXml(ratesData); // Placeholder, should match OTA schema
  return await bookingApiRequest({
    url,
    method: 'POST',
    data: xmlPayload,
    username,
    password,
    headers,
    responseType: 'text',
  });
}
async function updateAvailability(config, availabilityData) {
  const { username, password } = config;
  const url = 'https://supply-xml.booking.com/ota/OTA_HotelAvailNotif';
  const headers = { 'Content-Type': 'application/xml' };
  const xmlPayload = buildXml(availabilityData); // Placeholder, should match OTA schema
  return await bookingApiRequest({
    url,
    method: 'POST',
    data: xmlPayload,
    username,
    password,
    headers,
    responseType: 'text',
  });
}

// --- CONTENT MANAGEMENT ---
async function updateContent(config, contentData) {
  const { username, password } = config;
  const url = 'https://supply-xml.booking.com/ota/OTA_HotelDescriptiveContentNotif';
  const headers = { 'Content-Type': 'application/xml' };
  const xmlPayload = buildXml(contentData); // Placeholder, should match OTA schema
  return await bookingApiRequest({
    url,
    method: 'POST',
    data: xmlPayload,
    username,
    password,
    headers,
    responseType: 'text',
  });
}
async function getContent(config, hotelId) {
  const { username, password } = config;
  const url = `https://supply-xml.booking.com/ota/OTA_HotelDescriptiveInfo?hotel_id=${hotelId}`;
  return await bookingApiRequest({
    url,
    method: 'GET',
    username,
    password,
    headers: { 'Accept': 'application/xml' },
    responseType: 'text',
  });
}

// --- PHOTOS ---
async function uploadPhoto(config, photoData) {
  const { username, password } = config;
  const url = 'https://supply-xml.booking.com/photo/v1/photos';
  const headers = { 'Content-Type': 'application/json' };
  return await bookingApiRequest({
    url,
    method: 'POST',
    data: JSON.stringify(photoData),
    username,
    password,
    headers,
    responseType: 'json',
  });
}

// --- FACILITIES ---
async function updateFacilities(config, facilitiesData) {
  const { username, password } = config;
  const url = 'https://supply-xml.booking.com/facilities/v1/facilities';
  const headers = { 'Content-Type': 'application/json' };
  return await bookingApiRequest({
    url,
    method: 'POST',
    data: JSON.stringify(facilitiesData),
    username,
    password,
    headers,
    responseType: 'json',
  });
}

// --- CHARGES ---
async function updateCharges(config, chargesData) {
  const { username, password } = config;
  const url = 'https://supply-xml.booking.com/charges/v1/charges';
  const headers = { 'Content-Type': 'application/json' };
  return await bookingApiRequest({
    url,
    method: 'POST',
    data: JSON.stringify(chargesData),
    username,
    password,
    headers,
    responseType: 'json',
  });
}

// --- CONTACTS ---
async function updateContacts(config, contactData) {
  const { username, password } = config;
  const url = 'https://supply-xml.booking.com/contacts/v1/contacts';
  const headers = { 'Content-Type': 'application/json' };
  return await bookingApiRequest({
    url,
    method: 'POST',
    data: JSON.stringify(contactData),
    username,
    password,
    headers,
    responseType: 'json',
  });
}

// --- PAYMENTS ---
async function getPayments(config, paymentQuery) {
  const { username, password } = config;
  const url = 'https://supply-xml.booking.com/payments/v1/payments';
  return await bookingApiRequest({
    url: url + (paymentQuery ? `?${new URLSearchParams(paymentQuery).toString()}` : ''),
    method: 'GET',
    username,
    password,
    headers: { 'Accept': 'application/json' },
    responseType: 'json',
  });
}

// --- MESSAGING ---
async function sendMessage(config, messageData) {
  const { username, password } = config;
  const url = 'https://supply-xml.booking.com/messaging/v1/messages';
  const headers = { 'Content-Type': 'application/json' };
  return await bookingApiRequest({
    url,
    method: 'POST',
    data: JSON.stringify(messageData),
    username,
    password,
    headers,
    responseType: 'json',
  });
}

// --- REVIEWS ---
async function getReviews(config, hotelId) {
  const { username, password } = config;
  const url = `https://supply-xml.booking.com/guestreview/v1/reviews?hotel_id=${hotelId}`;
  return await bookingApiRequest({
    url,
    method: 'GET',
    username,
    password,
    headers: { 'Accept': 'application/json' },
    responseType: 'json',
  });
}

// --- PROMOTIONS ---
async function createPromotion(config, promoData) {
  const { username, password } = config;
  const url = 'https://supply-xml.booking.com/promotions/v1/promotions';
  const headers = { 'Content-Type': 'application/json' };
  return await bookingApiRequest({
    url,
    method: 'POST',
    data: JSON.stringify(promoData),
    username,
    password,
    headers,
    responseType: 'json',
  });
}

// --- REPORTING ---
async function getReports(config, reportQuery) {
  const { username, password } = config;
  const url = 'https://supply-xml.booking.com/reporting/v1/reports';
  return await bookingApiRequest({
    url: url + (reportQuery ? `?${new URLSearchParams(reportQuery).toString()}` : ''),
    method: 'GET',
    username,
    password,
    headers: { 'Accept': 'application/json' },
    responseType: 'json',
  });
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