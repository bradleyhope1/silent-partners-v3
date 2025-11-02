/**
 * Silent Partners v3.0 - Main Entry Point
 * Enhanced with themes, analytics, shareability, and AI features
 */

import '../styles/main.css';
import '../styles/themes.css';
import '../styles/analytics.css';

import { logger } from './utils/logger.js';
import { visualizationManager } from './modules/visualization.js';
import { eventHandlers } from './modules/eventHandlers.js';
import { entityManager } from './modules/entities.js';
import { relationshipManager } from './modules/relationships.js';
import { dataLoader } from './modules/dataLoader.js';
import { historyManager } from './modules/history.js';
import { stateManager } from './modules/state.js';
import { hide, show } from './utils/dom.js';

// v3.0 New modules
import { themeManager } from './modules/themes.js';
import { graphDataManager } from './modules/graphData.js';
import { shareabilityManager } from './modules/shareability.js';
import { analyticsManager } from './modules/analytics.js';
import { visualEnhancementsManager } from './modules/visualEnhancements.js';
import { bulkOperationsManager } from './modules/bulkOperations.js';
import { onboardingManager } from './modules/onboarding.js';
import { aiConfig } from './modules/aiConfig.js';

class SilentPartnersApp {
  constructor() {
    this.initialized = false;
    this.version = '3.0.0';
  }

  /**
   * Initializes the application
   */
  async init() {
    try {
      logger.info(`Initializing Silent Partners v${this.version}`);

      // Show loading screen
      this.showLoadingScreen('Initializing...');

      // Initialize core modules
      await this.initializeCore();

      // Initialize v3.0 enhancements
      await this.initializeEnhancements();

      // Setup event listeners
      this.setupEventListeners();

      // Check URL parameters
      this.checkUrlParameters();

      // Initialize UI state
      this.initializeUI();

      // Check for first-time user
      this.checkFirstTimeUser();

      // Hide loading screen
      this.hideLoadingScreen();

      this.initialized = true;
      logger.info('Silent Partners v3.0 initialization complete');

      // Show welcome message
      this.showWelcomeMessage();

    } catch (error) {
      logger.error('Failed to initialize application:', error);
      this.hideLoadingScreen();
      alert('Failed to initialize application. Please refresh the page.');
    }
  }

  /**
   * Initializes core modules
   */
  async initializeCore() {
    logger.info('Initializing core modules...');

    // Initialize state manager
    stateManager.initialize();

    // Initialize visualization
    visualizationManager.initialize();

    // Initialize entity manager
    entityManager.initialize();

    // Initialize relationship manager
    relationshipManager.initialize();

    // Initialize history manager
    historyManager.initialize();

    // Initialize data loader
    await dataLoader.initialize();

    logger.info('Core modules initialized');
  }

  /**
   * Initializes v3.0 enhancement modules
   */
  async initializeEnhancements() {
    logger.info('Initializing v3.0 enhancements...');

    // Initialize theme system
    themeManager.initialize();

    // Initialize graph data manager
    graphDataManager.initialize();

    // Initialize analytics
    analyticsManager.initialize();

    // Initialize shareability features
    shareabilityManager.initialize();

    // Initialize visual enhancements
    visualEnhancementsManager.initialize();

    // Initialize bulk operations
    bulkOperationsManager.initialize();

    // Initialize onboarding
    onboardingManager.initialize();

    // Check AI availability
    if (aiConfig.isAvailable()) {
      logger.info('AI features available');
      this.showAIStatus(true);
    } else {
      logger.warn('AI features not available (no API key)');
      this.showAIStatus(false);
    }

    logger.info('v3.0 enhancements initialized');
  }

  /**
   * Sets up event listeners
   */
  setupEventListeners() {
    logger.info('Setting up event listeners...');

    // Core event handlers
    eventHandlers.setupEventListeners();

    // Theme selector
    const themeSelect = document.getElementById('theme-select');
    if (themeSelect) {
      themeSelect.addEventListener('change', (e) => {
        themeManager.applyTheme(e.target.value);
      });
    }

    // Theme customization button
    const customizeBtn = document.getElementById('customize-theme');
    if (customizeBtn) {
      customizeBtn.addEventListener('click', () => {
        themeManager.showCustomizer();
      });
    }

    // Layout selector
    const layoutSelect = document.getElementById('layout-select');
    if (layoutSelect) {
      layoutSelect.addEventListener('change', (e) => {
        visualizationManager.setLayout(e.target.value);
      });
    }

    // Undo/Redo buttons
    const undoBtn = document.getElementById('undo');
    const redoBtn = document.getElementById('redo');
    
    if (undoBtn) {
      undoBtn.addEventListener('click', () => historyManager.undo());
    }
    
    if (redoBtn) {
      redoBtn.addEventListener('click', () => historyManager.redo());
    }

    // Analytics button
    const analyticsBtn = document.getElementById('show-analytics');
    if (analyticsBtn) {
      analyticsBtn.addEventListener('click', () => {
        analyticsManager.showDashboard();
      });
    }

    // Share button
    const shareBtn = document.getElementById('share-network');
    if (shareBtn) {
      shareBtn.addEventListener('click', () => {
        shareabilityManager.showShareModal();
      });
    }

    // Presentation mode button
    const presentationBtn = document.getElementById('presentation-mode');
    if (presentationBtn) {
      presentationBtn.addEventListener('click', () => {
        shareabilityManager.enterPresentationMode();
      });
    }

    // Help button
    const helpBtn = document.getElementById('help');
    if (helpBtn) {
      helpBtn.addEventListener('click', () => {
        onboardingManager.showHelp();
      });
    }

    // Export buttons
    this.setupExportButtons();

    // Keyboard shortcuts
    this.setupKeyboardShortcuts();

    logger.info('Event listeners set up');
  }

