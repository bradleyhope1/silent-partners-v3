/**
 * Annotations Module
 * Handles entity profiles, relationship details, and narrative annotations
 */

import { logger } from '../utils/logger.js';
import { stateManager } from './state.js';
import { sanitizeString, escapeHtml } from '../utils/sanitizer.js';
import { historyManager } from './history.js';

class AnnotationsManager {
  constructor() {
    this.entityProfiles = new Map();
    this.relationshipDetails = new Map();
    this.networkAnnotations = [];
  }

  /**
   * Initializes annotations
   */
  initialize() {
    this.setupEventListeners();
    this.loadAnnotations();
    logger.info('Annotations initialized');
  }

  /**
   * Sets up event listeners
   */
  setupEventListeners() {
    // Entity click to show profile
    stateManager.subscribe('entityClick', (entityId) => {
      if (entityId) {
        this.showEntityProfile(entityId);
      }
    });

    // Relationship click to show details
    stateManager.subscribe('relationshipClick', (relationshipId) => {
      if (relationshipId) {
        this.showRelationshipDetails(relationshipId);
      }
    });
  }

  /**
   * Shows entity profile panel
   * @param {string} entityId - Entity ID
   */
  showEntityProfile(entityId) {
    const nodes = stateManager.get('nodes');
    const entity = nodes.find(n => n.id === entityId);

    if (!entity) return;

    // Get or create profile
    let profile = this.entityProfiles.get(entityId);
    if (!profile) {
      profile = {
        biography: '',
        externalLinks: [],
        photoUrl: '',
        customFields: {}
      };
    }

    // Create profile panel
    const panel = this.createProfilePanel(entity, profile);
    
    // Show panel
    this.showSidePanel(panel);

    logger.debug('Entity profile shown:', entityId);
  }

  /**
   * Creates entity profile panel
   * @param {Object} entity - Entity object
   * @param {Object} profile - Profile data
   * @returns {HTMLElement} Panel element
   */
  createProfilePanel(entity, profile) {
    const panel = document.createElement('div');
    panel.className = 'entity-profile-panel';
    panel.innerHTML = `
      <div class="panel-header">
        <h2>${escapeHtml(entity.name)}</h2>
        <button class="close-panel" aria-label="Close">&times;</button>
      </div>
      
      <div class="panel-body">
        <div class="profile-section">
          <div class="profile-photo">
            ${profile.photoUrl ? 
              `<img src="${escapeHtml(profile.photoUrl)}" alt="${escapeHtml(entity.name)}">` :
              `<div class="photo-placeholder">${entity.name.charAt(0)}</div>`
            }
            <button class="upload-photo" title="Upload photo">📷</button>
          </div>
        </div>

        <div class="profile-section">
          <h3>Basic Information</h3>
          <dl>
            <dt>Type:</dt>
            <dd>${escapeHtml(entity.type)}</dd>
            
            <dt>Importance:</dt>
            <dd>${entity.importance || 0.5}</dd>
            
            ${entity.date ? `
              <dt>Date:</dt>
              <dd>${escapeHtml(entity.date)}</dd>
            ` : ''}
          </dl>
        </div>

        <div class="profile-section">
          <h3>Biography</h3>
          <textarea 
            id="entity-biography" 
            class="profile-textarea"
            placeholder="Add biography or description..."
            rows="5"
          >${escapeHtml(profile.biography || '')}</textarea>
        </div>

        <div class="profile-section">
          <h3>External Links</h3>
          <div id="external-links">
            ${profile.externalLinks.map((link, i) => `
              <div class="external-link">
                <input type="text" value="${escapeHtml(link.title)}" placeholder="Title" class="link-title" data-index="${i}">
                <input type="url" value="${escapeHtml(link.url)}" placeholder="URL" class="link-url" data-index="${i}">
                <button class="remove-link" data-index="${i}">×</button>
              </div>
            `).join('')}
          </div>
          <button id="add-external-link" class="btn-secondary">+ Add Link</button>
        </div>

        <div class="profile-section">
          <h3>Connections</h3>
          <div id="entity-connections">
            ${this.getEntityConnections(entity.id)}
          </div>
        </div>

        <div class="profile-section">
          <h3>Network Metrics</h3>
          <dl>
            <dt>Degree Centrality:</dt>
            <dd>${this.calculateDegreeCentrality(entity.id)}</dd>
            
            <dt>Betweenness:</dt>
            <dd>${this.calculateBetweenness(entity.id).toFixed(2)}</dd>
          </dl>
        </div>
      </div>

      <div class="panel-footer">
        <button id="save-profile" class="btn-primary">Save Profile</button>
        <button id="delete-entity" class="btn-danger">Delete Entity</button>
      </div>
    `;

    // Set up event listeners
    this.setupProfileEventListeners(panel, entity.id, profile);

    return panel;
  }

