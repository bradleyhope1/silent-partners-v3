/**
 * Graph Data Structure Module
 * Provides powerful graph data structure with analysis capabilities
 * Supports multiple export formats for advanced use cases
 */

import { logger } from '../utils/logger.js';
import { stateManager } from './state.js';

class GraphDataManager {
  constructor() {
    this.graph = null;
  }

  /**
   * Initializes graph data manager
   */
  initialize() {
    this.buildGraphStructure();
    this.setupEventListeners();
    logger.info('Graph data manager initialized');
  }

  /**
   * Builds graph structure from current network data
   */
  buildGraphStructure() {
    const nodes = stateManager.get('nodes') || [];
    const links = stateManager.get('links') || [];

    this.graph = {
      // Metadata
      metadata: {
        created: new Date().toISOString(),
        modified: new Date().toISOString(),
        version: '1.0',
        nodeCount: nodes.length,
        edgeCount: links.length,
        directed: false
      },

      // Nodes with full properties
      nodes: nodes.map(node => ({
        id: node.id,
        label: node.name,
        type: node.type,
        properties: {
          importance: node.importance || 0.5,
          date: node.date || null,
          description: node.description || '',
          x: node.x,
          y: node.y,
          // Additional metadata
          createdAt: node.createdAt || new Date().toISOString(),
          modifiedAt: node.modifiedAt || new Date().toISOString()
        },
        // Graph metrics (computed)
        metrics: {
          degree: 0,
          inDegree: 0,
          outDegree: 0,
          betweenness: 0,
          closeness: 0,
          eigenvector: 0,
          pageRank: 0,
          clustering: 0
        },
        // Cluster/community assignment
        cluster: null,
        community: null
      })),

      // Edges with full properties
      edges: links.map((link, index) => ({
        id: link.id || `edge-${index}`,
        source: link.source.id || link.source,
        target: link.target.id || link.target,
        label: link.label || '',
        type: link.type || 'relationship',
        properties: {
          status: link.status || 'confirmed',
          directional: link.directional || false,
          weight: link.weight || 1.0,
          startDate: link.startDate || null,
          endDate: link.endDate || null,
          description: link.description || '',
          // Additional metadata
          createdAt: link.createdAt || new Date().toISOString(),
          modifiedAt: link.modifiedAt || new Date().toISOString()
        }
      })),

      // Adjacency list for fast lookups
      adjacencyList: {},

      // Adjacency matrix
      adjacencyMatrix: [],

      // Communities/clusters
      communities: [],

      // Paths cache
      paths: {}
    };

    // Build adjacency structures
    this.buildAdjacencyList();
    this.buildAdjacencyMatrix();

    // Compute metrics
    this.computeAllMetrics();

    // Detect communities
    this.detectCommunities();

    logger.debug('Graph structure built:', {
      nodes: this.graph.nodes.length,
      edges: this.graph.edges.length
    });
  }

  /**
   * Builds adjacency list representation
   */
  buildAdjacencyList() {
    this.graph.adjacencyList = {};

    // Initialize
    this.graph.nodes.forEach(node => {
      this.graph.adjacencyList[node.id] = {
        outgoing: [],
        incoming: [],
        all: []
      };
    });

    // Populate
    this.graph.edges.forEach(edge => {
      const { source, target, properties } = edge;

      // Add to source's outgoing
      this.graph.adjacencyList[source].outgoing.push({
        node: target,
        edge: edge.id,
        weight: properties.weight
      });

      // Add to target's incoming
      this.graph.adjacencyList[target].incoming.push({
        node: source,
        edge: edge.id,
        weight: properties.weight
      });

      // Add to both 'all' (undirected)
      this.graph.adjacencyList[source].all.push({
        node: target,
        edge: edge.id,
        weight: properties.weight
      });

      this.graph.adjacencyList[target].all.push({
        node: source,
        edge: edge.id,
        weight: properties.weight
      });
    });
  }

