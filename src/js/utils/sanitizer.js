/**
 * Input Sanitization Utility
 * Provides functions to sanitize user input and prevent XSS attacks
 */

/**
 * Escapes HTML special characters to prevent XSS attacks
 * @param {string} str - The string to escape
 * @returns {string} The escaped string
 */
export function escapeHtml(str) {
  if (typeof str !== 'string') return '';
  
  const htmlEscapeMap = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#x27;',
    '/': '&#x2F;'
  };
  
  return str.replace(/[&<>"'/]/g, (char) => htmlEscapeMap[char]);
}

/**
 * Sanitizes a string by trimming and limiting length
 * @param {string} str - The string to sanitize
 * @param {number} maxLength - Maximum allowed length
 * @returns {string} The sanitized string
 */
export function sanitizeString(str, maxLength = 500) {
  if (typeof str !== 'string') return '';
  return str.trim().slice(0, maxLength);
}

/**
 * Validates and sanitizes an entity name
 * @param {string} name - The entity name to validate
 * @returns {Object} Validation result with isValid and sanitized value
 */
export function validateEntityName(name) {
  const sanitized = sanitizeString(name, 200);
  
  if (!sanitized) {
    return { isValid: false, error: 'Entity name is required', value: '' };
  }
  
  if (sanitized.length < 2) {
    return { isValid: false, error: 'Entity name must be at least 2 characters', value: sanitized };
  }
  
  return { isValid: true, value: sanitized };
}

/**
 * Validates importance value
 * @param {number} importance - The importance value to validate
 * @returns {Object} Validation result with isValid and sanitized value
 */
export function validateImportance(importance) {
  const num = parseFloat(importance);
  
  if (isNaN(num)) {
    return { isValid: false, error: 'Importance must be a number', value: 0.5 };
  }
  
  const clamped = Math.max(0.1, Math.min(1.0, num));
  
  return { isValid: true, value: clamped };
}

/**
 * Validates a date string (YYYY or YYYY-YYYY format)
 * @param {string} date - The date string to validate
 * @returns {Object} Validation result with isValid and sanitized value
 */
export function validateDate(date) {
  if (!date) {
    return { isValid: true, value: '' };
  }
  
  const sanitized = sanitizeString(date, 20);
  
  // Check for YYYY or YYYY-YYYY format
  const datePattern = /^\d{4}(-\d{4})?$/;
  
  if (!datePattern.test(sanitized)) {
    return { isValid: false, error: 'Date must be in YYYY or YYYY-YYYY format', value: sanitized };
  }
  
  return { isValid: true, value: sanitized };
}

/**
 * Validates a relationship value (financial amount)
 * @param {string} value - The value to validate
 * @returns {Object} Validation result with isValid and sanitized value
 */
export function validateRelationshipValue(value) {
  if (!value) {
    return { isValid: true, value: null };
  }
  
  const num = parseFloat(value);
  
  if (isNaN(num)) {
    return { isValid: false, error: 'Value must be a number', value: null };
  }
  
  if (num < 0) {
    return { isValid: false, error: 'Value must be positive', value: null };
  }
  
  return { isValid: true, value: num };
}

/**
 * Creates a text node safely (prevents XSS)
 * @param {string} text - The text to create a node from
 * @returns {Text} A text node
 */
export function createTextNode(text) {
  return document.createTextNode(text || '');
}

/**
 * Safely sets element text content
 * @param {HTMLElement} element - The element to set text on
 * @param {string} text - The text to set
 */
export function setTextContent(element, text) {
  if (element) {
    element.textContent = text || '';
  }
}
