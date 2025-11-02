/**
 * State Management Module
 * Centralized state management with change notifications
 */

import { logger } from '../utils/logger.js';
import { LAYOUT_CONSTANTS } from '../utils/constants.js';

class StateManager {
  constructor() {
    this.initialized = false;
    this.state = {
      nodes: [],
      links: [],
      simulation: null,
      svg: null,
      g: null,
      linkGroup: null,
      nodeGroup: null,
      labelGroup: null,
      dateGroup: null,
      zoom: null,
      nextNodeId: 1,
      currentLayout: 'force',
      curvature: LAYOUT_CONSTANTS.DEFAULT_CURVATURE,
      selectedFormat: 'print',
      showDates: false,
      networkTitle: '',
      networkDescription: ''
    };
    
    this.listeners = new Map();
  }

  /**
   * Initialize the state manager
   */
  initialize() {
    if (this.initialized) return;
    logger.info('State manager initialized');
    this.initialized = true;
  }

  /**
   * Gets the current state
   * @returns {Object} The current state
   */
  getState() {
    return { ...this.state };
  }

  /**
   * Gets a specific state property
   * @param {string} key - The property key
   * @returns {*} The property value
   */
  get(key) {
    return this.state[key];
  }

  /**
   * Sets a state property and notifies listeners
   * @param {string} key - The property key
   * @param {*} value - The new value
   */
  set(key, value) {
    const oldValue = this.state[key];
    this.state[key] = value;
    
    logger.debug(`State changed: ${key}`, { oldValue, newValue: value });
    
    this.notify(key, value, oldValue);
  }

  /**
   * Updates multiple state properties at once
   * @param {Object} updates - Object with key-value pairs to update
   */
  update(updates) {
    Object.entries(updates).forEach(([key, value]) => {
      this.set(key, value);
    });
  }

  /**
   * Subscribes to state changes
   * @param {string} key - The property key to watch (or '*' for all changes)
   * @param {Function} callback - The callback function
   * @returns {Function} Unsubscribe function
   */
  subscribe(key, callback) {
    if (!this.listeners.has(key)) {
      this.listeners.set(key, new Set());
    }
    
    this.listeners.get(key).add(callback);
    
    // Return unsubscribe function
    return () => {
      const listeners = this.listeners.get(key);
      if (listeners) {
        listeners.delete(callback);
      }
    };
  }

  /**
   * Notifies listeners of state changes
   * @param {string} key - The changed property key
   * @param {*} newValue - The new value
   * @param {*} oldValue - The old value
   */
  notify(key, newValue, oldValue) {
    // Notify specific listeners
    const specificListeners = this.listeners.get(key);
    if (specificListeners) {
      specificListeners.forEach(callback => {
        try {
          callback(newValue, oldValue);
        } catch (error) {
          logger.error(`Error in state listener for "${key}":`, error);
        }
      });
    }
    
    // Notify wildcard listeners
    const wildcardListeners = this.listeners.get('*');
    if (wildcardListeners) {
      wildcardListeners.forEach(callback => {
        try {
          callback(key, newValue, oldValue);
        } catch (error) {
          logger.error('Error in wildcard state listener:', error);
        }
      });
    }
  }

  /**
   * Adds a node to the state
   * @param {Object} node - The node to add
   */
  addNode(node) {
    this.state.nodes.push(node);
    this.notify('nodes', this.state.nodes, this.state.nodes);
  }

  /**
   * Removes a node from the state
   * @param {string} nodeId - The node ID to remove
   */
  removeNode(nodeId) {
    this.state.nodes = this.state.nodes.filter(node => node.id !== nodeId);
    this.state.links = this.state.links.filter(link => 
      link.source.id !== nodeId && link.target.id !== nodeId
    );
    this.notify('nodes', this.state.nodes, this.state.nodes);
    this.notify('links', this.state.links, this.state.links);
  }

  /**
   * Adds a link to the state
   * @param {Object} link - The link to add
   */
  addLink(link) {
    this.state.links.push(link);
    this.notify('links', this.state.links, this.state.links);
  }

  /**
   * Removes a link from the state
   * @param {number} index - The link index to remove
   */
  removeLink(index) {
    this.state.links.splice(index, 1);
    this.notify('links', this.state.links, this.state.links);
  }

  /**
   * Clears all nodes and links
   */
  clearNetwork() {
    this.state.nodes = [];
    this.state.links = [];
    this.state.nextNodeId = 1;
    this.notify('nodes', this.state.nodes, []);
    this.notify('links', this.state.links, []);
  }

  /**
   * Gets the next node ID and increments the counter
   * @returns {string} The next node ID
   */
  getNextNodeId() {
    const id = `node_${this.state.nextNodeId}`;
    this.state.nextNodeId++;
    return id;
  }
}

// Export singleton instance
export const stateManager = new StateManager();
export default stateManager;