  /**
   * Sets up event listeners for profile panel
   */
  setupProfileEventListeners(panel, entityId, profile) {
    // Close button
    const closeBtn = panel.querySelector('.close-panel');
    closeBtn.addEventListener('click', () => this.closeSidePanel());

    // Save button
    const saveBtn = panel.querySelector('#save-profile');
    saveBtn.addEventListener('click', () => {
      const biography = panel.querySelector('#entity-biography').value;
      
      // Get external links
      const links = [];
      panel.querySelectorAll('.external-link').forEach(linkEl => {
        const title = linkEl.querySelector('.link-title').value;
        const url = linkEl.querySelector('.link-url').value;
        if (title && url) {
          links.push({ title, url });
        }
      });

      // Update profile
      this.entityProfiles.set(entityId, {
        ...profile,
        biography: sanitizeString(biography, 2000),
        externalLinks: links
      });

      this.saveAnnotations();
      this.closeSidePanel();

      historyManager.takeSnapshot('Updated entity profile');
      logger.info('Entity profile saved:', entityId);
    });

    // Delete button
    const deleteBtn = panel.querySelector('#delete-entity');
    deleteBtn.addEventListener('click', () => {
      const confirmed = confirm('Delete this entity and all its connections?');
      if (confirmed) {
        const { entityManager } = require('./entities.js');
        entityManager.deleteEntity(entityId);
        this.closeSidePanel();
      }
    });

    // Add link button
    const addLinkBtn = panel.querySelector('#add-external-link');
    addLinkBtn.addEventListener('click', () => {
      const linksContainer = panel.querySelector('#external-links');
      const index = linksContainer.querySelectorAll('.external-link').length;
      
      const linkEl = document.createElement('div');
      linkEl.className = 'external-link';
      linkEl.innerHTML = `
        <input type="text" placeholder="Title" class="link-title" data-index="${index}">
        <input type="url" placeholder="URL" class="link-url" data-index="${index}">
        <button class="remove-link" data-index="${index}">×</button>
      `;
      
      linksContainer.appendChild(linkEl);

      // Remove link listener
      linkEl.querySelector('.remove-link').addEventListener('click', () => {
        linkEl.remove();
      });
    });

    // Remove link buttons
    panel.querySelectorAll('.remove-link').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.target.closest('.external-link').remove();
      });
    });

    // Upload photo button
    const uploadPhotoBtn = panel.querySelector('.upload-photo');
    uploadPhotoBtn.addEventListener('click', async () => {
      const file = await this.selectFile('image/*');
      if (file) {
        const url = await this.uploadPhoto(file);
        if (url) {
          profile.photoUrl = url;
          this.entityProfiles.set(entityId, profile);
          this.saveAnnotations();
          
          // Update photo display
          const photoContainer = panel.querySelector('.profile-photo');
          photoContainer.querySelector('img, .photo-placeholder').remove();
          const img = document.createElement('img');
          img.src = url;
          img.alt = '';
          photoContainer.insertBefore(img, uploadPhotoBtn);
        }
      }
    });
  }

  /**
   * Shows relationship details panel
   * @param {string} relationshipId - Relationship ID
   */
  showRelationshipDetails(relationshipId) {
    const links = stateManager.get('links');
    const relationship = links.find(l => l.id === relationshipId);

    if (!relationship) return;

    // Get or create details
    let details = this.relationshipDetails.get(relationshipId);
    if (!details) {
      details = {
        description: '',
        sources: [],
        evidence: [],
        notes: '',
        confidence: 1.0
      };
    }

    // Create details panel
    const panel = this.createRelationshipPanel(relationship, details);
    
    // Show panel
    this.showSidePanel(panel);

    logger.debug('Relationship details shown:', relationshipId);
  }

  /**
   * Creates relationship details panel
   * @param {Object} relationship - Relationship object
   * @param {Object} details - Details data
   * @returns {HTMLElement} Panel element
   */
  createRelationshipPanel(relationship, details) {
    const sourceName = relationship.source.name || relationship.source;
    const targetName = relationship.target.name || relationship.target;

    const panel = document.createElement('div');
    panel.className = 'relationship-details-panel';
    panel.innerHTML = `
      <div class="panel-header">
        <h2>${escapeHtml(sourceName)} → ${escapeHtml(targetName)}</h2>
        <button class="close-panel" aria-label="Close">&times;</button>
      </div>
      
      <div class="panel-body">
        <div class="details-section">
          <h3>Relationship Information</h3>
          <dl>
            <dt>Type:</dt>
            <dd>${escapeHtml(relationship.label || 'Connection')}</dd>
            
            <dt>Status:</dt>
            <dd>${escapeHtml(relationship.status || 'confirmed')}</dd>
            
            ${relationship.startDate || relationship.endDate ? `
              <dt>Period:</dt>
              <dd>${escapeHtml(relationship.startDate || '?')} - ${escapeHtml(relationship.endDate || 'present')}</dd>
            ` : ''}
            
            <dt>Directional:</dt>
            <dd>${relationship.directional ? 'Yes' : 'No'}</dd>
          </dl>
        </div>

        <div class="details-section">
          <h3>Description</h3>
          <textarea 
            id="relationship-description" 
            class="details-textarea"
            placeholder="Describe this relationship..."
            rows="4"
          >${escapeHtml(details.description || '')}</textarea>
        </div>

        <div class="details-section">
          <h3>Confidence Level</h3>
          <input 
            type="range" 
            id="confidence-slider" 
            min="0" 
            max="1" 
            step="0.1" 
            value="${details.confidence}"
          >
          <span id="confidence-value">${(details.confidence * 100).toFixed(0)}%</span>
        </div>

        <div class="details-section">
          <h3>Sources & Evidence</h3>
          <div id="evidence-links">
            ${details.sources.map((source, i) => `
              <div class="evidence-link">
                <input type="text" value="${escapeHtml(source.title)}" placeholder="Source title" class="source-title" data-index="${i}">
                <input type="url" value="${escapeHtml(source.url)}" placeholder="URL" class="source-url" data-index="${i}">
                <button class="remove-source" data-index="${i}">×</button>
              </div>
            `).join('')}
          </div>
          <button id="add-evidence" class="btn-secondary">+ Add Source</button>
        </div>

        <div class="details-section">
          <h3>Notes</h3>
          <textarea 
            id="relationship-notes" 
            class="details-textarea"
            placeholder="Additional notes..."
            rows="3"
          >${escapeHtml(details.notes || '')}</textarea>
        </div>
      </div>

      <div class="panel-footer">
        <button id="save-details" class="btn-primary">Save Details</button>
        <button id="delete-relationship" class="btn-danger">Delete Relationship</button>
      </div>
    `;

    // Set up event listeners
    this.setupRelationshipEventListeners(panel, relationship.id, details);

    return panel;
  }

  /**
   * Sets up event listeners for relationship panel
   */
  setupRelationshipEventListeners(panel, relationshipId, details) {
    // Close button
    const closeBtn = panel.querySelector('.close-panel');
    closeBtn.addEventListener('click', () => this.closeSidePanel());

    // Confidence slider
    const confidenceSlider = panel.querySelector('#confidence-slider');
    const confidenceValue = panel.querySelector('#confidence-value');
    
    confidenceSlider.addEventListener('input', (e) => {
      confidenceValue.textContent = `${(e.target.value * 100).toFixed(0)}%`;
    });

    // Save button
    const saveBtn = panel.querySelector('#save-details');
    saveBtn.addEventListener('click', () => {
      const description = panel.querySelector('#relationship-description').value;
      const notes = panel.querySelector('#relationship-notes').value;
      const confidence = parseFloat(confidenceSlider.value);
      
      // Get sources
      const sources = [];
      panel.querySelectorAll('.evidence-link').forEach(linkEl => {
        const title = linkEl.querySelector('.source-title').value;
        const url = linkEl.querySelector('.source-url').value;
        if (title && url) {
          sources.push({ title, url });
        }
      });

      // Update details
      this.relationshipDetails.set(relationshipId, {
        ...details,
        description: sanitizeString(description, 1000),
        notes: sanitizeString(notes, 1000),
        confidence,
        sources
      });

      this.saveAnnotations();
      this.closeSidePanel();

      historyManager.takeSnapshot('Updated relationship details');
      logger.info('Relationship details saved:', relationshipId);
    });

    // Delete button
    const deleteBtn = panel.querySelector('#delete-relationship');
    deleteBtn.addEventListener('click', () => {
      const confirmed = confirm('Delete this relationship?');
      if (confirmed) {
        const { relationshipManager } = require('./relationships.js');
        relationshipManager.deleteRelationship(relationshipId);
        this.closeSidePanel();
      }
    });

    // Add evidence button
    const addEvidenceBtn = panel.querySelector('#add-evidence');
    addEvidenceBtn.addEventListener('click', () => {
      const container = panel.querySelector('#evidence-links');
      const index = container.querySelectorAll('.evidence-link').length;
      
      const linkEl = document.createElement('div');
      linkEl.className = 'evidence-link';
      linkEl.innerHTML = `
        <input type="text" placeholder="Source title" class="source-title" data-index="${index}">
        <input type="url" placeholder="URL" class="source-url" data-index="${index}">
        <button class="remove-source" data-index="${index}">×</button>
      `;
      
      container.appendChild(linkEl);

      // Remove source listener
      linkEl.querySelector('.remove-source').addEventListener('click', () => {
        linkEl.remove();
      });
    });

    // Remove source buttons
    panel.querySelectorAll('.remove-source').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.target.closest('.evidence-link').remove();
      });
    });
  }

  /**
   * Gets entity connections for display
   * @param {string} entityId - Entity ID
   * @returns {string} HTML string of connections
   */
  getEntityConnections(entityId) {
    const links = stateManager.get('links');
    const nodes = stateManager.get('nodes');
    
    const connections = [];
    
    links.forEach(link => {
      const sourceId = link.source.id || link.source;
      const targetId = link.target.id || link.target;
      
      if (sourceId === entityId) {
        const target = nodes.find(n => n.id === targetId);
        if (target) {
          connections.push({
            name: target.name,
            label: link.label || 'connected to',
            status: link.status
          });
        }
      } else if (targetId === entityId) {
        const source = nodes.find(n => n.id === sourceId);
        if (source) {
          connections.push({
            name: source.name,
            label: link.label || 'connected to',
            status: link.status
          });
        }
      }
    });

    if (connections.length === 0) {
      return '<p class="no-connections">No connections</p>';
    }

    return `
      <ul class="connections-list">
        ${connections.map(conn => `
          <li>
            <span class="connection-name">${escapeHtml(conn.name)}</span>
            <span class="connection-label">${escapeHtml(conn.label)}</span>
            <span class="connection-status status-${conn.status}">${conn.status}</span>
          </li>
        `).join('')}
      </ul>
    `;
  }

  /**
   * Calculates degree centrality for an entity
   * @param {string} entityId - Entity ID
   * @returns {number} Degree centrality
   */
  calculateDegreeCentrality(entityId) {
    const links = stateManager.get('links');
    let degree = 0;
    
    links.forEach(link => {
      const sourceId = link.source.id || link.source;
      const targetId = link.target.id || link.target;
      
      if (sourceId === entityId || targetId === entityId) {
        degree++;
      }
    });
    
    return degree;
  }

  /**
   * Calculates betweenness centrality for an entity
   * @param {string} entityId - Entity ID
   * @returns {number} Betweenness centrality
   */
  calculateBetweenness(entityId) {
    // Simplified betweenness calculation
    // Full implementation would use shortest paths algorithm
    const degree = this.calculateDegreeCentrality(entityId);
    const nodes = stateManager.get('nodes');
    
    return degree / (nodes.length - 1);
  }

  /**
   * Shows side panel
   * @param {HTMLElement} panel - Panel element
   */
  showSidePanel(panel) {
    // Remove existing panel
    this.closeSidePanel();

    // Add panel to DOM
    document.body.appendChild(panel);

    // Animate in
    setTimeout(() => panel.classList.add('active'), 10);
  }

  /**
   * Closes side panel
   */
  closeSidePanel() {
    const panels = document.querySelectorAll('.entity-profile-panel, .relationship-details-panel');
    panels.forEach(panel => {
      panel.classList.remove('active');
      setTimeout(() => panel.remove(), 300);
    });
  }

  /**
   * Saves annotations to storage
   */
  saveAnnotations() {
    const data = {
      entityProfiles: Array.from(this.entityProfiles.entries()),
      relationshipDetails: Array.from(this.relationshipDetails.entries()),
      networkAnnotations: this.networkAnnotations
    };

    storageManager.set('annotations', JSON.stringify(data));
    logger.debug('Annotations saved');
  }

  /**
   * Loads annotations from storage
   */
  loadAnnotations() {
    const data = storageManager.get('annotations');
    
    if (data) {
      try {
        const parsed = JSON.parse(data);
        this.entityProfiles = new Map(parsed.entityProfiles || []);
        this.relationshipDetails = new Map(parsed.relationshipDetails || []);
        this.networkAnnotations = parsed.networkAnnotations || [];
        
        logger.debug('Annotations loaded');
      } catch (error) {
        logger.error('Failed to load annotations:', error);
      }
    }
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
   * Uploads a photo and returns URL
   * @param {File} file - Photo file
   * @returns {Promise<string>} Photo URL
   */
  async uploadPhoto(file) {
    // This would upload to cloud storage
    // For now, use local object URL
    return URL.createObjectURL(file);
  }
}

// Export singleton instance
export const annotationsManager = new AnnotationsManager();
export default annotationsManager;