  /**
   * Builds adjacency matrix representation
   */
  buildAdjacencyMatrix() {
    const n = this.graph.nodes.length;
    const nodeIndexMap = {};

    // Create index map
    this.graph.nodes.forEach((node, i) => {
      nodeIndexMap[node.id] = i;
    });

    // Initialize matrix
    this.graph.adjacencyMatrix = Array(n).fill(null).map(() => Array(n).fill(0));

    // Populate matrix
    this.graph.edges.forEach(edge => {
      const i = nodeIndexMap[edge.source];
      const j = nodeIndexMap[edge.target];
      const weight = edge.properties.weight;

      this.graph.adjacencyMatrix[i][j] = weight;
      
      // If undirected
      if (!edge.properties.directional) {
        this.graph.adjacencyMatrix[j][i] = weight;
      }
    });

    // Store index map
    this.graph.nodeIndexMap = nodeIndexMap;
  }

  /**
   * Computes all graph metrics
   */
  computeAllMetrics() {
    this.computeDegrees();
    this.computeBetweenness();
    this.computeCloseness();
    this.computePageRank();
    this.computeClustering();
  }

  /**
   * Computes degree centrality for all nodes
   */
  computeDegrees() {
    this.graph.nodes.forEach(node => {
      const adj = this.graph.adjacencyList[node.id];
      
      node.metrics.inDegree = adj.incoming.length;
      node.metrics.outDegree = adj.outgoing.length;
      node.metrics.degree = adj.all.length / 2; // Divide by 2 for undirected
    });
  }

  /**
   * Computes betweenness centrality (simplified)
   */
  computeBetweenness() {
    const n = this.graph.nodes.length;
    
    this.graph.nodes.forEach(node => {
      let betweenness = 0;
      
      // For each pair of other nodes
      this.graph.nodes.forEach(s => {
        if (s.id === node.id) return;
        
        this.graph.nodes.forEach(t => {
          if (t.id === node.id || t.id === s.id) return;
          
          // Check if node is on shortest path from s to t
          const pathThroughNode = this.isOnShortestPath(s.id, node.id, t.id);
          if (pathThroughNode) {
            betweenness += 1;
          }
        });
      });
      
      // Normalize
      node.metrics.betweenness = n > 2 ? betweenness / ((n - 1) * (n - 2)) : 0;
    });
  }

  /**
   * Computes closeness centrality
   */
  computeCloseness() {
    this.graph.nodes.forEach(node => {
      let totalDistance = 0;
      let reachableNodes = 0;

      this.graph.nodes.forEach(other => {
        if (other.id === node.id) return;

        const distance = this.shortestPathLength(node.id, other.id);
        if (distance < Infinity) {
          totalDistance += distance;
          reachableNodes++;
        }
      });

      node.metrics.closeness = reachableNodes > 0 
        ? reachableNodes / totalDistance 
        : 0;
    });
  }

  /**
   * Computes PageRank (simplified)
   */
  computePageRank(iterations = 20, dampingFactor = 0.85) {
    const n = this.graph.nodes.length;
    
    // Initialize
    this.graph.nodes.forEach(node => {
      node.metrics.pageRank = 1 / n;
    });

    // Iterate
    for (let iter = 0; iter < iterations; iter++) {
      const newRanks = {};

      this.graph.nodes.forEach(node => {
        let rank = (1 - dampingFactor) / n;

        // Sum contributions from incoming neighbors
        const incoming = this.graph.adjacencyList[node.id].incoming;
        incoming.forEach(({ node: sourceId }) => {
          const source = this.graph.nodes.find(n => n.id === sourceId);
          const outDegree = this.graph.adjacencyList[sourceId].outgoing.length;
          
          if (outDegree > 0) {
            rank += dampingFactor * (source.metrics.pageRank / outDegree);
          }
        });

        newRanks[node.id] = rank;
      });

      // Update ranks
      this.graph.nodes.forEach(node => {
        node.metrics.pageRank = newRanks[node.id];
      });
    }
  }

