/**
 * Bulk Operations Module
 * Handles CSV import/export and batch editing operations
 */

import { logger } from '../utils/logger.js';
import { stateManager } from './state.js';
import { entityManager } from './entities.js';
import { relationshipManager } from './relationships.js';
import { historyManager } from './history.js';
import { sanitizeString, validateEntityName } from '../utils/sanitizer.js';

class BulkOperationsManager {
  constructor() {
    this.selectedEntities = new Set();
    this.selectedRelationships = new Set();
  }

  /**
   * Initializes bulk operations
   */
  initialize() {
    this.setupEventListeners();
    logger.info('Bulk operations initialized');
  }

  /**
   * Sets up event listeners
   */
  setupEventListeners() {
    // CSV import buttons
    const importEntitiesBtn = document.getElementById('import-entities-csv');
    const importRelationshipsBtn = document.getElementById('import-relationships-csv');
    
    if (importEntitiesBtn) {
      importEntitiesBtn.addEventListener('click', () => this.importEntitiesCSV());
    }
    
    if (importRelationshipsBtn) {
      importRelationshipsBtn.addEventListener('click', () => this.importRelationshipsCSV());
    }

    // CSV export buttons
    const exportEntitiesBtn = document.getElementById('export-entities-csv');
    const exportRelationshipsBtn = document.getElementById('export-relationships-csv');
    
    if (exportEntitiesBtn) {
      exportEntitiesBtn.addEventListener('click', () => this.exportEntitiesCSV());
    }
    
    if (exportRelationshipsBtn) {
      exportRelationshipsBtn.addEventListener('click', () => this.exportRelationshipsCSV());
    }

    // Batch edit button
    const batchEditBtn = document.getElementById('batch-edit');
    if (batchEditBtn) {
      batchEditBtn.addEventListener('click', () => this.showBatchEditModal());
    }

    // Batch delete button
    const batchDeleteBtn = document.getElementById('batch-delete');
    if (batchDeleteBtn) {
      batchDeleteBtn.addEventListener('click', () => this.batchDelete());
    }
  }

  /**
   * Imports entities from CSV file
   */
  async importEntitiesCSV() {
    try {
      const file = await this.selectFile('.csv');
      if (!file) return;

      const text = await file.text();
      const entities = this.parseEntitiesCSV(text);

      if (entities.length === 0) {
        alert('No valid entities found in CSV file');
        return;
      }

      // Confirm import
      const confirmed = confirm(`Import ${entities.length} entities?`);
      if (!confirmed) return;

      // Import entities
      let imported = 0;
      let skipped = 0;

      entities.forEach(entity => {
        const result = entityManager.addEntity(
          entity.name,
          entity.type,
          entity.importance,
          entity.date,
          entity.description
        );

        if (result.success) {
          imported++;
        } else {
          skipped++;
          logger.warn(`Skipped entity: ${entity.name} - ${result.error}`);
        }
      });

      historyManager.takeSnapshot(`Imported ${imported} entities from CSV`);

      alert(`Import complete!\nImported: ${imported}\nSkipped: ${skipped}`);
      logger.info(`Imported ${imported} entities from CSV`);

    } catch (error) {
      logger.error('Failed to import entities CSV:', error);
      alert('Failed to import CSV file. Please check the format.');
    }
  }

  /**
   * Parses entities from CSV text
   * @param {string} text - CSV text
   * @returns {Array} Array of entity objects
   */
  parseEntitiesCSV(text) {
    const lines = text.split('\n').filter(line => line.trim());
    if (lines.length < 2) return [];

    // Parse header
    const header = lines[0].split(',').map(h => h.trim().toLowerCase());
    
    // Expected columns: name, type, importance, date, description
    const nameIdx = header.indexOf('name');
    const typeIdx = header.indexOf('type');
    const importanceIdx = header.indexOf('importance');
    const dateIdx = header.indexOf('date');
    const descIdx = header.indexOf('description');

    if (nameIdx === -1) {
      throw new Error('CSV must have a "name" column');
    }

    const entities = [];

    // Parse rows
    for (let i = 1; i < lines.length; i++) {
      const values = this.parseCSVLine(lines[i]);
      
      if (values.length === 0) continue;

      const entity = {
        name: values[nameIdx] || '',
        type: typeIdx >= 0 ? values[typeIdx] : 'person',
        importance: importanceIdx >= 0 ? parseFloat(values[importanceIdx]) : 0.5,
        date: dateIdx >= 0 ? values[dateIdx] : '',
        description: descIdx >= 0 ? values[descIdx] : ''
      };

      // Validate
      if (entity.name && entity.name.length >= 2) {
        entities.push(entity);
      }
    }

    return entities;
  }

