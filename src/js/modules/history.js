/**
 * History Module
 * Implements undo/redo functionality with state snapshots
 */

import { logger } from '../utils/logger.js';
import { stateManager } from './state.js';
import { visualizationManager } from './visualization.js';
import { entityManager } from './entities.js';
import { relationshipManager } from './relationships.js';

class HistoryManager {
  constructor() {
    this.history = [];
    this.currentIndex = -1;
    this.maxHistorySize = 50; // Keep last 50 states
    this.isApplyingHistory = false;
  }

  /**
   * Initializes the history manager
   */
  initialize() {
    // Take initial snapshot
    this.takeSnapshot('Initial state');

    // Set up keyboard shortcuts
    this.setupKeyboardShortcuts();

    logger.info('History manager initialized');
  }

  /**
   * Sets up keyboard shortcuts for undo/redo
   */
  setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Ctrl+Z or Cmd+Z for undo
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        this.undo();
      }

      // Ctrl+Shift+Z or Cmd+Shift+Z or Ctrl+Y for redo
      if (((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'z') ||
          ((e.ctrlKey || e.metaKey) && e.key === 'y')) {
        e.preventDefault();
        this.redo();
      }
    });
  }

  /**
   * Takes a snapshot of the current state
   * @param {string} description - Description of the action
   */
  takeSnapshot(description = 'Action') {
    // Don't take snapshot if we're applying history
    if (this.isApplyingHistory) {
      return;
    }

    try {
      const snapshot = {
        description,
        timestamp: Date.now(),
        state: {
          nodes: JSON.parse(JSON.stringify(stateManager.get('nodes'))),
          links: JSON.parse(JSON.stringify(stateManager.get('links'))),
          nextNodeId: stateManager.get('nextNodeId'),
          networkTitle: stateManager.get('networkTitle'),
          networkDescription: stateManager.get('networkDescription'),
          currentLayout: stateManager.get('currentLayout'),
          curvature: stateManager.get('curvature'),
          showDates: stateManager.get('showDates')
        }
      };

      // Remove any history after current index (if we undid and then made a new action)
      if (this.currentIndex < this.history.length - 1) {
        this.history = this.history.slice(0, this.currentIndex + 1);
      }

      // Add new snapshot
      this.history.push(snapshot);
      this.currentIndex++;

      // Limit history size
      if (this.history.length > this.maxHistorySize) {
        this.history.shift();
        this.currentIndex--;
      }

      this.updateUI();

      logger.debug(`Snapshot taken: ${description} (${this.currentIndex + 1}/${this.history.length})`);
    } catch (error) {
      logger.error('Failed to take snapshot:', error);
    }
  }

  /**
   * Undoes the last action
   */
  undo() {
    if (!this.canUndo()) {
      logger.debug('Cannot undo: at beginning of history');
      return;
    }

    try {
      this.currentIndex--;
      this.applySnapshot(this.history[this.currentIndex]);
      
      logger.info(`Undo: ${this.history[this.currentIndex].description}`);
    } catch (error) {
      logger.error('Failed to undo:', error);
      this.currentIndex++; // Revert index change
    }
  }

  /**
   * Redoes the next action
   */
  redo() {
    if (!this.canRedo()) {
      logger.debug('Cannot redo: at end of history');
      return;
    }

    try {
      this.currentIndex++;
      this.applySnapshot(this.history[this.currentIndex]);
      
      logger.info(`Redo: ${this.history[this.currentIndex].description}`);
    } catch (error) {
      logger.error('Failed to redo:', error);
      this.currentIndex--; // Revert index change
    }
  }

  /**
   * Applies a snapshot to restore state
   * @param {Object} snapshot - The snapshot to apply
   */
  applySnapshot(snapshot) {
    this.isApplyingHistory = true;

    try {
      const state = snapshot.state;

      // Restore state
      stateManager.update({
        nodes: JSON.parse(JSON.stringify(state.nodes)),
        links: JSON.parse(JSON.stringify(state.links)),
        nextNodeId: state.nextNodeId,
        networkTitle: state.networkTitle,
        networkDescription: state.networkDescription,
        currentLayout: state.currentLayout,
        curvature: state.curvature,
        showDates: state.showDates
      });

      // Update UI elements
      const titleInput = document.getElementById('network-title');
      const descInput = document.getElementById('network-description');
      const curvatureSlider = document.getElementById('curvature-slider');
      const curvatureValue = document.getElementById('curvature-value');
      const showDatesCheckbox = document.getElementById('show-dates');
      const layoutSelect = document.getElementById('layout-select');

      if (titleInput) titleInput.value = state.networkTitle || '';
      if (descInput) descInput.value = state.networkDescription || '';
      if (curvatureSlider) curvatureSlider.value = state.curvature;
      if (curvatureValue) curvatureValue.textContent = state.curvature.toFixed(1);
      if (showDatesCheckbox) showDatesCheckbox.checked = state.showDates;
      if (layoutSelect) layoutSelect.value = state.currentLayout;

      // Update visualization
      visualizationManager.update();

      // Update entity and relationship lists
      entityManager.updateEntitySelectors();
      entityManager.updateEntityList();
      relationshipManager.updateRelationshipList();

      this.updateUI();

    } finally {
      this.isApplyingHistory = false;
    }
  }

  /**
   * Checks if undo is available
   * @returns {boolean} True if can undo
   */
  canUndo() {
    return this.currentIndex > 0;
  }

  /**
   * Checks if redo is available
   * @returns {boolean} True if can redo
   */
  canRedo() {
    return this.currentIndex < this.history.length - 1;
  }

  /**
   * Gets the current history position
   * @returns {Object} Current position info
   */
  getHistoryInfo() {
    return {
      current: this.currentIndex + 1,
      total: this.history.length,
      canUndo: this.canUndo(),
      canRedo: this.canRedo(),
      currentDescription: this.history[this.currentIndex]?.description || ''
    };
  }

  /**
   * Updates UI to reflect undo/redo availability
   */
  updateUI() {
    // Update undo button
    const undoButton = document.getElementById('undo-button');
    if (undoButton) {
      undoButton.disabled = !this.canUndo();
      undoButton.title = this.canUndo() 
        ? `Undo: ${this.history[this.currentIndex - 1]?.description}` 
        : 'Nothing to undo';
    }

    // Update redo button
    const redoButton = document.getElementById('redo-button');
    if (redoButton) {
      redoButton.disabled = !this.canRedo();
      redoButton.title = this.canRedo() 
        ? `Redo: ${this.history[this.currentIndex + 1]?.description}` 
        : 'Nothing to redo';
    }

    // Update history indicator
    const historyIndicator = document.getElementById('history-indicator');
    if (historyIndicator) {
      historyIndicator.textContent = `${this.currentIndex + 1}/${this.history.length}`;
    }
  }

  /**
   * Clears all history
   */
  clearHistory() {
    this.history = [];
    this.currentIndex = -1;
    this.takeSnapshot('Initial state');
    logger.info('History cleared');
  }

  /**
   * Gets the full history for debugging
   * @returns {Array} The history array
   */
  getHistory() {
    return this.history.map((snapshot, index) => ({
      index,
      description: snapshot.description,
      timestamp: new Date(snapshot.timestamp).toLocaleString(),
      isCurrent: index === this.currentIndex
    }));
  }
}

// Export singleton instance
export const historyManager = new HistoryManager();
export default historyManager;
