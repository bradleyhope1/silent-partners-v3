/**
 * Event Handlers Module
 * Centralizes all event handler setup and management
 */

import { logger } from '../utils/logger.js';
import { getElement, addListener, toggleClass, show, hide } from '../utils/dom.js';
import { entityManager } from './entities.js';
import { relationshipManager } from './relationships.js';
import { stateManager } from './state.js';
import { visualizationManager } from './visualization.js';
import { storageManager } from './storage.js';
import { dataLoader } from './dataLoader.js';
import { NETWORK_EXAMPLES } from '../utils/constants.js';

class EventHandlers {
  /**
   * Sets up all event listeners
   */
  setupEventListeners() {
    try {
      logger.info('Setting up event listeners');

      this.setupFormHandlers();
      this.setupLayoutHandlers();
      this.setupExampleNetworkHandlers();
      this.setupStorageHandlers();
      this.setupUIHandlers();
      this.setupImportanceSlider();

      logger.info('Event listeners setup complete');
    } catch (error) {
      logger.error('Failed to setup event listeners:', error);
    }
  }

  /**
   * Sets up form handlers
   */
  setupFormHandlers() {
    // Entity form
    const entityForm = getElement('entity-form');
    if (entityForm) {
      addListener(entityForm, 'submit', (e) => entityManager.handleFormSubmit(e));
    }

    // Relationship form
    const relationshipForm = getElement('relationship-form');
    if (relationshipForm) {
      addListener(relationshipForm, 'submit', (e) => relationshipManager.handleFormSubmit(e));
    }
  }

  /**
   * Sets up layout control handlers
   */
  setupLayoutHandlers() {
    // Layout select
    const layoutSelect = getElement('layout-select');
    if (layoutSelect) {
      addListener(layoutSelect, 'change', (e) => {
        this.handleLayoutChange(e.target.value);
      });
    }

    // Curvature slider
    const curvatureSlider = getElement('curvature-slider');
    if (curvatureSlider) {
      const currentCurvature = stateManager.get('curvature');
      curvatureSlider.value = currentCurvature;
      
      const curvatureValue = getElement('curvature-value');
      if (curvatureValue) {
        curvatureValue.textContent = currentCurvature.toFixed(1);
      }

      addListener(curvatureSlider, 'input', (e) => {
        const value = parseFloat(e.target.value);
        stateManager.set('curvature', value);
        
        if (curvatureValue) {
          curvatureValue.textContent = value.toFixed(1);
        }
        
        visualizationManager.update();
      });
    }

    // Show dates checkbox
    const showDates = getElement('show-dates');
    if (showDates) {
      addListener(showDates, 'change', (e) => {
        stateManager.set('showDates', e.target.checked);
        visualizationManager.update();
      });
    }

    // Regenerate layout button
    const regenerateBtn = getElement('regenerate-layout');
    if (regenerateBtn) {
      addListener(regenerateBtn, 'click', () => {
        this.handleRegenerateLayout();
      });
    }
  }

  /**
   * Sets up example network handlers
   */
  setupExampleNetworkHandlers() {
    Object.entries(NETWORK_EXAMPLES).forEach(([buttonId, networkName]) => {
      const button = getElement(`load-${buttonId}`);
      if (button) {
        addListener(button, 'click', async () => {
          try {
            const data = await dataLoader.loadNetwork(networkName);
            dataLoader.loadNetworkData(data);
          } catch (error) {
            alert(`Failed to load ${buttonId} network: ${error.message}`);
          }
        });
      }
    });
  }

  /**
   * Sets up storage handlers
   */
  setupStorageHandlers() {
    // Save to browser
    const saveBrowser = getElement('save-browser');
    if (saveBrowser) {
      addListener(saveBrowser, 'click', () => {
        this.handleSaveToBrowser();
      });
    }

    // Load from browser
    const loadBrowser = getElement('load-browser');
    if (loadBrowser) {
      addListener(loadBrowser, 'click', () => {
        this.handleLoadFromBrowser();
      });
    }

    // Export data
    const exportData = getElement('export-data');
    if (exportData) {
      addListener(exportData, 'click', () => {
        this.handleExportData();
      });
    }

    // Import data
    const importData = getElement('import-data');
    if (importData) {
      addListener(importData, 'click', () => {
        const fileInput = getElement('import-file-input');
        if (fileInput) fileInput.click();
      });
    }

    // Import file input
    const importFileInput = getElement('import-file-input');
    if (importFileInput) {
      addListener(importFileInput, 'change', (e) => {
        this.handleFileImport(e);
      });
    }

    // Clear network
    const clearNetwork = getElement('clear-network');
    if (clearNetwork) {
      addListener(clearNetwork, 'click', () => {
        this.handleClearNetwork();
      });
    }
  }

