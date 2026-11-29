const { v4: uuidv4 } = require('uuid');

/**
 * Generate a unique ID (UUID v4).
 * @returns {string}
 */
function generateId() {
  return uuidv4();
}

/**
 * Current ISO-8601 timestamp string.
 * @returns {string}
 */
function timestamp() {
  return new Date().toISOString();
}

/**
 * Build a standardised API success response.
 */
function successResponse(data, message = 'OK') {
  return { success: true, message, data };
}

/**
 * Build a standardised API error response.
 */
function errorResponse(message = 'Internal Server Error', errors = null) {
  const body = { success: false, message };
  if (errors) body.errors = errors;
  return body;
}

module.exports = { generateId, timestamp, successResponse, errorResponse };
