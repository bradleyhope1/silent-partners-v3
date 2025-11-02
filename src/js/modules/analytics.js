/**
 * Analytics Module
 * Provides advanced graph analytics, insights, and reporting
 */

import { logger } from '../utils/logger.js';
import { stateManager } from './state.js';
import { graphDataManager } from './graphData.js';

class AnalyticsManager {
  constructor() {
    this.insights = [];
  }

  /**
   * Initializes analytics manager
   */
  initialize() {
    this.setupEventListeners();
    logger.info('Analytics manager initialized');
  }

  /**
   * Sets up event listeners
   */
  setupEventListeners() {
    // Analytics button
    const analyticsBtn = document.getElementById('show-analytics');
    if (analyticsBtn) {
      analyticsBtn.addEventListener('click', () => this.showAnalyticsDashboard());
    }

    // Generate report button
    const reportBtn = document.getElementById('generate-report');
    if (reportBtn) {
      reportBtn.addEventListener('click', () => this.generateReport());
    }
  }

  /**
   * Shows analytics dashboard
   */
  showAnalyticsDashboard() {
    // Compute all analytics
    const analytics = this.computeAnalytics();
    const insights = this.generateInsights(analytics);

    const modal = document.createElement('div');
    modal.className = 'modal analytics-modal';
    modal.innerHTML = `
      <div class="modal-content large">
        <div class="modal-header">
          <h2>📊 Network Analytics</h2>
          <button class="close-modal">&times;</button>
        </div>
        <div class="modal-body">
          <div class="analytics-grid">
            <!-- Overview Stats -->
            <div class="analytics-section">
              <h3>Network Overview</h3>
              <div class="stats-grid">
                <div class="stat-card">
                  <div class="stat-value">${analytics.nodeCount}</div>
                  <div class="stat-label">Entities</div>
                </div>
                <div class="stat-card">
                  <div class="stat-value">${analytics.edgeCount}</div>
                  <div class="stat-label">Relationships</div>
                </div>
                <div class="stat-card">
                  <div class="stat-value">${analytics.density.toFixed(3)}</div>
                  <div class="stat-label">Density</div>
                </div>
                <div class="stat-card">
                  <div class="stat-value">${analytics.avgDegree.toFixed(1)}</div>
                  <div class="stat-label">Avg Connections</div>
                </div>
                <div class="stat-card">
                  <div class="stat-value">${analytics.communities}</div>
                  <div class="stat-label">Communities</div>
                </div>
                <div class="stat-card">
                  <div class="stat-value">${analytics.diameter}</div>
                  <div class="stat-label">Diameter</div>
                </div>
              </div>
            </div>

            <!-- Top Entities -->
            <div class="analytics-section">
              <h3>Most Connected Entities</h3>
              <div class="top-entities-list">
                ${analytics.topByDegree.slice(0, 10).map((node, i) => `
                  <div class="entity-item">
                    <span class="rank">#${i + 1}</span>
                    <span class="name">${node.label}</span>
                    <span class="connections">${node.metrics.degree} connections</span>
                  </div>
                `).join('')}
              </div>
            </div>

            <!-- Most Influential -->
            <div class="analytics-section">
              <h3>Most Influential (PageRank)</h3>
              <div class="top-entities-list">
                ${analytics.topByPageRank.slice(0, 10).map((node, i) => `
                  <div class="entity-item">
                    <span class="rank">#${i + 1}</span>
                    <span class="name">${node.label}</span>
                    <span class="score">${(node.metrics.pageRank * 100).toFixed(1)}%</span>
                  </div>
                `).join('')}
              </div>
            </div>

            <!-- Bridges/Connectors -->
            <div class="analytics-section">
              <h3>Key Bridges (Betweenness)</h3>
              <div class="top-entities-list">
                ${analytics.topByBetweenness.slice(0, 10).map((node, i) => `
                  <div class="entity-item">
                    <span class="rank">#${i + 1}</span>
                    <span class="name">${node.label}</span>
                    <span class="score">${(node.metrics.betweenness * 100).toFixed(1)}%</span>
                  </div>
                `).join('')}
              </div>
            </div>

            <!-- Entity Types Distribution -->
            <div class="analytics-section">
              <h3>Entity Types</h3>
              <div class="type-distribution">
                ${Object.entries(analytics.typeDistribution).map(([type, count]) => `
                  <div class="type-bar">
                    <div class="type-label">${type}</div>
                    <div class="bar-container">
                      <div class="bar" style="width: ${(count / analytics.nodeCount * 100)}%"></div>
                      <span class="count">${count}</span>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>

            <!-- Relationship Types -->
            <div class="analytics-section">
              <h3>Relationship Status</h3>
              <div class="type-distribution">
                ${Object.entries(analytics.relationshipStatus).map(([status, count]) => `
                  <div class="type-bar">
                    <div class="type-label">${status}</div>
                    <div class="bar-container">
                      <div class="bar" style="width: ${(count / analytics.edgeCount * 100)}%"></div>
                      <span class="count">${count}</span>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>

            <!-- AI Insights -->
            <div class="analytics-section full-width">
              <h3>💡 Key Insights</h3>
              <div class="insights-list">
                ${insights.map(insight => `
                  <div class="insight-item ${insight.type}">
                    <span class="insight-icon">${this.getInsightIcon(insight.type)}</span>
                    <span class="insight-text">${insight.text}</span>
                  </div>
                `).join('')}
              </div>
            </div>

            <!-- Temporal Analysis (if dates available) -->
            ${analytics.temporalData.length > 0 ? `
              <div class="analytics-section full-width">
                <h3>Timeline Activity</h3>
                <div id="timeline-chart"></div>
              </div>
            ` : ''}
          </div>
        </div>
        <div class="modal-footer">
          <button id="export-analytics" class="btn-primary">Export Report</button>
          <button id="export-analytics-csv" class="btn-secondary">Export CSV</button>
          <button class="close-modal btn-secondary">Close</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    // Set up event listeners
    modal.querySelector('#export-analytics').addEventListener('click', () => {
      this.exportAnalyticsReport(analytics, insights);
    });

    modal.querySelector('#export-analytics-csv').addEventListener('click', () => {
      this.exportAnalyticsCSV(analytics);
    });

    modal.querySelectorAll('.close-modal').forEach(btn => {
      btn.addEventListener('click', () => modal.remove());
    });

    // Render timeline if data available
    if (analytics.temporalData.length > 0) {
      this.renderTimelineChart(analytics.temporalData, modal.querySelector('#timeline-chart'));
    }

    logger.info('Analytics dashboard shown');
  }

  /**
   * Computes all analytics
   * @returns {Object} Analytics data
   */
  computeAnalytics() {
    const graph = graphDataManager.graph;
    const stats = graphDataManager.getStatistics();

    // Entity type distribution
    const typeDistribution = {};
    graph.nodes.forEach(node => {
      typeDistribution[node.type] = (typeDistribution[node.type] || 0) + 1;
    });

    // Relationship status distribution
    const relationshipStatus = {};
    graph.edges.forEach(edge => {
      const status = edge.properties.status || 'unknown';
      relationshipStatus[status] = (relationshipStatus[status] || 0) + 1;
    });

    // Top entities by various metrics
    const topByDegree = [...graph.nodes]
      .sort((a, b) => b.metrics.degree - a.metrics.degree);

    const topByPageRank = [...graph.nodes]
      .sort((a, b) => b.metrics.pageRank - a.metrics.pageRank);

    const topByBetweenness = [...graph.nodes]
      .sort((a, b) => b.metrics.betweenness - a.metrics.betweenness);

    const topByCloseness = [...graph.nodes]
      .sort((a, b) => b.metrics.closeness - a.metrics.closeness);

    // Temporal data (if available)
    const temporalData = this.extractTemporalData(graph);

    // Community analysis
    const communityAnalysis = this.analyzeCommunities(graph);

    return {
      ...stats,
      typeDistribution,
      relationshipStatus,
      topByDegree,
      topByPageRank,
      topByBetweenness,
      topByCloseness,
      temporalData,
      communityAnalysis
    };
  }

  /**
   * Generates insights from analytics
   * @param {Object} analytics - Analytics data
   * @returns {Array} Insights
   */
  generateInsights(analytics) {
    const insights = [];

    // Network density insight
    if (analytics.density < 0.1) {
      insights.push({
        type: 'info',
        text: `This is a sparse network (${(analytics.density * 100).toFixed(1)}% density). Most entities have few connections.`
      });
    } else if (analytics.density > 0.5) {
      insights.push({
        type: 'warning',
        text: `This is a dense network (${(analytics.density * 100).toFixed(1)}% density). Most entities are highly interconnected.`
      });
    }

    // Hub detection
    const topHub = analytics.topByDegree[0];
    if (topHub && topHub.metrics.degree > analytics.avgDegree * 3) {
      insights.push({
        type: 'important',
        text: `"${topHub.label}" is a major hub with ${topHub.metrics.degree} connections (${(topHub.metrics.degree / analytics.avgDegree).toFixed(1)}x average).`
      });
    }

    // Bridge detection
    const topBridge = analytics.topByBetweenness[0];
    if (topBridge && topBridge.metrics.betweenness > 0.1) {
      insights.push({
        type: 'important',
        text: `"${topBridge.label}" is a critical bridge connecting different parts of the network.`
      });
    }

    // Community structure
    if (analytics.communities > 1) {
      insights.push({
        type: 'info',
        text: `The network has ${analytics.communities} distinct communities or clusters.`
      });
    }

    // Influencer detection
    const topInfluencer = analytics.topByPageRank[0];
    if (topInfluencer) {
      insights.push({
        type: 'important',
        text: `"${topInfluencer.label}" has the highest influence score, suggesting central importance to the network.`
      });
    }

    // Diameter insight
    if (analytics.diameter > 6) {
      insights.push({
        type: 'info',
        text: `The network has a large diameter (${analytics.diameter}), indicating some entities are far apart.`
      });
    } else if (analytics.diameter <= 3) {
      insights.push({
        type: 'info',
        text: `The network has a small diameter (${analytics.diameter}), indicating a "small world" structure.`
      });
    }

    // Entity type insights
    const dominantType = Object.entries(analytics.typeDistribution)
      .sort((a, b) => b[1] - a[1])[0];
    
    if (dominantType) {
      const percentage = (dominantType[1] / analytics.nodeCount * 100).toFixed(0);
      insights.push({
        type: 'info',
        text: `${dominantType[0]} entities dominate the network (${percentage}%).`
      });
    }

    // Relationship status insights
    const confirmedRels = analytics.relationshipStatus.confirmed || 0;
    const suspectedRels = analytics.relationshipStatus.suspected || 0;
    
    if (suspectedRels > confirmedRels) {
      insights.push({
        type: 'warning',
        text: `More relationships are suspected (${suspectedRels}) than confirmed (${confirmedRels}). Further investigation may be needed.`
      });
    }

    return insights;
  }

  /**
   * Extracts temporal data from graph
   * @param {Object} graph - Graph data
   * @returns {Array} Temporal data points
   */
  extractTemporalData(graph) {
    const data = [];

    // Extract dates from nodes
    graph.nodes.forEach(node => {
      if (node.properties.date) {
        data.push({
          date: new Date(node.properties.date),
          type: 'node',
          label: node.label
        });
      }
    });

    // Extract dates from edges
    graph.edges.forEach(edge => {
      if (edge.properties.startDate) {
        data.push({
          date: new Date(edge.properties.startDate),
          type: 'edge_start',
          label: edge.label
        });
      }
      if (edge.properties.endDate) {
        data.push({
          date: new Date(edge.properties.endDate),
          type: 'edge_end',
          label: edge.label
        });
      }
    });

    return data.sort((a, b) => a.date - b.date);
  }

  /**
   * Analyzes communities
   * @param {Object} graph - Graph data
   * @returns {Array} Community analysis
   */
  analyzeCommunities(graph) {
    return graph.communities.map(community => {
      const nodes = community.nodes.map(id => 
        graph.nodes.find(n => n.id === id)
      ).filter(Boolean);

      // Compute community metrics
      const types = {};
      nodes.forEach(node => {
        types[node.type] = (types[node.type] || 0) + 1;
      });

      const dominantType = Object.entries(types)
        .sort((a, b) => b[1] - a[1])[0];

      return {
        id: community.id,
        size: community.size,
        dominantType: dominantType ? dominantType[0] : 'unknown',
        typeDistribution: types
      };
    });
  }

  /**
   * Renders timeline chart
   * @param {Array} data - Temporal data
   * @param {HTMLElement} container - Container element
   */
  renderTimelineChart(data, container) {
    if (!container || data.length === 0) return;

    // Simple timeline visualization
    const years = {};
    data.forEach(point => {
      const year = point.date.getFullYear();
      years[year] = (years[year] || 0) + 1;
    });

    const maxCount = Math.max(...Object.values(years));

    const html = Object.entries(years)
      .sort((a, b) => a[0] - b[0])
      .map(([year, count]) => `
        <div class="timeline-bar">
          <div class="year">${year}</div>
          <div class="bar-container">
            <div class="bar" style="width: ${(count / maxCount * 100)}%"></div>
            <span class="count">${count} events</span>
          </div>
        </div>
      `).join('');

    container.innerHTML = html;
  }

  /**
   * Gets insight icon
   * @param {string} type - Insight type
   * @returns {string} Icon
   */
  getInsightIcon(type) {
    const icons = {
      info: 'ℹ️',
      warning: '⚠️',
      important: '⭐',
      success: '✅'
    };
    return icons[type] || 'ℹ️';
  }

  /**
   * Exports analytics report
   * @param {Object} analytics - Analytics data
   * @param {Array} insights - Insights
   */
  exportAnalyticsReport(analytics, insights) {
    const report = this.generateMarkdownReport(analytics, insights);

    const blob = new Blob([report], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = `network-analytics-${Date.now()}.md`;
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 100);

    logger.info('Analytics report exported');
  }

  /**
   * Generates markdown report
   * @param {Object} analytics - Analytics data
   * @param {Array} insights - Insights
   * @returns {string} Markdown report
   */
  generateMarkdownReport(analytics, insights) {
    let md = '# Network Analytics Report\n\n';
    md += `Generated: ${new Date().toLocaleString()}\n\n`;

    md += '## Overview\n\n';
    md += `- **Entities**: ${analytics.nodeCount}\n`;
    md += `- **Relationships**: ${analytics.edgeCount}\n`;
    md += `- **Density**: ${(analytics.density * 100).toFixed(2)}%\n`;
    md += `- **Average Connections**: ${analytics.avgDegree.toFixed(2)}\n`;
    md += `- **Communities**: ${analytics.communities}\n`;
    md += `- **Diameter**: ${analytics.diameter}\n`;
    md += `- **Average Path Length**: ${analytics.avgPathLength.toFixed(2)}\n\n`;

    md += '## Key Insights\n\n';
    insights.forEach(insight => {
      md += `- ${insight.text}\n`;
    });
    md += '\n';

    md += '## Top 10 Most Connected Entities\n\n';
    md += '| Rank | Entity | Connections |\n';
    md += '|------|--------|-------------|\n';
    analytics.topByDegree.slice(0, 10).forEach((node, i) => {
      md += `| ${i + 1} | ${node.label} | ${node.metrics.degree} |\n`;
    });
    md += '\n';

    md += '## Top 10 Most Influential (PageRank)\n\n';
    md += '| Rank | Entity | Score |\n';
    md += '|------|--------|-------|\n';
    analytics.topByPageRank.slice(0, 10).forEach((node, i) => {
      md += `| ${i + 1} | ${node.label} | ${(node.metrics.pageRank * 100).toFixed(2)}% |\n`;
    });
    md += '\n';

    md += '## Top 10 Key Bridges (Betweenness)\n\n';
    md += '| Rank | Entity | Score |\n';
    md += '|------|--------|-------|\n';
    analytics.topByBetweenness.slice(0, 10).forEach((node, i) => {
      md += `| ${i + 1} | ${node.label} | ${(node.metrics.betweenness * 100).toFixed(2)}% |\n`;
    });
    md += '\n';

    md += '## Entity Type Distribution\n\n';
    md += '| Type | Count | Percentage |\n';
    md += '|------|-------|------------|\n';
    Object.entries(analytics.typeDistribution)
      .sort((a, b) => b[1] - a[1])
      .forEach(([type, count]) => {
        md += `| ${type} | ${count} | ${(count / analytics.nodeCount * 100).toFixed(1)}% |\n`;
      });
    md += '\n';

    md += '## Relationship Status Distribution\n\n';
    md += '| Status | Count | Percentage |\n';
    md += '|--------|-------|------------|\n';
    Object.entries(analytics.relationshipStatus)
      .sort((a, b) => b[1] - a[1])
      .forEach(([status, count]) => {
        md += `| ${status} | ${count} | ${(count / analytics.edgeCount * 100).toFixed(1)}% |\n`;
      });
    md += '\n';

    return md;
  }

  /**
   * Exports analytics as CSV
   * @param {Object} analytics - Analytics data
   */
  exportAnalyticsCSV(analytics) {
    let csv = 'Entity,Type,Degree,PageRank,Betweenness,Closeness,Clustering\n';

    graphDataManager.graph.nodes.forEach(node => {
      csv += `"${node.label}",${node.type},${node.metrics.degree},${node.metrics.pageRank},${node.metrics.betweenness},${node.metrics.closeness},${node.metrics.clustering}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = `network-metrics-${Date.now()}.csv`;
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 100);

    logger.info('Analytics CSV exported');
  }

  /**
   * Generates full report
   */
  async generateReport() {
    const analytics = this.computeAnalytics();
    const insights = this.generateInsights(analytics);

    // Generate comprehensive report
    const report = this.generateMarkdownReport(analytics, insights);

    // Save to file
    const blob = new Blob([report], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = `network-report-${Date.now()}.md`;
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 100);

    logger.info('Full report generated');
  }
}

// Export singleton instance
export const analyticsManager = new AnalyticsManager();
export default analyticsManager;
