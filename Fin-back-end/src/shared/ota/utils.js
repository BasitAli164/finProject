const axios = require('axios');
const xml2js = require('xml2js');

async function bookingApiRequest({ url, method = 'GET', data, username, password, headers = {}, responseType = 'text' }) {
  try {
    const response = await axios({
      url,
      method,
      data,
      headers,
      auth: { username, password },
      responseType,
    });
    return { success: true, data: response.data };
  } catch (err) {
    return { success: false, error: err.message, details: err.response?.data };
  }
}

function buildXml(obj) {
  const builder = new xml2js.Builder({ headless: true });
  return builder.buildObject(obj);
}

async function parseXml(xml) {
  return await xml2js.parseStringPromise(xml, { explicitArray: false });
}

module.exports = { bookingApiRequest, buildXml, parseXml }; 