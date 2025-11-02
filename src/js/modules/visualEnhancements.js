/**
 * Visual Enhancements Module
 * Adds subtle visual improvements while preserving Lombardi aesthetic
 */

import * as d3 from 'd3';
import { logger } from '../utils/logger.js';
import { stateManager } from './state.js';
import { LOMBARDI_COLORS } from '../utils/constants.js';

class VisualEnhancementsManager {
  constructor() {
    this.highlightedNodes = new Set();
    this.highlightedLinks = new Set();
    this.focusMode = false;
    this.miniMapEnabled = false;
  }

  /**
   * Initializes visual enhancements
   */
  initialize() {
    this.setupInteractiveHighlighting();
    this.setupMiniMap();
    this.setupSearchHighlight();
    logger.info('Visual enhancements initialized');
  }

  /**
   * Sets up interactive highlighting on hover and click
   */
  setupInteractiveHighlighting() {
    // Node hover highlighting
    stateManager.subscribe('nodeHover', (nodeId) => {
      if (nodeId) {
        this.highlightConnections(nodeId, 1); // 1-degree connections
      } else {
        this.clearHighlight();
      }
    });

    // Node click for focus mode
    stateManager.subscribe('nodeClick', (nodeId) => {
      if (nodeId) {
        this.toggleFocusMode(nodeId);
      }
    });
  }

  /**
   * Highlights a node and its connections
   * @param {string} nodeId - Node ID to highlight
   * @param {number} degree - Degree of connections (1 or 2)
   */
  highlightConnections(nodeId, degree = 1) {
    const nodes = stateManager.get('nodes');
    const links = stateManager.get('links');

    this.highlightedNodes.clear();
    this.highlightedLinks.clear();

    // Find the node
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;

    // Add the node itself
    this.highlightedNodes.add(nodeId);

    // Find 1st degree connections
    const firstDegree = new Set();
    links.forEach(link => {
      const sourceId = link.source.id || link.source;
      const targetId = link.target.id || link.target;

      if (sourceId === nodeId) {
        firstDegree.add(targetId);
        this.highlightedLinks.add(link);
      } else if (targetId === nodeId) {
        firstDegree.add(sourceId);
        this.highlightedLinks.add(link);
      }
    });

    firstDegree.forEach(id => this.highlightedNodes.add(id));

    // Find 2nd degree connections if requested
    if (degree >= 2) {
      const secondDegree = new Set();
      firstDegree.forEach(firstId => {
        links.forEach(link => {
          const sourceId = link.source.id || link.source;
          const targetId = link.target.id || link.target;

          if (sourceId === firstId && !this.highlightedNodes.has(targetId)) {
            secondDegree.add(targetId);
            this.highlightedLinks.add(link);
          } else if (targetId === firstId && !this.highlightedNodes.has(sourceId)) {
            secondDegree.add(sourceId);
            this.highlightedLinks.add(link);
          }
        });
      });

      secondDegree.forEach(id => this.highlightedNodes.add(id));
    }

    this.applyHighlight();
  }

  /**
   * Applies highlight styling to nodes and links
   */
  applyHighlight() {
    const svg = stateManager.get('svg');
    if (!svg) return;

    // Dim non-highlighted nodes
    svg.selectAll('.node')
      .style('opacity', d => this.highlightedNodes.has(d.id) ? 1 : 0.2)
      .style('filter', d => this.highlightedNodes.has(d.id) ? 'drop-shadow(0 0 3px rgba(196, 30, 58, 0.3))' : 'none');

    // Dim non-highlighted links
    svg.selectAll('.link')
      .style('opacity', d => this.highlightedLinks.has(d) ? 0.85 : 0.1)
      .style('stroke-width', d => this.highlightedLinks.has(d) ? 2.5 : 1.5);

    // Dim labels
    svg.selectAll('.label')
      .style('opacity', d => this.highlightedNodes.has(d.id) ? 1 : 0.2);
  }

  /**
   * Clears all highlighting
   */
  clearHighlight() {
    if (this.focusMode) return; // Don't clear if in focus mode

    this.highlightedNodes.clear();
    this.highlightedLinks.clear();

    const svg = stateManager.get('svg');
    if (!svg) return;

    svg.selectAll('.node')
      .style('opacity', 1)
      .style('filter', 'none');

    svg.selectAll('.link')
      .style('opacity', d => {
        const status = d.status || 'confirmed';
        return status === 'confirmed' ? 0.85 : status === 'suspected' ? 0.4 : 0.25;
      })
      .style('stroke-width', 1.5);

    svg.selectAll('.label')
      .style('opacity', 1);
  }

