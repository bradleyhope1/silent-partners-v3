/**
 * Layouts Module
 * Implements various network layout algorithms
 */

import * as d3 from 'd3';
import { logger } from '../utils/logger.js';
import { stateManager } from './state.js';
import { visualizationManager } from './visualization.js';
import { LAYOUT_CONSTANTS } from '../utils/constants.js';

class LayoutManager {
  /**
   * Applies the specified layout to the network
   * @param {string} layoutType - The layout type (force, circular, radial, timeline, hierarchical)
   */
  applyLayout(layoutType) {
    try {
      logger.info(`Applying ${layoutType} layout`);

      const nodes = stateManager.get('nodes');
      const links = stateManager.get('links');

      if (!nodes || nodes.length === 0) {
        logger.warn('No nodes to layout');
        return;
      }

      switch (layoutType) {
        case 'force':
          this.applyForceLayout();
          break;
        case 'circular':
          this.applyCircularLayout(nodes);
          break;
        case 'radial':
          this.applyRadialLayout(nodes, links);
          break;
        case 'timeline':
          this.applyTimelineLayout(nodes);
          break;
        case 'hierarchical':
          this.applyHierarchicalLayout(nodes, links);
          break;
        default:
          logger.warn(`Unknown layout type: ${layoutType}`);
      }

      // Update current layout
      stateManager.set('currentLayout', layoutType);

      // Update visualization
      visualizationManager.update();

      logger.info(`${layoutType} layout applied successfully`);
    } catch (error) {
      logger.error(`Failed to apply ${layoutType} layout:`, error);
    }
  }

  /**
   * Applies force-directed layout (D3 simulation)
   */
  applyForceLayout() {
    const simulation = stateManager.get('simulation');
    
    if (simulation) {
      // Reset fixed positions
      const nodes = stateManager.get('nodes');
      nodes.forEach(node => {
        node.fx = null;
        node.fy = null;
      });

      // Restart simulation
      simulation.alpha(1).restart();
    }
  }

  /**
   * Applies circular layout (nodes arranged in a circle)
   */
  applyCircularLayout(nodes) {
    const width = visualizationManager.getCanvasWidth();
    const height = visualizationManager.getCanvasHeight();
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(width, height) * LAYOUT_CONSTANTS.CIRCULAR_LAYOUT_RADIUS_FACTOR;

    const angleStep = (2 * Math.PI) / nodes.length;

    nodes.forEach((node, i) => {
      const angle = i * angleStep - Math.PI / 2; // Start from top
      node.x = centerX + radius * Math.cos(angle);
      node.y = centerY + radius * Math.sin(angle);
      node.fx = node.x;
      node.fy = node.y;
    });

    // Stop simulation
    const simulation = stateManager.get('simulation');
    if (simulation) {
      simulation.stop();
    }
  }

  /**
   * Applies radial layout (central node with others radiating out)
   */
  applyRadialLayout(nodes, links) {
    const width = visualizationManager.getCanvasWidth();
    const height = visualizationManager.getCanvasHeight();
    const centerX = width / 2;
    const centerY = height / 2;

    // Find the most connected node (highest degree)
    const degrees = new Map();
    nodes.forEach(node => degrees.set(node.id, 0));

    links.forEach(link => {
      const sourceId = link.source.id || link.source;
      const targetId = link.target.id || link.target;
      degrees.set(sourceId, (degrees.get(sourceId) || 0) + 1);
      degrees.set(targetId, (degrees.get(targetId) || 0) + 1);
    });

    // Find central node
    let centralNode = nodes[0];
    let maxDegree = 0;

    nodes.forEach(node => {
      const degree = degrees.get(node.id) || 0;
      if (degree > maxDegree) {
        maxDegree = degree;
        centralNode = node;
      }
    });

    // Place central node at center
    centralNode.x = centerX;
    centralNode.y = centerY;
    centralNode.fx = centerX;
    centralNode.fy = centerY;

    // Find nodes connected to central node
    const connectedNodes = new Set();
    links.forEach(link => {
      const sourceId = link.source.id || link.source;
      const targetId = link.target.id || link.target;

      if (sourceId === centralNode.id) {
        connectedNodes.add(targetId);
      } else if (targetId === centralNode.id) {
        connectedNodes.add(sourceId);
      }
    });

    // Separate nodes into layers
    const layer1 = nodes.filter(n => n.id !== centralNode.id && connectedNodes.has(n.id));
    const layer2 = nodes.filter(n => n.id !== centralNode.id && !connectedNodes.has(n.id));

    // Position layer 1 (directly connected)
    const radius1 = Math.min(width, height) * 0.25;
    const angleStep1 = (2 * Math.PI) / (layer1.length || 1);

    layer1.forEach((node, i) => {
      const angle = i * angleStep1;
      node.x = centerX + radius1 * Math.cos(angle);
      node.y = centerY + radius1 * Math.sin(angle);
      node.fx = node.x;
      node.fy = node.y;
    });

    // Position layer 2 (not directly connected)
    const radius2 = Math.min(width, height) * 0.4;
    const angleStep2 = (2 * Math.PI) / (layer2.length || 1);

    layer2.forEach((node, i) => {
      const angle = i * angleStep2;
      node.x = centerX + radius2 * Math.cos(angle);
      node.y = centerY + radius2 * Math.sin(angle);
      node.fx = node.x;
      node.fy = node.y;
    });

    // Stop simulation
    const simulation = stateManager.get('simulation');
    if (simulation) {
      simulation.stop();
    }
  }

