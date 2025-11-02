/**
 * Relationship Management Module
 * Handles relationship (link) creation, validation, and management
 */

import { logger } from '../utils/logger.js';
import { stateManager } from './state.js';
import { visualizationManager } from './visualization.js';
import { 
  validateDate,
  validateRelationshipValue,
  sanitizeString,
  setTextContent
} from '../utils/sanitizer.js';
import { getElement, createElement, clearChildren } from '../utils/dom.js';

class RelationshipManager {
  constructor() {
    this.initialized = false;
  }

  /**
   * Initialize the relationship manager
   */
  initialize() {
    if (this.initialized) return;
    logger.info('Relationship manager initialized');
    this.initialized = true;
  }

  /**
   * Adds a new relationship
   * @param {Object} relationshipData - The relationship data
   * @returns {Object|null} The created relationship or null if invalid
   */
  addRelationship(relationshipData) {
    try {
      // Validate source and target
      if (!relationshipData.source || !relationshipData.target) {
        throw new Error('Both source and target entities are required');
      }

      if (relationshipData.source === relationshipData.target) {
        throw new Error('Source and target cannot be the same entity');
      }

      // Check if relationship already exists
      const links = stateManager.get('links');
      const exists = links.some(link => 
        (link.source.id === relationshipData.source && link.target.id === relationshipData.target) ||
        (link.source.id === relationshipData.target && link.target.id === relationshipData.source)
      );

      if (exists) {
        throw new Error('A relationship between these entities already exists');
      }

      // Validate date if provided
      let dateValue = '';
      if (relationshipData.date) {
        const dateValidation = validateDate(relationshipData.date);
        if (!dateValidation.isValid) {
          throw new Error(dateValidation.error);
        }
        dateValue = dateValidation.value;
      }

      // Validate value if provided
      let valueData = null;
      if (relationshipData.value) {
        const valueValidation = validateRelationshipValue(relationshipData.value);
        if (!valueValidation.isValid) {
          throw new Error(valueValidation.error);
        }
        valueData = valueValidation.value;
      }

      // Create relationship object
      const relationship = {
        source: relationshipData.source,
        target: relationshipData.target,
        type: sanitizeString(relationshipData.type || '', 200),
        status: relationshipData.status || 'confirmed'
      };

      if (dateValue) {
        relationship.date = dateValue;
      }

      if (valueData !== null) {
        relationship.value = valueData;
      }

      // Add to state
      stateManager.addLink(relationship);

      // Update visualization
      visualizationManager.update();

      // Update UI
      this.updateRelationshipList();

      logger.info('Relationship added');
      return relationship;
    } catch (error) {
      logger.error('Failed to add relationship:', error);
      throw error;
    }
  }

  /**
   * Removes a relationship
   * @param {number} index - The relationship index to remove
   */
  removeRelationship(index) {
    try {
      // Remove from state
      stateManager.removeLink(index);

      // Update visualization
      visualizationManager.update();

      // Update UI
      this.updateRelationshipList();

      logger.info('Relationship removed');
    } catch (error) {
      logger.error('Failed to remove relationship:', error);
      throw error;
    }
  }

  /**
   * Updates the relationship list display
   */
  updateRelationshipList() {
    const relationshipList = getElement('relationship-list');
    if (!relationshipList) return;

    clearChildren(relationshipList);

    const links = stateManager.get('links');
    const nodes = stateManager.get('nodes');

    links.forEach((link, index) => {
      // Find node names
      const sourceNode = nodes.find(node => node.id === (link.source.id || link.source));
      const targetNode = nodes.find(node => node.id === (link.target.id || link.target));

      if (!sourceNode || !targetNode) return;

      const relationshipItem = createElement('div', { className: 'relationship-item' });

      const entitiesSpan = createElement('span', { 
        className: 'relationship-entities',
        textContent: `${sourceNode.name} → ${targetNode.name}`
      });

      const typeSpan = createElement('span', { 
        className: 'relationship-type',
        textContent: link.type || 'Relationship'
      });

      const removeButton = createElement('button', {
        className: 'remove-relationship',
        textContent: '×',
        'data-index': index.toString()
      });

      removeButton.addEventListener('click', () => {
        if (confirm('Remove this relationship?')) {
          this.removeRelationship(index);
        }
      });

      relationshipItem.appendChild(entitiesSpan);
      relationshipItem.appendChild(typeSpan);
      relationshipItem.appendChild(removeButton);
      relationshipList.appendChild(relationshipItem);
    });
  }

  /**
   * Clears the relationship form
   */
  clearForm() {
    const sourceSelect = getElement('source-entity');
    const targetSelect = getElement('target-entity');
    const typeInput = getElement('relationship-type');
    const valueInput = getElement('relationship-value');
    const dateInput = getElement('relationship-date');
    const statusSelect = getElement('relationship-status');

    if (sourceSelect) sourceSelect.selectedIndex = 0;
    if (targetSelect) targetSelect.selectedIndex = 0;
    if (typeInput) typeInput.value = '';
    if (valueInput) valueInput.value = '';
    if (dateInput) dateInput.value = '';
    if (statusSelect) statusSelect.selectedIndex = 0;
  }

  /**
   * Handles relationship form submission
   * @param {Event} event - The form submit event
   */
  handleFormSubmit(event) {
    event.preventDefault();

    try {
      const sourceSelect = getElement('source-entity');
      const targetSelect = getElement('target-entity');
      const typeInput = getElement('relationship-type');
      const valueInput = getElement('relationship-value');
      const dateInput = getElement('relationship-date');
      const statusSelect = getElement('relationship-status');

      const relationshipData = {
        source: sourceSelect ? sourceSelect.value : '',
        target: targetSelect ? targetSelect.value : '',
        type: typeInput ? typeInput.value : '',
        value: valueInput ? valueInput.value : '',
        date: dateInput ? dateInput.value : '',
        status: statusSelect ? statusSelect.value : 'confirmed'
      };

      this.addRelationship(relationshipData);
      this.clearForm();
    } catch (error) {
      alert(error.message);
    }
  }
}

// Export singleton instance
export const relationshipManager = new RelationshipManager();
export default relationshipManager;