  /**
   * Toggles focus mode for a specific node
   * @param {string} nodeId - Node ID to focus on
   */
  toggleFocusMode(nodeId) {
    if (this.focusMode && this.highlightedNodes.has(nodeId)) {
      // Exit focus mode
      this.focusMode = false;
      this.clearHighlight();
      logger.debug('Focus mode disabled');
    } else {
      // Enter focus mode
      this.focusMode = true;
      this.highlightConnections(nodeId, 2); // Show 2-degree connections
      logger.debug('Focus mode enabled for node:', nodeId);
    }
  }

  /**
   * Finds the shortest path between two nodes
   * @param {string} sourceId - Source node ID
   * @param {string} targetId - Target node ID
   * @returns {Array} Path of node IDs
   */
  findShortestPath(sourceId, targetId) {
    const nodes = stateManager.get('nodes');
    const links = stateManager.get('links');

    // Build adjacency list
    const adjacency = new Map();
    nodes.forEach(node => adjacency.set(node.id, []));

    links.forEach(link => {
      const sid = link.source.id || link.source;
      const tid = link.target.id || link.target;
      
      adjacency.get(sid).push(tid);
      adjacency.get(tid).push(sid); // Undirected graph
    });

    // BFS to find shortest path
    const queue = [[sourceId]];
    const visited = new Set([sourceId]);

    while (queue.length > 0) {
      const path = queue.shift();
      const current = path[path.length - 1];

      if (current === targetId) {
        return path;
      }

      const neighbors = adjacency.get(current) || [];
      for (const neighbor of neighbors) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push([...path, neighbor]);
        }
      }
    }

    return null; // No path found
  }

  /**
   * Highlights the path between two nodes
   * @param {string} sourceId - Source node ID
   * @param {string} targetId - Target node ID
   */
  highlightPath(sourceId, targetId) {
    const path = this.findShortestPath(sourceId, targetId);
    
    if (!path) {
      logger.warn('No path found between nodes');
      return;
    }

    this.highlightedNodes.clear();
    this.highlightedLinks.clear();

    // Add nodes in path
    path.forEach(nodeId => this.highlightedNodes.add(nodeId));

    // Add links in path
    const links = stateManager.get('links');
    for (let i = 0; i < path.length - 1; i++) {
      const link = links.find(l => {
        const sid = l.source.id || l.source;
        const tid = l.target.id || l.target;
        return (sid === path[i] && tid === path[i + 1]) ||
               (sid === path[i + 1] && tid === path[i]);
      });
      
      if (link) {
        this.highlightedLinks.add(link);
      }
    }

    this.applyHighlight();
    logger.info('Path highlighted:', path);
  }

  /**
   * Sets up mini-map for navigation
   */
  setupMiniMap() {
    const miniMapContainer = document.getElementById('mini-map');
    if (!miniMapContainer) return;

    const width = 200;
    const height = 150;

    const miniMapSvg = d3.select(miniMapContainer)
      .append('svg')
      .attr('width', width)
      .attr('height', height)
      .style('border', '1px solid #ccc')
      .style('background', LOMBARDI_COLORS.background);

    stateManager.set('miniMapSvg', miniMapSvg);

    this.updateMiniMap();
  }

  /**
   * Updates the mini-map visualization
   */
  updateMiniMap() {
    const miniMapSvg = stateManager.get('miniMapSvg');
    if (!miniMapSvg) return;

    const nodes = stateManager.get('nodes');
    const links = stateManager.get('links');

    if (!nodes || nodes.length === 0) return;

    // Clear previous content
    miniMapSvg.selectAll('*').remove();

    // Calculate bounds
    const bounds = this.calculateBounds(nodes);
    const width = 200;
    const height = 150;
    const padding = 10;

    // Calculate scale
    const scaleX = (width - 2 * padding) / (bounds.maxX - bounds.minX || 1);
    const scaleY = (height - 2 * padding) / (bounds.maxY - bounds.minY || 1);
    const scale = Math.min(scaleX, scaleY);

    // Calculate offset
    const offsetX = padding - bounds.minX * scale;
    const offsetY = padding - bounds.minY * scale;

    // Draw links
    miniMapSvg.selectAll('.mini-link')
      .data(links)
      .enter()
      .append('line')
      .attr('class', 'mini-link')
      .attr('x1', d => (d.source.x || 0) * scale + offsetX)
      .attr('y1', d => (d.source.y || 0) * scale + offsetY)
      .attr('x2', d => (d.target.x || 0) * scale + offsetX)
      .attr('y2', d => (d.target.y || 0) * scale + offsetY)
      .attr('stroke', LOMBARDI_COLORS.lines.confirmed)
      .attr('stroke-width', 0.5)
      .attr('opacity', 0.3);

    // Draw nodes
    miniMapSvg.selectAll('.mini-node')
      .data(nodes)
      .enter()
      .append('circle')
      .attr('class', 'mini-node')
      .attr('cx', d => (d.x || 0) * scale + offsetX)
      .attr('cy', d => (d.y || 0) * scale + offsetY)
      .attr('r', 2)
      .attr('fill', LOMBARDI_COLORS.text)
      .attr('opacity', 0.6);

    // Draw viewport indicator
    // This would show the current viewport bounds
    // Implementation depends on zoom/pan state
  }

  /**
   * Calculates bounds of all nodes
   */
  calculateBounds(nodes) {
    let minX = Infinity, minY = Infinity;
    let maxX = -Infinity, maxY = -Infinity;

    nodes.forEach(node => {
      if (node.x !== undefined && node.y !== undefined) {
        minX = Math.min(minX, node.x);
        minY = Math.min(minY, node.y);
        maxX = Math.max(maxX, node.x);
        maxY = Math.max(maxY, node.y);
      }
    });

    return { minX, minY, maxX, maxY };
  }

  /**
   * Sets up search highlighting
   */
  setupSearchHighlight() {
    const searchInput = document.getElementById('entity-search');
    if (!searchInput) return;

    searchInput.addEventListener('input', (e) => {
      const query = e.target.value.toLowerCase().trim();
      
      if (!query) {
        this.clearHighlight();
        return;
      }

      this.searchAndHighlight(query);
    });
  }

  /**
   * Searches for entities and highlights matches
   * @param {string} query - Search query
   */
  searchAndHighlight(query) {
    const nodes = stateManager.get('nodes');
    
    this.highlightedNodes.clear();
    this.highlightedLinks.clear();

    // Find matching nodes
    nodes.forEach(node => {
      if (node.name.toLowerCase().includes(query)) {
        this.highlightedNodes.add(node.id);
      }
    });

    if (this.highlightedNodes.size > 0) {
      this.applyHighlight();
      logger.debug(`Found ${this.highlightedNodes.size} matches for: ${query}`);
    } else {
      this.clearHighlight();
    }
  }

  /**
   * Adds inline labels to relationship lines
   * @param {Object} link - Link object
   * @param {Object} linkElement - D3 selection of link element
   */
  addInlineLabel(link, linkElement) {
    if (!link.label) return;

    const svg = stateManager.get('svg');
    const labelGroup = svg.select('.label-group');

    // Calculate midpoint of link
    const source = link.source;
    const target = link.target;
    const mx = (source.x + target.x) / 2;
    const my = (source.y + target.y) / 2;

    // Add text label
    labelGroup.append('text')
      .attr('class', 'inline-label')
      .attr('x', mx)
      .attr('y', my)
      .attr('text-anchor', 'middle')
      .attr('font-size', '10px')
      .attr('fill', LOMBARDI_COLORS.text)
      .attr('opacity', 0.7)
      .text(link.label);
  }

  /**
   * Applies different line styles based on relationship status
   * @param {Object} selection - D3 selection of links
   */
  applyLineStyles(selection) {
    selection
      .attr('stroke-dasharray', d => {
        switch (d.status) {
          case 'suspected':
            return '5,5'; // Dashed
          case 'former':
            return '2,3'; // Dotted
          default:
            return null; // Solid
        }
      })
      .attr('stroke-width', d => {
        // Thicker lines for financial flows
        return d.type === 'financial' ? 2.5 : 1.5;
      })
      .attr('marker-end', d => {
        // Arrows for directional relationships
        return d.directional ? 'url(#arrowhead)' : null;
      });
  }

  /**
   * Adds photo to node (if available)
   * @param {Object} node - Node object
   * @param {Object} nodeElement - D3 selection of node element
   */
  addNodePhoto(node, nodeElement) {
    if (!node.photoUrl) return;

    const svg = stateManager.get('svg');
    
    // Create clip path for circular photo
    svg.append('defs')
      .append('clipPath')
      .attr('id', `clip-${node.id}`)
      .append('circle')
      .attr('r', 8);

    // Add image
    nodeElement.append('image')
      .attr('xlink:href', node.photoUrl)
      .attr('x', -8)
      .attr('y', -8)
      .attr('width', 16)
      .attr('height', 16)
      .attr('clip-path', `url(#clip-${node.id})`);
  }

  /**
   * Adds subtle glow effect on hover
   * @param {Object} nodeElement - D3 selection of node element
   */
  addGlowEffect(nodeElement) {
    nodeElement
      .on('mouseenter', function() {
        d3.select(this)
          .style('filter', 'drop-shadow(0 0 5px rgba(196, 30, 58, 0.5))');
      })
      .on('mouseleave', function() {
        d3.select(this)
          .style('filter', 'none');
      });
  }
}

// Export singleton instance
export const visualEnhancementsManager = new VisualEnhancementsManager();
export default visualEnhancementsManager;