  /**
   * Computes clustering coefficient
   */
  computeClustering() {
    this.graph.nodes.forEach(node => {
      const neighbors = this.graph.adjacencyList[node.id].all.map(n => n.node);
      const k = neighbors.length;

      if (k < 2) {
        node.metrics.clustering = 0;
        return;
      }

      // Count edges between neighbors
      let edgeCount = 0;
      for (let i = 0; i < neighbors.length; i++) {
        for (let j = i + 1; j < neighbors.length; j++) {
          if (this.hasEdge(neighbors[i], neighbors[j])) {
            edgeCount++;
          }
        }
      }

      // Clustering coefficient
      node.metrics.clustering = (2 * edgeCount) / (k * (k - 1));
    });
  }

  /**
   * Detects communities using simple algorithm
   */
  detectCommunities() {
    // Simple community detection based on connected components
    const visited = new Set();
    let communityId = 0;

    this.graph.nodes.forEach(node => {
      if (visited.has(node.id)) return;

      // BFS to find connected component
      const community = [];
      const queue = [node.id];
      visited.add(node.id);

      while (queue.length > 0) {
        const current = queue.shift();
        community.push(current);

        const neighbors = this.graph.adjacencyList[current].all;
        neighbors.forEach(({ node: neighborId }) => {
          if (!visited.has(neighborId)) {
            visited.add(neighborId);
            queue.push(neighborId);
          }
        });
      }

      // Assign community
      community.forEach(nodeId => {
        const n = this.graph.nodes.find(node => node.id === nodeId);
        if (n) {
          n.community = communityId;
        }
      });

      this.graph.communities.push({
        id: communityId,
        nodes: community,
        size: community.length
      });

      communityId++;
    });

    logger.debug('Communities detected:', this.graph.communities.length);
  }

  /**
   * Checks if there's an edge between two nodes
   */
  hasEdge(sourceId, targetId) {
    return this.graph.edges.some(edge => 
      (edge.source === sourceId && edge.target === targetId) ||
      (edge.source === targetId && edge.target === sourceId)
    );
  }

  /**
   * Finds shortest path length between two nodes
   */
  shortestPathLength(sourceId, targetId) {
    if (sourceId === targetId) return 0;

    const visited = new Set([sourceId]);
    const queue = [{ node: sourceId, distance: 0 }];

    while (queue.length > 0) {
      const { node, distance } = queue.shift();

      const neighbors = this.graph.adjacencyList[node].all;
      for (const { node: neighborId } of neighbors) {
        if (neighborId === targetId) {
          return distance + 1;
        }

        if (!visited.has(neighborId)) {
          visited.add(neighborId);
          queue.push({ node: neighborId, distance: distance + 1 });
        }
      }
    }

    return Infinity; // No path found
  }

  /**
   * Checks if node is on shortest path between source and target
   */
  isOnShortestPath(sourceId, nodeId, targetId) {
    const distSN = this.shortestPathLength(sourceId, nodeId);
    const distNT = this.shortestPathLength(nodeId, targetId);
    const distST = this.shortestPathLength(sourceId, targetId);

    return distSN + distNT === distST;
  }

  /**
   * Sets up event listeners
   */
  setupEventListeners() {
    // Rebuild graph when data changes
    stateManager.subscribe('nodesChanged', () => {
      this.buildGraphStructure();
    });

    stateManager.subscribe('linksChanged', () => {
      this.buildGraphStructure();
    });
  }

  /**
   * Exports graph in various formats
   */
  exportGraph(format) {
    switch (format) {
      case 'json':
        return this.exportJSON();
      case 'graphml':
        return this.exportGraphML();
      case 'gexf':
        return this.exportGEXF();
      case 'cytoscape':
        return this.exportCytoscape();
      case 'neo4j':
        return this.exportNeo4j();
      case 'networkx':
        return this.exportNetworkX();
      case 'adjacency-matrix':
        return this.exportAdjacencyMatrix();
      case 'edge-list':
        return this.exportEdgeList();
      default:
        logger.error('Unknown export format:', format);
        return null;
    }
  }

