/**
 * Silent Partners v3.0 - Debug Version with Enhanced Logging
 */

console.log('[INIT] Starting Silent Partners v3.0...');

import '../styles/main.css';
import '../styles/themes.css';
import '../styles/analytics.css';

console.log('[INIT] CSS imported');

import { logger } from './utils/logger.js';

console.log('[INIT] Logger imported');

class SilentPartnersApp {
  constructor() {
    console.log('[APP] Constructor called');
    this.initialized = false;
    this.version = '3.0.0';
  }

  async init() {
    try {
      console.log('[APP] Init started');
      logger.info(`Initializing Silent Partners v${this.version}`);

      // Show loading
      this.showLoadingScreen('Initializing...');
      console.log('[APP] Loading screen shown');

      // Import modules dynamically with error handling
      console.log('[APP] Importing core modules...');
      
      const { stateManager } = await import('./modules/state.js').catch(e => {
        console.error('[ERROR] Failed to import state.js:', e);
        throw e;
      });
      console.log('[APP] State manager imported');

      const { visualizationManager } = await import('./modules/visualization.js').catch(e => {
        console.error('[ERROR] Failed to import visualization.js:', e);
        throw e;
      });
      console.log('[APP] Visualization manager imported');

      const { entityManager } = await import('./modules/entities.js').catch(e => {
        console.error('[ERROR] Failed to import entities.js:', e);
        throw e;
      });
      console.log('[APP] Entity manager imported');

      const { relationshipManager } = await import('./modules/relationships.js').catch(e => {
        console.error('[ERROR] Failed to import relationships.js:', e);
        throw e;
      });
      console.log('[APP] Relationship manager imported');

      const { historyManager } = await import('./modules/history.js').catch(e => {
        console.error('[ERROR] Failed to import history.js:', e);
        throw e;
      });
      console.log('[APP] History manager imported');

      const { eventHandlers } = await import('./modules/eventHandlers.js').catch(e => {
        console.error('[ERROR] Failed to import eventHandlers.js:', e);
        throw e;
      });
      console.log('[APP] Event handlers imported');

      // Initialize core
      console.log('[APP] Initializing core modules...');
      stateManager.initialize();
      console.log('[APP] State initialized');
      
      visualizationManager.initialize();
      console.log('[APP] Visualization initialized');
      
      entityManager.initialize();
      console.log('[APP] Entities initialized');
      
      relationshipManager.initialize();
      console.log('[APP] Relationships initialized');
      
      historyManager.initialize();
      console.log('[APP] History initialized');

      // Setup events
      console.log('[APP] Setting up event handlers...');
      eventHandlers.setupEventListeners();
      console.log('[APP] Event handlers set up');

      // Hide loading
      this.hideLoadingScreen();
      console.log('[APP] Loading screen hidden');

      this.initialized = true;
      console.log('[APP] ✅ Initialization complete!');
      logger.info('Silent Partners v3.0 ready');

      // Update status
      const statusText = document.getElementById('status-text');
      if (statusText) {
        statusText.textContent = 'Silent Partners v3.0 - Ready';
      }

    } catch (error) {
      console.error('[APP] ❌ Initialization failed:', error);
      console.error('[APP] Error stack:', error.stack);
      logger.error('Failed to initialize:', error);
      
      this.hideLoadingScreen();
      
      // Show error to user
      alert(`Failed to initialize Silent Partners v3.0\n\nError: ${error.message}\n\nCheck console for details.`);
    }
  }

  showLoadingScreen(message = 'Loading...') {
    const loading = document.getElementById('loading');
    if (loading) {
      const text = loading.querySelector('p');
      if (text) text.textContent = message;
      loading.hidden = false;
    }
  }

  hideLoadingScreen() {
    const loading = document.getElementById('loading');
    if (loading) {
      loading.hidden = true;
    }
  }
}

// Initialize when DOM is ready
console.log('[INIT] Setting up DOM ready listener...');

if (document.readyState === 'loading') {
  console.log('[INIT] DOM still loading, adding event listener');
  document.addEventListener('DOMContentLoaded', () => {
    console.log('[INIT] DOM loaded, creating app');
    const app = new SilentPartnersApp();
    app.init();
  });
} else {
  console.log('[INIT] DOM already loaded, creating app immediately');
  const app = new SilentPartnersApp();
  app.init();
}

console.log('[INIT] Main script executed');
