/**
 * Silent Partners - Main Entry Point
 * A web-based network visualization tool inspired by Mark Lombardi
 */

import '../styles/main.css';
import { logger } from './utils/logger.js';
import { visualizationManager } from './modules/visualization.js';
import { eventHandlers } from './modules/eventHandlers.js';
import { entityManager } from './modules/entities.js';
import { dataLoader } from './modules/dataLoader.js';
import { hide } from './utils/dom.js';

class SilentPartnersApp {
  constructor() {
    this.initialized = false;
  }

  /**
   * Initializes the application
   */
  async init() {
    try {
      logger.info('Initializing Silent Partners application');

      // Initialize visualization
      visualizationManager.initialize();

      // Setup event listeners
      eventHandlers.setupEventListeners();

      // Update entity selectors
      entityManager.updateEntitySelectors();

      // Check URL parameters for auto-loading networks
      this.checkUrlParameters();

      // Initialize toggle button state
      this.initializeToggleButton();

      // Hide loading screen
      this.hideLoadingScreen();

      this.initialized = true;
      logger.info('Silent Partners initialization complete');
    } catch (error) {
      logger.error('Failed to initialize application:', error);
      
      // Still try to hide loading screen
      this.hideLoadingScreen();
      
      // Show error to user
      alert('Failed to initialize application. Please refresh the page.');
    }
  }

  /**
   * Checks URL parameters for auto-loading networks
   */
  checkUrlParameters() {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const networkParam = urlParams.get('network');

      if (networkParam) {
        logger.info(`Auto-loading network from URL: ${networkParam}`);
        
        // Map URL parameter to network name
        const networkMap = {
          '1mdb': 'oneMDB',
          'bcci': 'bcci',
          'epstein': 'epstein'
        };

        const networkName = networkMap[networkParam.toLowerCase()];
        
        if (networkName) {
          // Load the network after a short delay to ensure everything is initialized
          setTimeout(async () => {
            try {
              const data = await dataLoader.loadNetwork(networkName);
              dataLoader.loadNetworkData(data);
            } catch (error) {
              logger.error('Failed to auto-load network:', error);
            }
          }, 500);
        }
      }
    } catch (error) {
      logger.error('Failed to check URL parameters:', error);
    }
  }

  /**
   * Initializes toggle button position
   */
  initializeToggleButton() {
    const toggleButton = document.getElementById('toggle-controls');
    if (toggleButton) {
      // Sidebar starts open, so show X icon
      toggleButton.classList.add('sidebar-open');
      toggleButton.classList.add('active');
    }
  }

  /**
   * Hides the loading screen
   */
  hideLoadingScreen() {
    const loadingScreen = document.getElementById('loading');
    if (loadingScreen) {
      // Add a small delay for smooth transition
      setTimeout(() => {
        hide(loadingScreen);
        logger.debug('Loading screen hidden');
      }, 300);
    }
  }
}

// Initialize the application when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  const app = new SilentPartnersApp();
  app.init();
});

// Export for potential external use
export default SilentPartnersApp;