  /**
   * Exports as JSON (full structure)
   */
  exportJSON() {
    return JSON.stringify(this.graph, null, 2);
  }

  /**
   * Exports as GraphML (XML format for graph tools)
   */
  exportGraphML() {
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += '<graphml xmlns="http://graphml.graphdrawing.org/xmlns">\n';
    xml += '  <graph id="G" edgedefault="undirected">\n';

    // Nodes
    this.graph.nodes.forEach(node => {
      xml += `    <node id="${node.id}">\n`;
      xml += `      <data key="label">${this.escapeXML(node.label)}</data>\n`;
      xml += `      <data key="type">${node.type}</data>\n`;
      xml += `      <data key="importance">${node.properties.importance}</data>\n`;
      xml += `    </node>\n`;
    });

    // Edges
    this.graph.edges.forEach(edge => {
      xml += `    <edge source="${edge.source}" target="${edge.target}">\n`;
      xml += `      <data key="label">${this.escapeXML(edge.label)}</data>\n`;
      xml += `      <data key="weight">${edge.properties.weight}</data>\n`;
      xml += `    </edge>\n`;
    });

    xml += '  </graph>\n';
    xml += '</graphml>';

    return xml;
  }

  /**
   * Exports as GEXF (Gephi format)
   */
  exportGEXF() {
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += '<gexf xmlns="http://www.gexf.net/1.2draft" version="1.2">\n';
    xml += '  <graph mode="static" defaultedgetype="undirected">\n';
    xml += '    <nodes>\n';

    this.graph.nodes.forEach(node => {
      xml += `      <node id="${node.id}" label="${this.escapeXML(node.label)}">\n`;
      xml += '        <attvalues>\n';
      xml += `          <attvalue for="type" value="${node.type}"/>\n`;
      xml += `          <attvalue for="importance" value="${node.properties.importance}"/>\n`;
      xml += '        </attvalues>\n';
      xml += '      </node>\n';
    });

    xml += '    </nodes>\n';
    xml += '    <edges>\n';

    this.graph.edges.forEach((edge, i) => {
      xml += `      <edge id="${i}" source="${edge.source}" target="${edge.target}" weight="${edge.properties.weight}"/>\n`;
    });

    xml += '    </edges>\n';
    xml += '  </graph>\n';
    xml += '</gexf>';

    return xml;
  }

  /**
   * Exports for Cytoscape.js
   */
  exportCytoscape() {
    return JSON.stringify({
      elements: {
        nodes: this.graph.nodes.map(node => ({
          data: {
            id: node.id,
            label: node.label,
            type: node.type,
            ...node.properties
          }
        })),
        edges: this.graph.edges.map(edge => ({
          data: {
            id: edge.id,
            source: edge.source,
            target: edge.target,
            label: edge.label,
            ...edge.properties
          }
        }))
      }
    }, null, 2);
  }

  /**
   * Exports as Neo4j Cypher queries
   */
  exportNeo4j() {
    let cypher = '// Create nodes\n';

    this.graph.nodes.forEach(node => {
      cypher += `CREATE (n${node.id}:${node.type} {id: "${node.id}", label: "${this.escapeCypher(node.label)}", importance: ${node.properties.importance}})\n`;
    });

    cypher += '\n// Create relationships\n';

    this.graph.edges.forEach(edge => {
      const relType = edge.label.toUpperCase().replace(/\s+/g, '_') || 'CONNECTED_TO';
      cypher += `MATCH (a {id: "${edge.source}"}), (b {id: "${edge.target}"})\n`;
      cypher += `CREATE (a)-[:${relType} {weight: ${edge.properties.weight}}]->(b)\n`;
    });

    return cypher;
  }

