/**
 * Data Loader Module
 * Handles lazy loading of example network data
 */

import { logger } from '../utils/logger.js';
import { stateManager } from './state.js';
import { visualizationManager } from './visualization.js';

class DataLoader {
  constructor() {
    this.loadedNetworks = new Map();
  }

  /**
   * Loads a network dataset
   * @param {string} networkName - The network name to load
   * @returns {Promise<Object>} The loaded network data
   */
  async loadNetwork(networkName) {
    try {
      // Check if already loaded
      if (this.loadedNetworks.has(networkName)) {
        logger.debug(`Using cached data for ${networkName}`);
        return this.loadedNetworks.get(networkName);
      }

      logger.info(`Loading network data: ${networkName}`);

      // Load the network data
      const data = await this.fetchNetworkData(networkName);

      // Cache it
      this.loadedNetworks.set(networkName, data);

      return data;
    } catch (error) {
      logger.error(`Failed to load network ${networkName}:`, error);
      throw error;
    }
  }

  /**
   * Fetches network data from JSON file
   * @param {string} networkName - The network name
   * @returns {Promise<Object>} The network data
   */
  async fetchNetworkData(networkName) {
    try {
      // In a real implementation, this would fetch from separate JSON files
      // For now, we'll use the embedded examples
      const response = await fetch('../src/data/examples.json');
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const allData = await response.json();
      
      if (!allData[networkName]) {
        throw new Error(`Network "${networkName}" not found`);
      }

      return allData[networkName];
    } catch (error) {
      logger.error('Failed to fetch network data:', error);
      throw error;
    }
  }

  /**
   * Loads network data into the application
   * @param {Object} networkData - The network data to load
   */
  loadNetworkData(networkData) {
    try {
      if (!networkData || !networkData.nodes || !networkData.links) {
        throw new Error('Invalid network data format');
      }

      logger.info('Loading network data into application');

      // Clear current network
      stateManager.clearNetwork();

      // Update title and description
      if (networkData.title) {
        const titleInput = document.getElementById('network-title');
        if (titleInput) titleInput.value = networkData.title;
        stateManager.set('networkTitle', networkData.title);
      }

      if (networkData.description) {
        const descInput = document.getElementById('network-description');
        if (descInput) descInput.value = networkData.description;
        stateManager.set('networkDescription', networkData.description);
      }

      // Add nodes
      networkData.nodes.forEach(nodeData => {
        const node = {
          id: nodeData.id,
          name: nodeData.name,
          type: nodeData.type || 'person',
          importance: nodeData.importance || 0.5
        };

        if (nodeData.date) {
          node.date = nodeData.date;
        }

        stateManager.addNode(node);
      });

      // Update next node ID to avoid conflicts
      const maxId = Math.max(...networkData.nodes.map(n => {
        const match = n.id.match(/\d+/);
        return match ? parseInt(match[0]) : 0;
      }));
      stateManager.set('nextNodeId', maxId + 1);

      // Add links
      networkData.links.forEach(linkData => {
        const link = {
          source: linkData.source,
          target: linkData.target,
          type: linkData.type || '',
          status: linkData.status || 'confirmed'
        };

        if (linkData.date) {
          link.date = linkData.date;
        }

        if (linkData.value) {
          link.value = linkData.value;
        }

        stateManager.addLink(link);
      });

      // Update visualization
      visualizationManager.update();

      logger.info(`Loaded network with ${networkData.nodes.length} nodes and ${networkData.links.length} links`);
    } catch (error) {
      logger.error('Failed to load network data:', error);
      throw error;
    }
  }

  /**
   * Clears cached network data
   */
  clearCache() {
    this.loadedNetworks.clear();
    logger.info('Network data cache cleared');
  }
}

// Export singleton instance
export const dataLoader = new DataLoader();
export default dataLoader;
