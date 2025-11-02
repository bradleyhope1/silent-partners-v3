/**
 * DOM Utility Functions
 * Helper functions for common DOM operations
 */

import { logger } from './logger.js';

/**
 * Safely gets an element by ID
 * @param {string} id - The element ID
 * @returns {HTMLElement|null} The element or null if not found
 */
export function getElement(id) {
  const element = document.getElementById(id);
  if (!element) {
    logger.warn(`Element with ID "${id}" not found`);
  }
  return element;
}

/**
 * Safely gets multiple elements by selector
 * @param {string} selector - The CSS selector
 * @param {HTMLElement} parent - Optional parent element
 * @returns {NodeList} The matching elements
 */
export function getElements(selector, parent = document) {
  return parent.querySelectorAll(selector);
}

/**
 * Adds an event listener with error handling
 * @param {HTMLElement} element - The element to attach the listener to
 * @param {string} event - The event name
 * @param {Function} handler - The event handler
 * @param {Object} options - Optional event listener options
 */
export function addListener(element, event, handler, options = {}) {
  if (!element) {
    logger.warn('Cannot add event listener to null element');
    return;
  }
  
  const wrappedHandler = (e) => {
    try {
      handler(e);
    } catch (error) {
      logger.error(`Error in ${event} handler:`, error);
    }
  };
  
  element.addEventListener(event, wrappedHandler, options);
}

/**
 * Creates an element with attributes and children
 * @param {string} tag - The HTML tag name
 * @param {Object} attributes - Element attributes
 * @param {Array} children - Child elements or text
 * @returns {HTMLElement} The created element
 */
export function createElement(tag, attributes = {}, children = []) {
  const element = document.createElement(tag);
  
  Object.entries(attributes).forEach(([key, value]) => {
    if (key === 'className') {
      element.className = value;
    } else if (key === 'textContent') {
      element.textContent = value;
    } else if (key.startsWith('data-')) {
      element.setAttribute(key, value);
    } else {
      element[key] = value;
    }
  });
  
  children.forEach(child => {
    if (typeof child === 'string') {
      element.appendChild(document.createTextNode(child));
    } else if (child instanceof HTMLElement) {
      element.appendChild(child);
    }
  });
  
  return element;
}

/**
 * Shows an element
 * @param {HTMLElement} element - The element to show
 * @param {string} display - The display style (default: 'block')
 */
export function show(element, display = 'block') {
  if (element) {
    element.style.display = display;
  }
}

/**
 * Hides an element
 * @param {HTMLElement} element - The element to hide
 */
export function hide(element) {
  if (element) {
    element.style.display = 'none';
  }
}

/**
 * Toggles element visibility
 * @param {HTMLElement} element - The element to toggle
 * @param {string} display - The display style when shown
 */
export function toggle(element, display = 'block') {
  if (element) {
    element.style.display = element.style.display === 'none' ? display : 'none';
  }
}

/**
 * Adds a CSS class to an element
 * @param {HTMLElement} element - The element
 * @param {string} className - The class name to add
 */
export function addClass(element, className) {
  if (element) {
    element.classList.add(className);
  }
}

/**
 * Removes a CSS class from an element
 * @param {HTMLElement} element - The element
 * @param {string} className - The class name to remove
 */
export function removeClass(element, className) {
  if (element) {
    element.classList.remove(className);
  }
}

/**
 * Toggles a CSS class on an element
 * @param {HTMLElement} element - The element
 * @param {string} className - The class name to toggle
 */
export function toggleClass(element, className) {
  if (element) {
    element.classList.toggle(className);
  }
}

/**
 * Clears all children from an element
 * @param {HTMLElement} element - The element to clear
 */
export function clearChildren(element) {
  if (element) {
    while (element.firstChild) {
      element.removeChild(element.firstChild);
    }
  }
}