  /**
   * Exports as NetworkX Python code
   */
  exportNetworkX() {
    let python = 'import networkx as nx\nimport json\n\n';
    python += 'G = nx.Graph()\n\n';
    python += '# Add nodes\n';

    this.graph.nodes.forEach(node => {
      python += `G.add_node("${node.id}", label="${this.escapePython(node.label)}", type="${node.type}", importance=${node.properties.importance})\n`;
    });

    python += '\n# Add edges\n';

    this.graph.edges.forEach(edge => {
      python += `G.add_edge("${edge.source}", "${edge.target}", weight=${edge.properties.weight})\n`;
    });

    python += '\n# Compute metrics\n';
    python += 'degree_centrality = nx.degree_centrality(G)\n';
    python += 'betweenness_centrality = nx.betweenness_centrality(G)\n';
    python += 'closeness_centrality = nx.closeness_centrality(G)\n';
    python += 'pagerank = nx.pagerank(G)\n';

    return python;
  }

  /**
   * Exports adjacency matrix as CSV
   */
  exportAdjacencyMatrix() {
    const matrix = this.graph.adjacencyMatrix;
    const nodes = this.graph.nodes;

    let csv = ',' + nodes.map(n => n.label).join(',') + '\n';

    matrix.forEach((row, i) => {
      csv += nodes[i].label + ',' + row.join(',') + '\n';
    });

    return csv;
  }

  /**
   * Exports edge list as CSV
   */
  exportEdgeList() {
    let csv = 'source,target,weight,label,type\n';

    this.graph.edges.forEach(edge => {
      const source = this.graph.nodes.find(n => n.id === edge.source);
      const target = this.graph.nodes.find(n => n.id === edge.target);

      csv += `${source.label},${target.label},${edge.properties.weight},"${edge.label}",${edge.properties.status}\n`;
    });

    return csv;
  }

  /**
   * Escapes XML special characters
   */
  escapeXML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  /**
   * Escapes Cypher special characters
   */
  escapeCypher(str) {
    return String(str).replace(/"/g, '\\"');
  }

  /**
   * Escapes Python string special characters
   */
  escapePython(str) {
    return String(str).replace(/"/g, '\\"').replace(/\n/g, '\\n');
  }

  /**
   * Gets graph statistics
   */
  getStatistics() {
    return {
      nodeCount: this.graph.nodes.length,
      edgeCount: this.graph.edges.length,
      density: this.graph.nodes.length > 1 
        ? (2 * this.graph.edges.length) / (this.graph.nodes.length * (this.graph.nodes.length - 1))
        : 0,
      avgDegree: this.graph.nodes.reduce((sum, n) => sum + n.metrics.degree, 0) / this.graph.nodes.length,
      communities: this.graph.communities.length,
      diameter: this.computeDiameter(),
      avgPathLength: this.computeAvgPathLength()
    };
  }

  /**
   * Computes graph diameter
   */
  computeDiameter() {
    let maxDistance = 0;

    this.graph.nodes.forEach(source => {
      this.graph.nodes.forEach(target => {
        if (source.id !== target.id) {
          const distance = this.shortestPathLength(source.id, target.id);
          if (distance < Infinity && distance > maxDistance) {
            maxDistance = distance;
          }
        }
      });
    });

    return maxDistance;
  }

  /**
   * Computes average path length
   */
  computeAvgPathLength() {
    let totalDistance = 0;
    let pathCount = 0;

    this.graph.nodes.forEach(source => {
      this.graph.nodes.forEach(target => {
        if (source.id !== target.id) {
          const distance = this.shortestPathLength(source.id, target.id);
          if (distance < Infinity) {
            totalDistance += distance;
            pathCount++;
          }
        }
      });
    });

    return pathCount > 0 ? totalDistance / pathCount : 0;
  }
}

// Export singleton instance
export const graphDataManager = new GraphDataManager();
export default graphDataManager;
