/**
 * Visualization Module
 * Handles D3.js visualization rendering and updates
 */

import * as d3 from 'd3';
import { logger } from '../utils/logger.js';
import { stateManager } from './state.js';
import { 
  LOMBARDI_COLORS, 
  LAYOUT_CONSTANTS,
  DEFAULT_NODE_RADIUS,
  NODE_RADIUS_MULTIPLIER,
  LABEL_OFFSET_Y,
  DATE_LABEL_OFFSET_Y
} from '../utils/constants.js';

class VisualizationManager {
  constructor() {
    this.initialized = false;
  }

  /**
   * Initializes the visualization
   */
  initialize() {
    try {
      logger.info('Initializing visualization');

      const svg = d3.select("#network-svg")
        .attr("width", "100%")
        .attr("height", "100%");

      // Create zoom behavior
      const zoom = d3.zoom()
        .scaleExtent([LAYOUT_CONSTANTS.ZOOM_SCALE_MIN, LAYOUT_CONSTANTS.ZOOM_SCALE_MAX])
        .on("zoom", (event) => this.handleZoom(event));

      svg.call(zoom);

      // Create main group that will be transformed
      const g = svg.append("g");

      // Create groups for different elements (order matters for layering)
      const linkGroup = g.append("g").attr("class", "links");
      const nodeGroup = g.append("g").attr("class", "nodes");
      const labelGroup = g.append("g").attr("class", "labels");
      const dateGroup = g.append("g").attr("class", "dates");

      // Initialize force simulation
      const simulation = d3.forceSimulation()
        .force("link", d3.forceLink()
          .id(d => d.id)
          .distance(LAYOUT_CONSTANTS.FORCE_LINK_DISTANCE))
        .force("charge", d3.forceManyBody()
          .strength(LAYOUT_CONSTANTS.FORCE_CHARGE_STRENGTH))
        .force("collide", d3.forceCollide()
          .radius(d => LAYOUT_CONSTANTS.FORCE_COLLIDE_BASE_RADIUS + 
                      (d.importance || 0.5) * LAYOUT_CONSTANTS.FORCE_COLLIDE_IMPORTANCE_MULTIPLIER))
        .force("center", d3.forceCenter(
          this.getCanvasWidth() / 2,
          this.getCanvasHeight() / 2
        ))
        .on("tick", () => this.tick());

      // Update state
      stateManager.update({
        svg,
        g,
        linkGroup,
        nodeGroup,
        labelGroup,
        dateGroup,
        zoom,
        simulation
      });

      // Center the view
      this.resetZoom();

      this.initialized = true;
      logger.info('Visualization initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize visualization:', error);
      throw error;
    }
  }

  /**
   * Handles zoom events
   */
  handleZoom(event) {
    const g = stateManager.get('g');
    if (g) {
      g.attr("transform", event.transform);
    }
  }

  /**
   * Resets zoom to initial state
   */
  resetZoom() {
    const svg = stateManager.get('svg');
    const zoom = stateManager.get('zoom');
    
    if (svg && zoom) {
      svg.transition().duration(750).call(
        zoom.transform,
        d3.zoomIdentity
          .translate(this.getCanvasWidth() / 2, this.getCanvasHeight() / 2)
          .scale(LAYOUT_CONSTANTS.ZOOM_INITIAL_SCALE)
      );
    }
  }

  /**
   * Gets canvas width
   */
  getCanvasWidth() {
    const element = document.getElementById("network-svg");
    return element ? element.clientWidth : 800;
  }

  /**
   * Gets canvas height
   */
  getCanvasHeight() {
    const element = document.getElementById("network-svg");
    return element ? element.clientHeight : 600;
  }

  /**
   * Updates the visualization
   */
  update() {
    if (!this.initialized) {
      logger.warn('Cannot update: visualization not initialized');
      return;
    }

    try {
      const nodes = stateManager.get('nodes');
      const links = stateManager.get('links');
      const linkGroup = stateManager.get('linkGroup');
      const nodeGroup = stateManager.get('nodeGroup');
      const labelGroup = stateManager.get('labelGroup');
      const dateGroup = stateManager.get('dateGroup');
      const simulation = stateManager.get('simulation');
      const showDates = stateManager.get('showDates');

      // Update links
      this.updateLinks(linkGroup, links);

      // Update nodes
      this.updateNodes(nodeGroup, nodes);

      // Update labels
      this.updateLabels(labelGroup, nodes);

      // Update date annotations
      this.updateDates(dateGroup, links, showDates);

      // Update simulation
      simulation.nodes(nodes);
      simulation.force("link").links(links);
      simulation.alpha(1).restart();

      logger.debug('Visualization updated');
    } catch (error) {
      logger.error('Failed to update visualization:', error);
    }
  }

  /**
   * Updates link elements
   */
  updateLinks(linkGroup, links) {
    const linkSelection = linkGroup.selectAll("path")
      .data(links, d => `${d.source.id || d.source}-${d.target.id || d.target}`);

    // Remove old links
    linkSelection.exit().remove();

    // Add new links
    linkSelection.enter()
      .append("path")
      .attr("stroke", d => LOMBARDI_COLORS.lines[d.status || "confirmed"])
      .attr("stroke-width", 1.5)
      .attr("fill", "none")
      .attr("marker-end", "url(#arrowhead)")
      .on("mouseover", (event, d) => this.handleLinkMouseOver(event, d))
      .on("mouseout", (event, d) => this.handleLinkMouseOut(event, d));
  }