  /**
   * Applies timeline layout (chronological arrangement)
   */
  applyTimelineLayout(nodes) {
    const width = visualizationManager.getCanvasWidth();
    const height = visualizationManager.getCanvasHeight();

    // Extract dates from nodes
    const nodesWithDates = nodes.filter(n => n.date);
    const nodesWithoutDates = nodes.filter(n => !n.date);

    if (nodesWithDates.length === 0) {
      logger.warn('No nodes with dates for timeline layout, using circular instead');
      this.applyCircularLayout(nodes);
      return;
    }

    // Parse dates and sort
    const parseDate = (dateStr) => {
      if (!dateStr) return null;
      
      // Handle YYYY or YYYY-YYYY format
      const match = dateStr.match(/^(\d{4})(-(\d{4}))?$/);
      if (match) {
        return parseInt(match[1]);
      }
      return null;
    };

    nodesWithDates.forEach(node => {
      node._parsedDate = parseDate(node.date);
    });

    nodesWithDates.sort((a, b) => (a._parsedDate || 0) - (b._parsedDate || 0));

    // Calculate date range
    const minDate = nodesWithDates[0]._parsedDate;
    const maxDate = nodesWithDates[nodesWithDates.length - 1]._parsedDate;
    const dateRange = maxDate - minDate || 1;

    // Position nodes along timeline
    const startX = width * LAYOUT_CONSTANTS.TIMELINE_LAYOUT_START_X_FACTOR;
    const endX = width * (1 - LAYOUT_CONSTANTS.TIMELINE_LAYOUT_START_X_FACTOR);
    const timelineWidth = endX - startX;

    const minY = height * LAYOUT_CONSTANTS.TIMELINE_LAYOUT_Y_MIN_FACTOR;
    const yRange = height * LAYOUT_CONSTANTS.TIMELINE_LAYOUT_Y_RANGE_FACTOR;

    // Track x positions to avoid overlap
    const xPositions = new Map();

    nodesWithDates.forEach((node, i) => {
      const dateProgress = (node._parsedDate - minDate) / dateRange;
      let x = startX + dateProgress * timelineWidth;

      // Check for overlap and adjust y
      let y = minY + yRange / 2;
      
      const nearbyNodes = Array.from(xPositions.entries()).filter(([px]) => Math.abs(px - x) < 50);
      if (nearbyNodes.length > 0) {
        const offset = (nearbyNodes.length % 2 === 0 ? 1 : -1) * Math.ceil(nearbyNodes.length / 2) * 60;
        y += offset;
      }

      node.x = x;
      node.y = y;
      node.fx = x;
      node.fy = y;

      xPositions.set(x, y);
    });

    // Position nodes without dates at the end
    if (nodesWithoutDates.length > 0) {
      const undatedX = endX + 100;
      const yStep = yRange / (nodesWithoutDates.length + 1);

      nodesWithoutDates.forEach((node, i) => {
        node.x = undatedX;
        node.y = minY + (i + 1) * yStep;
        node.fx = node.x;
        node.fy = node.y;
      });
    }

    // Stop simulation
    const simulation = stateManager.get('simulation');
    if (simulation) {
      simulation.stop();
    }
  }