  /**
   * Sets up export button event listeners
   */
  setupExportButtons() {
    const exportButtons = {
      'export-graphml': () => graphDataManager.exportGraphML(),
      'export-gexf': () => graphDataManager.exportGEXF(),
      'export-cytoscape': () => graphDataManager.exportCytoscape(),
      'export-neo4j': () => graphDataManager.exportNeo4j(),
      'export-networkx': () => graphDataManager.exportNetworkX(),
      'export-adjacency-matrix': () => graphDataManager.exportAdjacencyMatrix(),
      'export-edge-list': () => graphDataManager.exportEdgeList(),
      'export-csv-entities': () => bulkOperationsManager.exportEntitiesCSV(),
      'export-csv-relationships': () => bulkOperationsManager.exportRelationshipsCSV(),
      'import-csv-entities': () => bulkOperationsManager.importEntitiesCSV(),
      'import-csv-relationships': () => bulkOperationsManager.importRelationshipsCSV()
    };

    for (const [id, handler] of Object.entries(exportButtons)) {
      const btn = document.getElementById(id);
      if (btn) {
        btn.addEventListener('click', handler);
      }
    }
  }

  /**
   * Sets up keyboard shortcuts
   */
  setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Ctrl+Z - Undo
      if (e.ctrlKey && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        historyManager.undo();
      }

      // Ctrl+Y or Ctrl+Shift+Z - Redo
      if ((e.ctrlKey && e.key === 'y') || (e.ctrlKey && e.shiftKey && e.key === 'z')) {
        e.preventDefault();
        historyManager.redo();
      }

      // Ctrl+S - Save
      if (e.ctrlKey && e.key === 's') {
        e.preventDefault();
        dataLoader.saveToLocalStorage();
      }

      // Ctrl+F - Search
      if (e.ctrlKey && e.key === 'f') {
        e.preventDefault();
        const searchInput = document.getElementById('search-entities');
        if (searchInput) searchInput.focus();
      }

      // ? - Show help
      if (e.key === '?' && !e.ctrlKey && !e.shiftKey) {
        e.preventDefault();
        onboardingManager.showHelp();
      }

      // ESC - Exit presentation mode
      if (e.key === 'Escape') {
        shareabilityManager.exitPresentationMode();
      }
    });
  }

  /**
   * Checks URL parameters for auto-loading
   */
  checkUrlParameters() {
    const params = new URLSearchParams(window.location.search);
    
    // Load network from URL parameter
    const networkId = params.get('network');
    if (networkId) {
      dataLoader.loadNetworkFromId(networkId);
    }

    // Load example network
    const example = params.get('example');
    if (example) {
      dataLoader.loadExampleNetwork(example);
    }

    // Apply theme from URL
    const theme = params.get('theme');
    if (theme) {
      themeManager.applyTheme(theme);
    }
  }

  /**
   * Initializes UI state
   */
  initializeUI() {
    // Update entity selectors
    entityManager.updateEntitySelectors();

    // Update undo/redo button states
    this.updateHistoryButtons();

    // Subscribe to state changes
    stateManager.subscribe('nodes', () => {
      this.updateHistoryButtons();
      entityManager.updateEntitySelectors();
    });

    stateManager.subscribe('links', () => {
      this.updateHistoryButtons();
    });
  }

  /**
   * Updates undo/redo button states
   */
  updateHistoryButtons() {
    const undoBtn = document.getElementById('undo');
    const redoBtn = document.getElementById('redo');

    if (undoBtn) {
      undoBtn.disabled = !historyManager.canUndo();
    }

    if (redoBtn) {
      redoBtn.disabled = !historyManager.canRedo();
    }
  }

  /**
   * Checks if this is a first-time user
   */
  checkFirstTimeUser() {
    const hasVisited = localStorage.getItem('sp_has_visited');
    
    if (!hasVisited) {
      // Show tutorial after a short delay
      setTimeout(() => {
        onboardingManager.startTutorial();
      }, 1000);

      localStorage.setItem('sp_has_visited', 'true');
    }
  }

  /**
   * Shows AI availability status
   */
  showAIStatus(available) {
    const aiButtons = document.querySelectorAll('[data-requires-ai]');
    aiButtons.forEach(btn => {
      if (available) {
        btn.disabled = false;
        btn.title = 'AI features enabled';
      } else {
        btn.disabled = true;
        btn.title = 'AI features require API key';
      }
    });
  }

  /**
   * Shows loading screen
   */
  showLoadingScreen(message = 'Loading...') {
    const loading = document.getElementById('loading');
    if (loading) {
      const text = loading.querySelector('p');
      if (text) text.textContent = message;
      loading.hidden = false;
    }
  }

  /**
   * Hides loading screen
   */
  hideLoadingScreen() {
    const loading = document.getElementById('loading');
    if (loading) {
      loading.hidden = true;
    }
  }

  /**
   * Shows welcome message
   */
  showWelcomeMessage() {
    const statusText = document.getElementById('status-text');
    if (statusText) {
      statusText.textContent = 'Silent Partners v3.0 - Ready';
    }

    logger.info('Welcome to Silent Partners v3.0!');
    logger.info('Features: Themes, Analytics, AI, Shareability, Advanced Export');
  }
}

// Initialize application when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    const app = new SilentPartnersApp();
    app.init();
  });
} else {
  const app = new SilentPartnersApp();
  app.init();
}

// Export for debugging
window.SilentPartnersApp = SilentPartnersApp;