  /**
   * Updates node elements
   */
  updateNodes(nodeGroup, nodes) {
    const nodeSelection = nodeGroup.selectAll("circle")
      .data(nodes, d => d.id);

    // Remove old nodes
    nodeSelection.exit().remove();

    // Add new nodes
    nodeSelection.enter()
      .append("circle")
      .attr("r", d => DEFAULT_NODE_RADIUS + (d.importance || 0.5) * NODE_RADIUS_MULTIPLIER)
      .attr("fill", d => LOMBARDI_COLORS.nodes[d.type || "person"])
      .attr("stroke", LOMBARDI_COLORS.text)
      .attr("stroke-width", 1)
      .call(this.createDragBehavior())
      .on("mouseover", (event, d) => this.handleNodeMouseOver(event, d))
      .on("mouseout", (event, d) => this.handleNodeMouseOut(event, d));
  }

  /**
   * Updates label elements
   */
  updateLabels(labelGroup, nodes) {
    const labelSelection = labelGroup.selectAll("text")
      .data(nodes, d => d.id);

    // Remove old labels
    labelSelection.exit().remove();

    // Add new labels
    labelSelection.enter()
      .append("text")
      .text(d => d.name)
      .attr("text-anchor", "middle")
      .attr("font-size", "10px")
      .attr("fill", LOMBARDI_COLORS.text)
      .attr("pointer-events", "none");
  }

  /**
   * Updates date annotation elements
   */
  updateDates(dateGroup, links, showDates) {
    if (showDates) {
      const dateSelection = dateGroup.selectAll("text")
        .data(links.filter(d => d.date), d => `${d.source.id || d.source}-${d.target.id || d.target}`);

      dateSelection.exit().remove();

      dateSelection.enter()
        .append("text")
        .text(d => d.date)
        .attr("text-anchor", "middle")
        .attr("font-size", "8px")
        .attr("fill", LOMBARDI_COLORS.text)
        .attr("pointer-events", "none")
        .attr("opacity", 0.7);
    } else {
      dateGroup.selectAll("text").remove();
    }
  }

  /**
   * Creates drag behavior for nodes
   */
  createDragBehavior() {
    const simulation = stateManager.get('simulation');

    return d3.drag()
      .on("start", (event, d) => {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        d.fx = d.x;
        d.fy = d.y;
      })
      .on("drag", (event, d) => {
        d.fx = event.x;
        d.fy = event.y;
      })
      .on("end", (event, d) => {
        if (!event.active) simulation.alphaTarget(0);
        d.fx = null;
        d.fy = null;
      });
  }

  /**
   * Handles link mouseover
   */
  handleLinkMouseOver(event, d) {
    const text = `${d.type || "Relationship"} ${d.date ? `(${d.date})` : ""}`;
    this.showTooltip(event, text);
    d3.select(event.currentTarget).attr("stroke", LOMBARDI_COLORS.lines.highlight);
  }

  /**
   * Handles link mouseout
   */
  handleLinkMouseOut(event, d) {
    this.hideTooltip();
    d3.select(event.currentTarget).attr("stroke", LOMBARDI_COLORS.lines[d.status || "confirmed"]);
  }

  /**
   * Handles node mouseover
   */
  handleNodeMouseOver(event, d) {
    this.showTooltip(event, d.name);
    d3.select(event.currentTarget).attr("stroke-width", 2);
  }

  /**
   * Handles node mouseout
   */
  handleNodeMouseOut(event, d) {
    this.hideTooltip();
    d3.select(event.currentTarget).attr("stroke-width", 1);
  }

  /**
   * Shows tooltip
   */
  showTooltip(event, text) {
    const tooltip = document.querySelector(".hover-info");
    if (!tooltip) return;

    tooltip.textContent = text;
    tooltip.style.display = "block";
    tooltip.style.left = (event.pageX + 10) + "px";
    tooltip.style.top = (event.pageY + 10) + "px";
  }

  /**
   * Hides tooltip
   */
  hideTooltip() {
    const tooltip = document.querySelector(".hover-info");
    if (tooltip) {
      tooltip.style.display = "none";
    }
  }

  /**
   * Tick function for force simulation
   */
  tick() {
    const linkGroup = stateManager.get('linkGroup');
    const nodeGroup = stateManager.get('nodeGroup');
    const labelGroup = stateManager.get('labelGroup');
    const dateGroup = stateManager.get('dateGroup');
    const showDates = stateManager.get('showDates');
    const links = stateManager.get('links');

    // Update link positions
    linkGroup.selectAll("path").attr("d", d => this.createLinkPath(d));

    // Update node positions
    nodeGroup.selectAll("circle")
      .attr("cx", d => d.x)
      .attr("cy", d => d.y);

    // Update label positions
    labelGroup.selectAll("text")
      .attr("x", d => d.x)
      .attr("y", d => d.y + LABEL_OFFSET_Y);

    // Update date annotations
    if (showDates) {
      dateGroup.selectAll("text")
        .attr("x", d => (d.source.x + d.target.x) / 2)
        .attr("y", d => (d.source.y + d.target.y) / 2 + DATE_LABEL_OFFSET_Y);
    }
  }

  /**
   * Creates SVG path for a link
   */
  createLinkPath(d) {
    const curvature = stateManager.get('curvature');
    const dx = d.target.x - d.source.x;
    const dy = d.target.y - d.source.y;
    const dr = Math.sqrt(dx * dx + dy * dy) * curvature;

    // Different line styles based on relationship status
    if (d.status === "former") {
      return `M${d.source.x},${d.source.y}L${d.target.x},${d.target.y}`;
    } else {
      return `M${d.source.x},${d.source.y}A${dr},${dr} 0 0,1 ${d.target.x},${d.target.y}`;
    }
  }
}

// Export singleton instance
export const visualizationManager = new VisualizationManager();
export default visualizationManager;
