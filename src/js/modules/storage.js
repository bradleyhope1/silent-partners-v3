/**
 * Storage Module
 * Handles localStorage operations with error handling and validation
 */

import { logger } from '../utils/logger.js';
import { STORAGE_KEYS } from '../utils/constants.js';

class StorageManager {
  constructor() {
    this.isAvailable = this.checkAvailability();
  }

  /**
   * Checks if localStorage is available
   * @returns {boolean} True if localStorage is available
   */
  checkAvailability() {
    try {
      const test = '__storage_test__';
      localStorage.setItem(test, test);
      localStorage.removeItem(test);
      return true;
    } catch (error) {
      logger.warn('localStorage is not available:', error);
      return false;
    }
  }

  /**
   * Saves network data to localStorage
   * @param {Object} data - The network data to save
   * @returns {boolean} True if successful
   */
  saveNetworkData(data) {
    if (!this.isAvailable) {
      logger.warn('Cannot save: localStorage not available');
      return false;
    }

    try {
      const serialized = JSON.stringify(data);
      localStorage.setItem(STORAGE_KEYS.NETWORK_DATA, serialized);
      logger.info('Network data saved to localStorage');
      return true;
    } catch (error) {
      logger.error('Failed to save network data:', error);
      
      // Check if quota exceeded
      if (error.name === 'QuotaExceededError') {
        logger.error('localStorage quota exceeded');
      }
      
      return false;
    }
  }

  /**
   * Loads network data from localStorage
   * @returns {Object|null} The loaded network data or null if not found/invalid
   */
  loadNetworkData() {
    if (!this.isAvailable) {
      logger.warn('Cannot load: localStorage not available');
      return null;
    }

    try {
      const serialized = localStorage.getItem(STORAGE_KEYS.NETWORK_DATA);
      
      if (!serialized) {
        logger.info('No saved network data found');
        return null;
      }

      const data = JSON.parse(serialized);
      
      // Validate the loaded data
      if (!this.validateNetworkData(data)) {
        logger.warn('Invalid network data in localStorage');
        return null;
      }

      logger.info('Network data loaded from localStorage');
      return data;
    } catch (error) {
      logger.error('Failed to load network data:', error);
      return null;
    }
  }

  /**
   * Validates network data structure
   * @param {Object} data - The data to validate
   * @returns {boolean} True if valid
   */
  validateNetworkData(data) {
    if (!data || typeof data !== 'object') {
      return false;
    }

    // Check required properties
    if (!Array.isArray(data.nodes) || !Array.isArray(data.links)) {
      return false;
    }

    // Validate nodes
    for (const node of data.nodes) {
      if (!node.id || !node.name || !node.type) {
        return false;
      }
    }

    // Validate links
    for (const link of data.links) {
      if (!link.source || !link.target) {
        return false;
      }
    }

    return true;
  }

  /**
   * Saves user preferences to localStorage
   * @param {Object} preferences - The preferences to save
   * @returns {boolean} True if successful
   */
  savePreferences(preferences) {
    if (!this.isAvailable) {
      return false;
    }

    try {
      const serialized = JSON.stringify(preferences);
      localStorage.setItem(STORAGE_KEYS.PREFERENCES, serialized);
      logger.info('Preferences saved');
      return true;
    } catch (error) {
      logger.error('Failed to save preferences:', error);
      return false;
    }
  }

  /**
   * Loads user preferences from localStorage
   * @returns {Object|null} The loaded preferences or null
   */
  loadPreferences() {
    if (!this.isAvailable) {
      return null;
    }

    try {
      const serialized = localStorage.getItem(STORAGE_KEYS.PREFERENCES);
      
      if (!serialized) {
        return null;
      }

      return JSON.parse(serialized);
    } catch (error) {
      logger.error('Failed to load preferences:', error);
      return null;
    }
  }

  /**
   * Clears all stored data
   * @returns {boolean} True if successful
   */
  clearAll() {
    if (!this.isAvailable) {
      return false;
    }

    try {
      localStorage.removeItem(STORAGE_KEYS.NETWORK_DATA);
      localStorage.removeItem(STORAGE_KEYS.PREFERENCES);
      logger.info('All stored data cleared');
      return true;
    } catch (error) {
      logger.error('Failed to clear stored data:', error);
      return false;
    }
  }

  /**
   * Exports network data as a JSON file
   * @param {Object} data - The data to export
   * @param {string} filename - The filename for the download
   */
  exportToFile(data, filename = 'network-data.json') {
    try {
      const serialized = JSON.stringify(data, null, 2);
      const blob = new Blob([serialized], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.click();
      
      // Clean up
      setTimeout(() => URL.revokeObjectURL(url), 100);
      
      logger.info('Network data exported to file');
    } catch (error) {
      logger.error('Failed to export network data:', error);
      throw error;
    }
  }

  /**
   * Imports network data from a file
   * @param {File} file - The file to import
   * @returns {Promise<Object>} Promise resolving to the imported data
   */
  importFromFile(file) {
    return new Promise((resolve, reject) => {
      if (!file) {
        reject(new Error('No file provided'));
        return;
      }

      if (file.type !== 'application/json') {
        reject(new Error('File must be a JSON file'));
        return;
      }

      const reader = new FileReader();

      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target.result);
          
          if (!this.validateNetworkData(data)) {
            reject(new Error('Invalid network data format'));
            return;
          }

          logger.info('Network data imported from file');
          resolve(data);
        } catch (error) {
          logger.error('Failed to parse imported file:', error);
          reject(new Error('Failed to parse JSON file'));
        }
      };

      reader.onerror = () => {
        logger.error('Failed to read file');
        reject(new Error('Failed to read file'));
      };

      reader.readAsText(file);
    });
  }
}

// Export singleton instance
export const storageManager = new StorageManager();
export default storageManager;
