/**
 * Entity Management Module
 * Handles entity (node) creation, validation, and management
 */

import { logger } from '../utils/logger.js';
import { stateManager } from './state.js';
import { visualizationManager } from './visualization.js';
import { 
  validateEntityName, 
  validateImportance, 
  validateDate,
  escapeHtml,
  setTextContent
} from '../utils/sanitizer.js';
import { getElement, createElement, clearChildren } from '../utils/dom.js';
import { DEFAULT_NODE_IMPORTANCE } from '../utils/constants.js';

class EntityManager {
  constructor() {
    this.initialized = false;
  }

  /**
   * Initialize the entity manager
   */
  initialize() {
    if (this.initialized) return;
    logger.info('Entity manager initialized');
    this.initialized = true;
  }

  /**
   * Adds a new entity
   * @param {Object} entityData - The entity data
   * @returns {Object|null} The created entity or null if invalid
   */
  addEntity(entityData) {
    try {
      // Validate entity name
      const nameValidation = validateEntityName(entityData.name);
      if (!nameValidation.isValid) {
        throw new Error(nameValidation.error);
      }

      // Validate importance
      const importanceValidation = validateImportance(entityData.importance || DEFAULT_NODE_IMPORTANCE);
      if (!importanceValidation.isValid) {
        throw new Error(importanceValidation.error);
      }

      // Validate date if provided
      let dateValue = '';
      if (entityData.date) {
        const dateValidation = validateDate(entityData.date);
        if (!dateValidation.isValid) {
          throw new Error(dateValidation.error);
        }
        dateValue = dateValidation.value;
      }

      // Create entity object
      const entity = {
        id: stateManager.getNextNodeId(),
        name: nameValidation.value,
        type: entityData.type || 'person',
        importance: importanceValidation.value
      };

      if (dateValue) {
        entity.date = dateValue;
      }

      // Add to state
      stateManager.addNode(entity);

      // Update visualization
      visualizationManager.update();

      // Update UI
      this.updateEntitySelectors();
      this.updateEntityList();

      logger.info('Entity added:', entity.name);
      return entity;
    } catch (error) {
      logger.error('Failed to add entity:', error);
      throw error;
    }
  }

  /**
   * Removes an entity
   * @param {string} entityId - The entity ID to remove
   */
  removeEntity(entityId) {
    try {
      const nodes = stateManager.get('nodes');
      const entity = nodes.find(node => node.id === entityId);
      
      if (!entity) {
        throw new Error('Entity not found');
      }

      // Remove from state (also removes connected links)
      stateManager.removeNode(entityId);

      // Update visualization
      visualizationManager.update();

      // Update UI
      this.updateEntitySelectors();
      this.updateEntityList();

      logger.info('Entity removed:', entity.name);
    } catch (error) {
      logger.error('Failed to remove entity:', error);
      throw error;
    }
  }

  /**
   * Updates entity selector dropdowns
   */
  updateEntitySelectors() {
    const sourceSelect = getElement('source-entity');
    const targetSelect = getElement('target-entity');

    if (!sourceSelect || !targetSelect) {
      return;
    }

    const nodes = stateManager.get('nodes');

    // Clear existing options except the first one
    while (sourceSelect.options.length > 1) {
      sourceSelect.remove(1);
    }

    while (targetSelect.options.length > 1) {
      targetSelect.remove(1);
    }

    // Add options for each entity
    nodes.forEach(node => {
      const sourceOption = document.createElement('option');
      sourceOption.value = node.id;
      setTextContent(sourceOption, node.name);
      sourceSelect.appendChild(sourceOption);

      const targetOption = document.createElement('option');
      targetOption.value = node.id;
      setTextContent(targetOption, node.name);
      targetSelect.appendChild(targetOption);
    });
  }

  /**
   * Updates the entity list display
   */
  updateEntityList() {
    const entityList = getElement('entity-list');
    if (!entityList) return;

    clearChildren(entityList);

    const nodes = stateManager.get('nodes');

    nodes.forEach(node => {
      const entityItem = createElement('div', { className: 'entity-item' });

      const nameSpan = createElement('span', { 
        className: 'entity-name',
        textContent: node.name 
      });

      const typeSpan = createElement('span', { 
        className: 'entity-type',
        textContent: node.type 
      });

      const removeButton = createElement('button', {
        className: 'remove-entity',
        textContent: '×',
        'data-id': node.id
      });

      removeButton.addEventListener('click', () => {
        if (confirm(`Remove entity "${node.name}"?`)) {
          this.removeEntity(node.id);
        }
      });

      entityItem.appendChild(nameSpan);
      entityItem.appendChild(typeSpan);
      entityItem.appendChild(removeButton);
      entityList.appendChild(entityItem);
    });
  }

  /**
   * Clears the entity form
   */
  clearForm() {
    const nameInput = getElement('entity-name');
    const importanceInput = getElement('entity-importance');
    const dateInput = getElement('entity-date');

    if (nameInput) nameInput.value = '';
    if (importanceInput) importanceInput.value = DEFAULT_NODE_IMPORTANCE.toString();
    if (dateInput) dateInput.value = '';
  }

  /**
   * Handles entity form submission
   * @param {Event} event - The form submit event
   */
  handleFormSubmit(event) {
    event.preventDefault();

    try {
      const nameInput = getElement('entity-name');
      const typeInput = getElement('entity-type');
      const importanceInput = getElement('entity-importance');
      const dateInput = getElement('entity-date');

      const entityData = {
        name: nameInput ? nameInput.value : '',
        type: typeInput ? typeInput.value : 'person',
        importance: importanceInput ? parseFloat(importanceInput.value) : DEFAULT_NODE_IMPORTANCE,
        date: dateInput ? dateInput.value : ''
      };

      this.addEntity(entityData);
      this.clearForm();
    } catch (error) {
      alert(error.message);
    }
  }
}

// Export singleton instance
export const entityManager = new EntityManager();
export default entityManager;