  /**
   * Sets up UI handlers (toggle, info panel, etc.)
   */
  setupUIHandlers() {
    // Toggle controls
    const toggleControls = getElement('toggle-controls');
    const controls = getElement('controls');
    
    if (toggleControls && controls) {
      addListener(toggleControls, 'click', () => {
        toggleClass(controls, 'minimized');
        toggleClass(toggleControls, 'active');
        toggleClass(toggleControls, 'sidebar-open');
      });
    }

    // Info panel
    const infoToggle = getElement('info-toggle');
    const infoPanel = getElement('info-panel');
    const infoClose = getElement('info-close');

    if (infoToggle && infoPanel) {
      addListener(infoToggle, 'click', () => {
        const isHidden = infoPanel.getAttribute('aria-hidden') === 'true';
        infoPanel.setAttribute('aria-hidden', !isHidden);
        infoToggle.setAttribute('aria-expanded', isHidden);
        toggleClass(infoPanel, 'active');
      });
    }

    if (infoClose && infoPanel) {
      addListener(infoClose, 'click', () => {
        infoPanel.setAttribute('aria-hidden', 'true');
        if (infoToggle) infoToggle.setAttribute('aria-expanded', 'false');
        toggleClass(infoPanel, 'active');
      });
    }

    // Support dropdown
    const supportToggle = getElement('support-toggle');
    const supportOptions = getElement('support-options');

    if (supportToggle && supportOptions) {
      addListener(supportToggle, 'click', (e) => {
        e.stopPropagation();
        const isExpanded = supportToggle.getAttribute('aria-expanded') === 'true';
        supportToggle.setAttribute('aria-expanded', !isExpanded);
        toggleClass(supportOptions, 'show');
      });
    }

    // Close dropdowns when clicking outside
    addListener(document, 'click', (e) => {
      if (infoPanel && infoToggle && 
          !infoPanel.contains(e.target) && 
          !infoToggle.contains(e.target)) {
        infoPanel.setAttribute('aria-hidden', 'true');
        infoToggle.setAttribute('aria-expanded', 'false');
        toggleClass(infoPanel, 'active');
      }

      if (supportOptions && supportToggle &&
          !supportOptions.contains(e.target) &&
          !supportToggle.contains(e.target)) {
        supportToggle.setAttribute('aria-expanded', 'false');
        toggleClass(supportOptions, 'show');
      }
    });
  }

  /**
   * Sets up importance slider value display
   */
  setupImportanceSlider() {
    const importanceSlider = getElement('entity-importance');
    const importanceValue = getElement('importance-value');

    if (importanceSlider && importanceValue) {
      addListener(importanceSlider, 'input', (e) => {
        importanceValue.textContent = parseFloat(e.target.value).toFixed(1);
        importanceSlider.setAttribute('aria-valuenow', e.target.value);
      });
    }
  }

  /**
   * Handles layout change
   */
  handleLayoutChange(layoutType) {
    try {
      stateManager.set('currentLayout', layoutType);
      // Layout change logic would go here
      logger.info(`Layout changed to: ${layoutType}`);
    } catch (error) {
      logger.error('Failed to change layout:', error);
      alert('Failed to change layout');
    }
  }

  /**
   * Handles regenerate layout
   */
  handleRegenerateLayout() {
    try {
      const nodes = stateManager.get('nodes');
      nodes.forEach(node => {
        node.fx = null;
        node.fy = null;
      });

      const simulation = stateManager.get('simulation');
      if (simulation) {
        simulation.alpha(1).restart();
      }

      logger.info('Layout regenerated');
    } catch (error) {
      logger.error('Failed to regenerate layout:', error);
    }
  }

  /**
   * Handles save to browser
   */
  handleSaveToBrowser() {
    try {
      const nodes = stateManager.get('nodes');
      const links = stateManager.get('links');
      const networkTitle = stateManager.get('networkTitle');
      const networkDescription = stateManager.get('networkDescription');

      const data = {
        title: networkTitle,
        description: networkDescription,
        nodes,
        links
      };

      if (storageManager.saveNetworkData(data)) {
        alert('Network saved to browser storage');
      } else {
        alert('Failed to save network');
      }
    } catch (error) {
      logger.error('Failed to save to browser:', error);
      alert('Failed to save network');
    }
  }

  /**
   * Handles load from browser
   */
  handleLoadFromBrowser() {
    try {
      const data = storageManager.loadNetworkData();
      
      if (!data) {
        alert('No saved network found');
        return;
      }

      dataLoader.loadNetworkData(data);
      alert('Network loaded from browser storage');
    } catch (error) {
      logger.error('Failed to load from browser:', error);
      alert('Failed to load network');
    }
  }

  /**
   * Handles export data
   */
  handleExportData() {
    try {
      const nodes = stateManager.get('nodes');
      const links = stateManager.get('links');
      const networkTitle = stateManager.get('networkTitle');
      const networkDescription = stateManager.get('networkDescription');

      const data = {
        title: networkTitle,
        description: networkDescription,
        nodes,
        links
      };

      const filename = `${networkTitle || 'network'}-${Date.now()}.json`;
      storageManager.exportToFile(data, filename);
    } catch (error) {
      logger.error('Failed to export data:', error);
      alert('Failed to export network data');
    }
  }

  /**
   * Handles file import
   */
  async handleFileImport(event) {
    try {
      const file = event.target.files[0];
      if (!file) return;

      const data = await storageManager.importFromFile(file);
      dataLoader.loadNetworkData(data);
      alert('Network imported successfully');

      // Clear the file input
      event.target.value = '';
    } catch (error) {
      logger.error('Failed to import file:', error);
      alert(`Failed to import network: ${error.message}`);
    }
  }

  /**
   * Handles clear network
   */
  handleClearNetwork() {
    if (!confirm('Are you sure you want to clear the current network?')) {
      return;
    }

    try {
      stateManager.clearNetwork();
      
      const titleInput = getElement('network-title');
      const descInput = getElement('network-description');
      
      if (titleInput) titleInput.value = '';
      if (descInput) descInput.value = '';

      stateManager.update({
        networkTitle: '',
        networkDescription: ''
      });

      visualizationManager.update();
      entityManager.updateEntitySelectors();
      entityManager.updateEntityList();
      relationshipManager.updateRelationshipList();

      logger.info('Network cleared');
    } catch (error) {
      logger.error('Failed to clear network:', error);
      alert('Failed to clear network');
    }
  }
}

// Export singleton instance
export const eventHandlers = new EventHandlers();
export default eventHandlers;
