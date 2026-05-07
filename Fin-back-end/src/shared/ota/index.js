const axios = require('axios');
const xml2js = require('xml2js');
const bookingComEndpoints = require('./bookingcom/endpoints');
const hotelsComEndpoints = require('./hotelscom/endpoints');
const agodaEndpoints = require('./agoda/endpoints');

// OTA Integration Service Structure
class OTAAdapter {
  constructor(config, onOTAEvent) {
    this.config = config;
    this.onOTAEvent = onOTAEvent; // callback to update reservations
  }
  async syncFromOTA(eventPayload) {
    // Call the callback with the event payload (to be implemented per platform)
    if (this.onOTAEvent) await this.onOTAEvent(eventPayload, this.config);
  }
  async syncToOTA(data) { throw new Error('Not implemented'); }
  async testConnection() { throw new Error('Not implemented'); }
}

class BookingComAdapter extends OTAAdapter {
  // Implement Booking.com specific logic using endpoints
  async createOrUpdateProperty(propertyData) {
    return bookingComEndpoints.createOrUpdateProperty(this.config, propertyData);
  }
  async getProperty(propertyId) {
    return bookingComEndpoints.getProperty(this.config, propertyId);
  }
  async createOrUpdateRoom(roomData) {
    return bookingComEndpoints.createOrUpdateRoom(this.config, roomData);
  }
  async getRoom(roomId) {
    return bookingComEndpoints.getRoom(this.config, roomId);
  }
  async updateRates(ratesData) {
    return bookingComEndpoints.updateRates(this.config, ratesData);
  }
  async updateAvailability(availabilityData) {
    return bookingComEndpoints.updateAvailability(this.config, availabilityData);
  }
  async updateContent(contentData) {
    return bookingComEndpoints.updateContent(this.config, contentData);
  }
  async getContent(hotelId) {
    return bookingComEndpoints.getContent(this.config, hotelId);
  }
  async uploadPhoto(photoData) {
    return bookingComEndpoints.uploadPhoto(this.config, photoData);
  }
  async updateFacilities(facilitiesData) {
    return bookingComEndpoints.updateFacilities(this.config, facilitiesData);
  }
  async updateCharges(chargesData) {
    return bookingComEndpoints.updateCharges(this.config, chargesData);
  }
  async updateContacts(contactData) {
    return bookingComEndpoints.updateContacts(this.config, contactData);
  }
  async getPayments(paymentQuery) {
    return bookingComEndpoints.getPayments(this.config, paymentQuery);
  }
  async sendMessage(messageData) {
    return bookingComEndpoints.sendMessage(this.config, messageData);
  }
  async getReviews(hotelId) {
    return bookingComEndpoints.getReviews(this.config, hotelId);
  }
  async createPromotion(promoData) {
    return bookingComEndpoints.createPromotion(this.config, promoData);
  }
  async getReports(reportQuery) {
    return bookingComEndpoints.getReports(this.config, reportQuery);
  }
}
class HotelsComAdapter extends OTAAdapter {
  async createOrUpdateProperty(propertyData) {
    return hotelsComEndpoints.createOrUpdateProperty(this.config, propertyData);
  }
  async getProperty(propertyId) {
    return hotelsComEndpoints.getProperty(this.config, propertyId);
  }
  async createOrUpdateRoom(roomData) {
    return hotelsComEndpoints.createOrUpdateRoom(this.config, roomData);
  }
  async getRoom(roomId) {
    return hotelsComEndpoints.getRoom(this.config, roomId);
  }
  async updateRates(ratesData) {
    return hotelsComEndpoints.updateRates(this.config, ratesData);
  }
  async updateAvailability(availabilityData) {
    return hotelsComEndpoints.updateAvailability(this.config, availabilityData);
  }
  async updateContent(contentData) {
    return hotelsComEndpoints.updateContent(this.config, contentData);
  }
  async getContent(hotelId) {
    return hotelsComEndpoints.getContent(this.config, hotelId);
  }
  async uploadPhoto(photoData) {
    return hotelsComEndpoints.uploadPhoto(this.config, photoData);
  }
  async updateFacilities(facilitiesData) {
    return hotelsComEndpoints.updateFacilities(this.config, facilitiesData);
  }
  async updateCharges(chargesData) {
    return hotelsComEndpoints.updateCharges(this.config, chargesData);
  }
  async updateContacts(contactData) {
    return hotelsComEndpoints.updateContacts(this.config, contactData);
  }
  async getPayments(paymentQuery) {
    return hotelsComEndpoints.getPayments(this.config, paymentQuery);
  }
  async sendMessage(messageData) {
    return hotelsComEndpoints.sendMessage(this.config, messageData);
  }
  async getReviews(hotelId) {
    return hotelsComEndpoints.getReviews(this.config, hotelId);
  }
  async createPromotion(promoData) {
    return hotelsComEndpoints.createPromotion(this.config, promoData);
  }
  async getReports(reportQuery) {
    return hotelsComEndpoints.getReports(this.config, reportQuery);
  }
}
class AgodaAdapter extends OTAAdapter {
  async createOrUpdateProperty(propertyData) {
    return agodaEndpoints.createOrUpdateProperty(this.config, propertyData);
  }
  async getProperty(propertyId) {
    return agodaEndpoints.getProperty(this.config, propertyId);
  }
  async createOrUpdateRoom(roomData) {
    return agodaEndpoints.createOrUpdateRoom(this.config, roomData);
  }
  async getRoom(roomId) {
    return agodaEndpoints.getRoom(this.config, roomId);
  }
  async updateRates(ratesData) {
    return agodaEndpoints.updateRates(this.config, ratesData);
  }
  async updateAvailability(availabilityData) {
    return agodaEndpoints.updateAvailability(this.config, availabilityData);
  }
  async updateContent(contentData) {
    return agodaEndpoints.updateContent(this.config, contentData);
  }
  async getContent(hotelId) {
    return agodaEndpoints.getContent(this.config, hotelId);
  }
  async uploadPhoto(photoData) {
    return agodaEndpoints.uploadPhoto(this.config, photoData);
  }
  async updateFacilities(facilitiesData) {
    return agodaEndpoints.updateFacilities(this.config, facilitiesData);
  }
  async updateCharges(chargesData) {
    return agodaEndpoints.updateCharges(this.config, chargesData);
  }
  async updateContacts(contactData) {
    return agodaEndpoints.updateContacts(this.config, contactData);
  }
  async getPayments(paymentQuery) {
    return agodaEndpoints.getPayments(this.config, paymentQuery);
  }
  async sendMessage(messageData) {
    return agodaEndpoints.sendMessage(this.config, messageData);
  }
  async getReviews(hotelId) {
    return agodaEndpoints.getReviews(this.config, hotelId);
  }
  async createPromotion(promoData) {
    return agodaEndpoints.createPromotion(this.config, promoData);
  }
  async getReports(reportQuery) {
    return agodaEndpoints.getReports(this.config, reportQuery);
  }
}

class OTAService {
  constructor(settings, onOTAEvent) {
    this.adapters = {};
    if (settings?.platforms?.bookingcom) {
      this.adapters.bookingcom = new BookingComAdapter(settings.platforms.bookingcom, onOTAEvent);
    }
    if (settings?.platforms?.hotelscom) {
      this.adapters.hotelscom = new HotelsComAdapter(settings.platforms.hotelscom, onOTAEvent);
    }
    if (settings?.platforms?.agoda) {
      this.adapters.agoda = new AgodaAdapter(settings.platforms.agoda, onOTAEvent);
    }
  }
  getAdapter(platform) { return this.adapters[platform]; }
  async syncAllFromOTA(eventPayload) {
    for (const adapter of Object.values(this.adapters)) {
      await adapter.syncFromOTA(eventPayload);
    }
  }
  async syncAllToOTA(data) {
    for (const adapter of Object.values(this.adapters)) {
      await adapter.syncToOTA(data);
    }
  }
}

// NOTE: All endpoint logic for Booking.com, Hotels.com, Agoda, etc. is now in their respective folders under ota/.
// This file only contains adapter class definitions, shared utilities, and OTAService initialization.

module.exports = { OTAService, BookingComAdapter, HotelsComAdapter, AgodaAdapter }; 