  /**
   * Imports relationships from CSV file
   */
  async importRelationshipsCSV() {
    try {
      const file = await this.selectFile('.csv');
      if (!file) return;

      const text = await file.text();
      const relationships = this.parseRelationshipsCSV(text);

      if (relationships.length === 0) {
        alert('No valid relationships found in CSV file');
        return;
      }

      // Confirm import
      const confirmed = confirm(`Import ${relationships.length} relationships?`);
      if (!confirmed) return;

      // Import relationships
      let imported = 0;
      let skipped = 0;

      relationships.forEach(rel => {
        const result = relationshipManager.addRelationship(
          rel.source,
          rel.target,
          rel.label,
          rel.status,
          rel.directional,
          rel.startDate,
          rel.endDate
        );

        if (result.success) {
          imported++;
        } else {
          skipped++;
          logger.warn(`Skipped relationship: ${rel.source} -> ${rel.target} - ${result.error}`);
        }
      });

      historyManager.takeSnapshot(`Imported ${imported} relationships from CSV`);

      alert(`Import complete!\nImported: ${imported}\nSkipped: ${skipped}`);
      logger.info(`Imported ${imported} relationships from CSV`);

    } catch (error) {
      logger.error('Failed to import relationships CSV:', error);
      alert('Failed to import CSV file. Please check the format.');
    }
  }

  /**
   * Parses relationships from CSV text
   * @param {string} text - CSV text
   * @returns {Array} Array of relationship objects
   */
  parseRelationshipsCSV(text) {
    const lines = text.split('\n').filter(line => line.trim());
    if (lines.length < 2) return [];

    // Parse header
    const header = lines[0].split(',').map(h => h.trim().toLowerCase());
    
    // Expected columns: source, target, label, status, directional, start_date, end_date
    const sourceIdx = header.indexOf('source');
    const targetIdx = header.indexOf('target');
    const labelIdx = header.indexOf('label');
    const statusIdx = header.indexOf('status');
    const directionalIdx = header.indexOf('directional');
    const startDateIdx = header.indexOf('start_date') >= 0 ? header.indexOf('start_date') : header.indexOf('startdate');
    const endDateIdx = header.indexOf('end_date') >= 0 ? header.indexOf('end_date') : header.indexOf('enddate');

    if (sourceIdx === -1 || targetIdx === -1) {
      throw new Error('CSV must have "source" and "target" columns');
    }

    const relationships = [];

    // Parse rows
    for (let i = 1; i < lines.length; i++) {
      const values = this.parseCSVLine(lines[i]);
      
      if (values.length === 0) continue;

      const relationship = {
        source: values[sourceIdx] || '',
        target: values[targetIdx] || '',
        label: labelIdx >= 0 ? values[labelIdx] : '',
        status: statusIdx >= 0 ? values[statusIdx] : 'confirmed',
        directional: directionalIdx >= 0 ? values[directionalIdx].toLowerCase() === 'true' : false,
        startDate: startDateIdx >= 0 ? values[startDateIdx] : '',
        endDate: endDateIdx >= 0 ? values[endDateIdx] : ''
      };

      // Validate
      if (relationship.source && relationship.target) {
        relationships.push(relationship);
      }
    }

    return relationships;
  }