  /**
   * Applies hierarchical layout (tree structure)
   */
  applyHierarchicalLayout(nodes, links) {
    const width = visualizationManager.getCanvasWidth();
    const height = visualizationManager.getCanvasHeight();

    // Build adjacency list
    const adjacency = new Map();
    nodes.forEach(node => adjacency.set(node.id, []));

    links.forEach(link => {
      const sourceId = link.source.id || link.source;
      const targetId = link.target.id || link.target;
      
      if (adjacency.has(sourceId)) {
        adjacency.get(sourceId).push(targetId);
      }
    });

    // Find root (node with no incoming edges or highest degree)
    const inDegree = new Map();
    nodes.forEach(node => inDegree.set(node.id, 0));

    links.forEach(link => {
      const targetId = link.target.id || link.target;
      inDegree.set(targetId, (inDegree.get(targetId) || 0) + 1);
    });

    let root = nodes.find(node => inDegree.get(node.id) === 0);
    if (!root) {
      // No clear root, use most connected node
      root = nodes[0];
      let maxConnections = 0;
      nodes.forEach(node => {
        const connections = (adjacency.get(node.id) || []).length;
        if (connections > maxConnections) {
          maxConnections = connections;
          root = node;
        }
      });
    }

    // Build tree structure using BFS
    const levels = new Map();
    const visited = new Set();
    const queue = [[root, 0]];
    visited.add(root.id);
    levels.set(0, [root]);

    while (queue.length > 0) {
      const [node, level] = queue.shift();
      const children = adjacency.get(node.id) || [];

      children.forEach(childId => {
        if (!visited.has(childId)) {
          visited.add(childId);
          const childNode = nodes.find(n => n.id === childId);
          if (childNode) {
            const nextLevel = level + 1;
            if (!levels.has(nextLevel)) {
              levels.set(nextLevel, []);
            }
            levels.get(nextLevel).push(childNode);
            queue.push([childNode, nextLevel]);
          }
        }
      });
    }

    // Add unvisited nodes to last level
    const unvisited = nodes.filter(n => !visited.has(n.id));
    if (unvisited.length > 0) {
      const lastLevel = Math.max(...levels.keys()) + 1;
      levels.set(lastLevel, unvisited);
    }

    // Position nodes by level
    const levelCount = levels.size;
    const levelHeight = height / (levelCount + 1);

    levels.forEach((levelNodes, level) => {
      const y = (level + 1) * levelHeight;
      const nodeCount = levelNodes.length;
      const nodeWidth = width / (nodeCount + 1);

      levelNodes.forEach((node, i) => {
        node.x = (i + 1) * nodeWidth;
        node.y = y;
        node.fx = node.x;
        node.fy = node.y;
      });
    });

    // Stop simulation
    const simulation = stateManager.get('simulation');
    if (simulation) {
      simulation.stop();
    }
  }

  /**
   * Suggests the best layout based on network structure
   */
  suggestLayout() {
    const nodes = stateManager.get('nodes');
    const links = stateManager.get('links');

    if (!nodes || nodes.length === 0) {
      return 'force';
    }

    // Check if nodes have dates
    const nodesWithDates = nodes.filter(n => n.date);
    if (nodesWithDates.length > nodes.length * 0.5) {
      return 'timeline';
    }

    // Check if network is hierarchical
    const inDegree = new Map();
    nodes.forEach(node => inDegree.set(node.id, 0));
    links.forEach(link => {
      const targetId = link.target.id || link.target;
      inDegree.set(targetId, (inDegree.get(targetId) || 0) + 1);
    });

    const nodesWithNoIncoming = Array.from(inDegree.values()).filter(d => d === 0).length;
    if (nodesWithNoIncoming === 1 || nodesWithNoIncoming === 0) {
      return 'hierarchical';
    }

    // Check if there's a central hub
    const degrees = new Map();
    nodes.forEach(node => degrees.set(node.id, 0));
    links.forEach(link => {
      const sourceId = link.source.id || link.source;
      const targetId = link.target.id || link.target;
      degrees.set(sourceId, (degrees.get(sourceId) || 0) + 1);
      degrees.set(targetId, (degrees.get(targetId) || 0) + 1);
    });

    const maxDegree = Math.max(...degrees.values());
    const avgDegree = Array.from(degrees.values()).reduce((a, b) => a + b, 0) / degrees.size;

    if (maxDegree > avgDegree * 3) {
      return 'radial';
    }

    // Default to force-directed
    return 'force';
  }
}

// Export singleton instance
export const layoutManager = new LayoutManager();
export default layoutManager;
