/**
 * Silent Partners - Enhanced Main Application
 * A web-based network visualization tool inspired by Mark Lombardi
 * Version 2.5 with AI capabilities
 */

import '../styles/main.css';
import { logger } from './utils/logger.js';
import { visualizationManager } from './modules/visualization.js';
import { eventHandlers } from './modules/eventHandlers.js';
import { entityManager } from './modules/entities.js';
import { relationshipManager } from './relationships.js';
import { dataLoader } from './modules/dataLoader.js';
import { storageManager } from './modules/storage.js';
import { exportManager } from './modules/export.js';
import { layoutManager } from './modules/layouts.js';
import { historyManager } from './modules/history.js';
import { cloudStorageManager } from './modules/cloud.js';
import { visualEnhancementsManager } from './modules/visualEnhancements.js';
import { bulkOperationsManager } from './modules/bulkOperations.js';
import { onboardingManager } from './modules/onboarding.js';
import { annotationsManager } from './modules/annotations.js';
import { aiAssistant } from './modules/aiAssistant.js';
import { hide } from './utils/dom.js';

class SilentPartnersApp {
  constructor() {
    this.initialized = false;
    this.version = '2.5.0';
  }

  /**
   * Initializes the application
   */
  async init() {
    try {
      logger.info(`Initializing Silent Partners v${this.version}`);

      // Initialize core modules
      await this.initializeCoreModules();

      // Initialize enhancement modules
      await this.initializeEnhancementModules();

      // Initialize AI features
      await this.initializeAIFeatures();

      // Set up global event handlers
      this.setupGlobalHandlers();

      // Check URL parameters for auto-loading
      this.checkUrlParameters();

      // Hide loading screen
      this.hideLoadingScreen();

      this.initialized = true;
      logger.info('Silent Partners initialization complete');

    } catch (error) {
      logger.error('Initialization failed:', error);
      this.showError('Failed to initialize application. Please refresh the page.');
    }
  }

  /**
   * Initializes core modules
   */
  async initializeCoreModules() {
    logger.debug('Initializing core modules...');

    // Initialize visualization
    visualizationManager.initialize();

    // Initialize entity and relationship managers
    entityManager.initialize();
    relationshipManager.initialize();

    // Initialize storage
    storageManager.initialize();

    // Initialize event handlers
    eventHandlers.initialize();

    // Initialize data loader
    dataLoader.initialize();

    logger.debug('Core modules initialized');
  }

  /**
   * Initializes enhancement modules
   */
  async initializeEnhancementModules() {
    logger.debug('Initializing enhancement modules...');

    // Export functionality
    exportManager.initialize();

    // Layout algorithms
    layoutManager.initialize();

    // History (undo/redo)
    historyManager.initialize();

    // Visual enhancements
    visualEnhancementsManager.initialize();

    // Bulk operations
    bulkOperationsManager.initialize();

    // Annotations
    annotationsManager.initialize();

    // Onboarding
    onboardingManager.initialize();

    logger.debug('Enhancement modules initialized');
  }

  /**
   * Initializes AI features
   */
  async initializeAIFeatures() {
    logger.debug('Initializing AI features...');

    try {
      // Initialize AI assistant
      await aiAssistant.initialize();

      // Initialize cloud storage (optional)
      try {
        await cloudStorageManager.initialize('firebase', {
          // Firebase config would go here
        });
      } catch (error) {
        logger.warn('Cloud storage not available:', error);
      }

      logger.debug('AI features initialized');
    } catch (error) {
      logger.warn('AI features initialization failed:', error);
      // Continue without AI features
    }
  }

  /**
   * Sets up global event handlers
   */
  setupGlobalHandlers() {
    // Window resize
    window.addEventListener('resize', () => {
      visualizationManager.handleResize();
    });

    // Before unload (warn about unsaved changes)
    window.addEventListener('beforeunload', (e) => {
      const hasUnsavedChanges = this.checkUnsavedChanges();
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = 'You have unsaved changes. Are you sure you want to leave?';
        return e.returnValue;
      }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      // Ctrl+S / Cmd+S to save
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        storageManager.saveToBrowser();
      }
    });

    logger.debug('Global handlers set up');
  }

  /**
   * Checks for unsaved changes
   * @returns {boolean} True if there are unsaved changes
   */
  checkUnsavedChanges() {
    const historyInfo = historyManager.getHistoryInfo();
    const lastSaved = storageManager.get('lastSaved');
    
    // Simple check: if we have history and haven't saved recently
    return historyInfo.total > 1 && !lastSaved;
  }

  /**
   * Checks URL parameters for auto-loading networks
   */
  checkUrlParameters() {
    try {
      const params = new URLSearchParams(window.location.search);
      const networkParam = params.get('network');
      const shareId = params.get('share');

      if (shareId) {
        // Load shared network
        this.loadSharedNetwork(shareId);
      } else if (networkParam) {
        // Load example network
        const networkMap = {
          '1mdb': 'oneMDB',
          'bcci': 'bcci',
          'epstein': 'epstein'
        };

        const networkName = networkMap[networkParam.toLowerCase()];
        
        if (networkName) {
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
   * Loads a shared network
   * @param {string} shareId - Share ID
   */
  async loadSharedNetwork(shareId) {
    try {
      logger.info('Loading shared network:', shareId);

      const network = await cloudStorageManager.loadFromCloud(shareId);
      
      if (network) {
        logger.info('Shared network loaded successfully');
      }
    } catch (error) {
      logger.error('Failed to load shared network:', error);
      this.showError('Failed to load shared network');
    }
  }

  /**
   * Hides the loading screen
   */
  hideLoadingScreen() {
    const loadingScreen = document.getElementById('loading');
    if (loadingScreen) {
      hide(loadingScreen);
    }
  }

  /**
   * Shows an error message
   * @param {string} message - Error message
   */
  showError(message) {
    const errorContainer = document.getElementById('error-container');
    if (errorContainer) {
      errorContainer.textContent = message;
      errorContainer.style.display = 'block';
    } else {
      alert(message);
    }
  }

  /**
   * Gets application info
   * @returns {Object} Application info
   */
  getInfo() {
    return {
      version: this.version,
      initialized: this.initialized,
      modules: {
        visualization: visualizationManager !== null,
        ai: aiAssistant !== null,
        cloud: cloudStorageManager.isConnected,
        export: exportManager !== null,
        layouts: layoutManager !== null,
        history: historyManager !== null
      }
    };
  }
}

// Create and initialize app
const app = new SilentPartnersApp();

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => app.init());
} else {
  app.init();
}

// Export for debugging
window.silentPartners = {
  app,
  version: app.version,
  logger,
  modules: {
    visualization: visualizationManager,
    entity: entityManager,
    relationship: relationshipManager,
    export: exportManager,
    layouts: layoutManager,
    history: historyManager,
    cloud: cloudStorageManager,
    ai: aiAssistant,
    annotations: annotationsManager,
    onboarding: onboardingManager
  }
};

logger.info('Silent Partners loaded');