  /**
   * Parses a CSV line handling quoted values
   * @param {string} line - CSV line
   * @returns {Array} Array of values
   */
  parseCSVLine(line) {
    const values = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];

      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        values.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }

    values.push(current.trim());
    return values;
  }

  /**
   * Exports entities to CSV file
   */
  exportEntitiesCSV() {
    try {
      const nodes = stateManager.get('nodes');
      
      if (!nodes || nodes.length === 0) {
        alert('No entities to export');
        return;
      }

      // Build CSV
      const header = 'name,type,importance,date,description';
      const rows = nodes.map(node => {
        return [
          this.escapeCSV(node.name),
          this.escapeCSV(node.type),
          node.importance || 0.5,
          this.escapeCSV(node.date || ''),
          this.escapeCSV(node.description || '')
        ].join(',');
      });

      const csv = [header, ...rows].join('\n');

      // Download
      this.downloadFile(csv, 'entities.csv', 'text/csv');

      logger.info('Entities exported to CSV');

    } catch (error) {
      logger.error('Failed to export entities CSV:', error);
      alert('Failed to export CSV file');
    }
  }

  /**
   * Exports relationships to CSV file
   */
  exportRelationshipsCSV() {
    try {
      const links = stateManager.get('links');
      
      if (!links || links.length === 0) {
        alert('No relationships to export');
        return;
      }

      // Build CSV
      const header = 'source,target,label,status,directional,start_date,end_date';
      const rows = links.map(link => {
        const sourceName = link.source.name || link.source;
        const targetName = link.target.name || link.target;
        
        return [
          this.escapeCSV(sourceName),
          this.escapeCSV(targetName),
          this.escapeCSV(link.label || ''),
          this.escapeCSV(link.status || 'confirmed'),
          link.directional || false,
          this.escapeCSV(link.startDate || ''),
          this.escapeCSV(link.endDate || '')
        ].join(',');
      });

      const csv = [header, ...rows].join('\n');

      // Download
      this.downloadFile(csv, 'relationships.csv', 'text/csv');

      logger.info('Relationships exported to CSV');

    } catch (error) {
      logger.error('Failed to export relationships CSV:', error);
      alert('Failed to export CSV file');
    }
  }

  /**
   * Escapes a value for CSV
   * @param {string} value - Value to escape
   * @returns {string} Escaped value
   */
  escapeCSV(value) {
    if (typeof value !== 'string') {
      return value;
    }

    if (value.includes(',') || value.includes('"') || value.includes('\n')) {
      return `"${value.replace(/"/g, '""')}"`;
    }

    return value;
  }

  /**
   * Shows batch edit modal
   */
  showBatchEditModal() {
    if (this.selectedEntities.size === 0) {
      alert('Please select entities to edit');
      return;
    }

    // This would show a modal for batch editing
    // Implementation depends on UI framework
    logger.info('Show batch edit modal for', this.selectedEntities.size, 'entities');
  }

  /**
   * Batch deletes selected entities
   */
  batchDelete() {
    if (this.selectedEntities.size === 0 && this.selectedRelationships.size === 0) {
      alert('Please select items to delete');
      return;
    }

    const entityCount = this.selectedEntities.size;
    const relationshipCount = this.selectedRelationships.size;

    const confirmed = confirm(
      `Delete ${entityCount} entities and ${relationshipCount} relationships?`
    );

    if (!confirmed) return;

    // Delete entities
    this.selectedEntities.forEach(entityId => {
      entityManager.deleteEntity(entityId);
    });

    // Delete relationships
    this.selectedRelationships.forEach(relationshipId => {
      relationshipManager.deleteRelationship(relationshipId);
    });

    // Clear selections
    this.selectedEntities.clear();
    this.selectedRelationships.clear();

    historyManager.takeSnapshot(`Batch deleted ${entityCount} entities and ${relationshipCount} relationships`);

    logger.info('Batch delete complete');
  }

  /**
   * Selects a file using file input
   * @param {string} accept - File type filter
   * @returns {Promise<File>} Selected file
   */
  selectFile(accept = '*') {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = accept;

      input.onchange = (e) => {
        const file = e.target.files[0];
        resolve(file);
      };

      input.click();
    });
  }

  /**
   * Downloads a file
   * @param {string} content - File content
   * @param {string} filename - File name
   * @param {string} mimeType - MIME type
   */
  downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    link.href = url;
    link.download = filename;
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 100);
  }
}

// Export singleton instance
export const bulkOperationsManager = new BulkOperationsManager();
export default bulkOperationsManager;
