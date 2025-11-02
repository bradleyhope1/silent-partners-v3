/**
 * Onboarding Module
 * Provides interactive tutorials and contextual help for new users
 */

import { logger } from '../utils/logger.js';
import { storageManager } from './storage.js';

class OnboardingManager {
  constructor() {
    this.currentStep = 0;
    this.tourActive = false;
    this.hasSeenTutorial = false;
  }

  /**
   * Initializes onboarding
   */
  initialize() {
    // Check if user has seen tutorial
    this.hasSeenTutorial = storageManager.get('hasSeenTutorial') === 'true';

    this.setupEventListeners();
    this.setupKeyboardShortcuts();

    // Show tutorial for first-time users
    if (!this.hasSeenTutorial) {
      setTimeout(() => this.startTutorial(), 1000);
    }

    logger.info('Onboarding initialized');
  }

  /**
   * Sets up event listeners
   */
  setupEventListeners() {
    // Help button
    const helpBtn = document.getElementById('help-button');
    if (helpBtn) {
      helpBtn.addEventListener('click', () => this.showHelpModal());
    }

    // Tutorial button
    const tutorialBtn = document.getElementById('start-tutorial');
    if (tutorialBtn) {
      tutorialBtn.addEventListener('click', () => this.startTutorial());
    }

    // Skip tutorial button
    const skipBtn = document.getElementById('skip-tutorial');
    if (skipBtn) {
      skipBtn.addEventListener('click', () => this.skipTutorial());
    }

    // Next/Previous buttons
    const nextBtn = document.getElementById('tutorial-next');
    const prevBtn = document.getElementById('tutorial-prev');

    if (nextBtn) {
      nextBtn.addEventListener('click', () => this.nextStep());
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', () => this.previousStep());
    }
  }

  /**
   * Sets up keyboard shortcuts
   */
  setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Press '?' to show keyboard shortcuts
      if (e.key === '?' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        this.showKeyboardShortcuts();
      }

      // ESC to close tutorial
      if (e.key === 'Escape' && this.tourActive) {
        this.skipTutorial();
      }
    });
  }

  /**
   * Starts the interactive tutorial
   */
  startTutorial() {
    this.tourActive = true;
    this.currentStep = 0;

    const steps = this.getTutorialSteps();
    this.showTutorialStep(steps[0]);

    logger.info('Tutorial started');
  }

  /**
   * Gets tutorial steps
   * @returns {Array} Array of tutorial step objects
   */
  getTutorialSteps() {
    return [
      {
        title: 'Welcome to Silent Partners',
        content: 'Create beautiful network visualizations inspired by Mark Lombardi\'s investigative art. Let\'s take a quick tour!',
        target: null,
        position: 'center',
        action: null
      },
      {
        title: 'Add Your First Entity',
        content: 'Start by adding an entity (person, corporation, etc.) using this form. Give it a name and select a type.',
        target: '#entity-form',
        position: 'right',
        highlight: '#entity-name, #entity-type',
        action: null
      },
      {
        title: 'Create Relationships',
        content: 'Connect entities by creating relationships. Select two entities and describe their connection.',
        target: '#relationship-form',
        position: 'right',
        highlight: '#relationship-source, #relationship-target',
        action: null
      },
      {
        title: 'Explore Layouts',
        content: 'Try different layouts to visualize your network: force-directed, circular, timeline, or hierarchical.',
        target: '#layout-controls',
        position: 'bottom',
        highlight: '#layout-select',
        action: null
      },
      {
        title: 'Adjust the Visualization',
        content: 'Use these controls to adjust curvature, show dates, and customize the appearance.',
        target: '#visualization-controls',
        position: 'bottom',
        highlight: '#curvature-slider, #show-dates',
        action: null
      },
      {
        title: 'Save Your Work',
        content: 'Save to your browser, export as JSON, or save to the cloud (requires login).',
        target: '#save-controls',
        position: 'bottom',
        highlight: '#save-browser, #export-data, #save-cloud',
        action: null
      },
      {
        title: 'Export Beautiful Images',
        content: 'Create high-resolution artwork for publications, presentations, or social media.',
        target: '#create-artwork',
        position: 'left',
        highlight: '#create-artwork',
        action: null
      },
      {
        title: 'Load Example Networks',
        content: 'Explore pre-loaded examples like 1MDB, BCCI, or Epstein to see what\'s possible.',
        target: '#example-networks',
        position: 'bottom',
        highlight: '.example-btn',
        action: null
      },
      {
        title: 'Keyboard Shortcuts',
        content: 'Press ? anytime to see keyboard shortcuts. Use Ctrl+Z to undo, Ctrl+Y to redo.',
        target: null,
        position: 'center',
        action: null
      },
      {
        title: 'You\'re Ready!',
        content: 'Start creating your network visualization. Need help? Click the ? button anytime.',
        target: null,
        position: 'center',
        action: () => this.completeTutorial()
      }
    ];
  }

  /**
   * Shows a tutorial step
   * @param {Object} step - Tutorial step object
   */
  showTutorialStep(step) {
    // Create or update tutorial overlay
    let overlay = document.getElementById('tutorial-overlay');
    
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'tutorial-overlay';
      overlay.className = 'tutorial-overlay';
      document.body.appendChild(overlay);
    }

    // Clear previous highlights
    document.querySelectorAll('.tutorial-highlight').forEach(el => {
      el.classList.remove('tutorial-highlight');
    });

    // Create tutorial card
    const card = document.createElement('div');
    card.className = 'tutorial-card';
    card.innerHTML = `
      <div class="tutorial-header">
        <h3>${step.title}</h3>
        <button id="tutorial-close" class="tutorial-close" aria-label="Close tutorial">&times;</button>
      </div>
      <div class="tutorial-content">
        <p>${step.content}</p>
      </div>
      <div class="tutorial-footer">
        <span class="tutorial-progress">Step ${this.currentStep + 1} of ${this.getTutorialSteps().length}</span>
        <div class="tutorial-buttons">
          ${this.currentStep > 0 ? '<button id="tutorial-prev" class="btn-secondary">Previous</button>' : ''}
          ${this.currentStep < this.getTutorialSteps().length - 1 ? '<button id="tutorial-next" class="btn-primary">Next</button>' : '<button id="tutorial-finish" class="btn-primary">Finish</button>'}
        </div>
      </div>
    `;

    // Position card
    if (step.target) {
      const target = document.querySelector(step.target);
      if (target) {
        const rect = target.getBoundingClientRect();
        
        // Highlight target
        target.classList.add('tutorial-highlight');
        
        // Position card based on position preference
        switch (step.position) {
          case 'right':
            card.style.left = `${rect.right + 20}px`;
            card.style.top = `${rect.top}px`;
            break;
          case 'left':
            card.style.right = `${window.innerWidth - rect.left + 20}px`;
            card.style.top = `${rect.top}px`;
            break;
          case 'bottom':
            card.style.left = `${rect.left}px`;
            card.style.top = `${rect.bottom + 20}px`;
            break;
          case 'top':
            card.style.left = `${rect.left}px`;
            card.style.bottom = `${window.innerHeight - rect.top + 20}px`;
            break;
        }
      }
    } else {
      // Center card
      card.style.left = '50%';
      card.style.top = '50%';
      card.style.transform = 'translate(-50%, -50%)';
    }

    // Highlight additional elements
    if (step.highlight) {
      document.querySelectorAll(step.highlight).forEach(el => {
        el.classList.add('tutorial-highlight');
      });
    }

    // Replace overlay content
    overlay.innerHTML = '';
    overlay.appendChild(card);

    // Set up event listeners
    const closeBtn = card.querySelector('#tutorial-close');
    const nextBtn = card.querySelector('#tutorial-next');
    const prevBtn = card.querySelector('#tutorial-prev');
    const finishBtn = card.querySelector('#tutorial-finish');

    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.skipTutorial());
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => this.nextStep());
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', () => this.previousStep());
    }

    if (finishBtn) {
      finishBtn.addEventListener('click', () => this.completeTutorial());
    }

    // Execute step action
    if (step.action) {
      step.action();
    }
  }

  /**
   * Advances to next tutorial step
   */
  nextStep() {
    const steps = this.getTutorialSteps();
    
    if (this.currentStep < steps.length - 1) {
      this.currentStep++;
      this.showTutorialStep(steps[this.currentStep]);
    }
  }

  /**
   * Goes back to previous tutorial step
   */
  previousStep() {
    const steps = this.getTutorialSteps();
    
    if (this.currentStep > 0) {
      this.currentStep--;
      this.showTutorialStep(steps[this.currentStep]);
    }
  }

  /**
   * Skips the tutorial
   */
  skipTutorial() {
    this.tourActive = false;
    
    const overlay = document.getElementById('tutorial-overlay');
    if (overlay) {
      overlay.remove();
    }

    // Clear highlights
    document.querySelectorAll('.tutorial-highlight').forEach(el => {
      el.classList.remove('tutorial-highlight');
    });

    logger.info('Tutorial skipped');
  }

  /**
   * Completes the tutorial
   */
  completeTutorial() {
    this.tourActive = false;
    this.hasSeenTutorial = true;
    
    storageManager.set('hasSeenTutorial', 'true');

    const overlay = document.getElementById('tutorial-overlay');
    if (overlay) {
      overlay.remove();
    }

    // Clear highlights
    document.querySelectorAll('.tutorial-highlight').forEach(el => {
      el.classList.remove('tutorial-highlight');
    });

    logger.info('Tutorial completed');
  }

  /**
   * Shows keyboard shortcuts overlay
   */
  showKeyboardShortcuts() {
    const shortcuts = [
      { keys: 'Ctrl+Z / Cmd+Z', description: 'Undo last action' },
      { keys: 'Ctrl+Y / Cmd+Y', description: 'Redo last action' },
      { keys: 'Ctrl+S / Cmd+S', description: 'Save to browser' },
      { keys: 'Delete', description: 'Delete selected entity/relationship' },
      { keys: 'Escape', description: 'Clear selection / Close modal' },
      { keys: '?', description: 'Show keyboard shortcuts' },
      { keys: 'Tab', description: 'Navigate between form fields' },
      { keys: 'Enter', description: 'Submit form' }
    ];

    const modal = document.createElement('div');
    modal.className = 'modal keyboard-shortcuts-modal';
    modal.innerHTML = `
      <div class="modal-content">
        <div class="modal-header">
          <h2>Keyboard Shortcuts</h2>
          <button class="close-modal" aria-label="Close">&times;</button>
        </div>
        <div class="modal-body">
          <table class="shortcuts-table">
            <thead>
              <tr>
                <th>Shortcut</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${shortcuts.map(s => `
                <tr>
                  <td><kbd>${s.keys}</kbd></td>
                  <td>${s.description}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    // Close on click outside or close button
    const closeBtn = modal.querySelector('.close-modal');
    closeBtn.addEventListener('click', () => modal.remove());
    
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.remove();
      }
    });

    // Close on Escape
    const escapeHandler = (e) => {
      if (e.key === 'Escape') {
        modal.remove();
        document.removeEventListener('keydown', escapeHandler);
      }
    };
    document.addEventListener('keydown', escapeHandler);

    logger.info('Keyboard shortcuts shown');
  }

  /**
   * Shows help modal with documentation
   */
  showHelpModal() {
    const modal = document.createElement('div');
    modal.className = 'modal help-modal';
    modal.innerHTML = `
      <div class="modal-content">
        <div class="modal-header">
          <h2>Help & Documentation</h2>
          <button class="close-modal" aria-label="Close">&times;</button>
        </div>
        <div class="modal-body">
          <div class="help-section">
            <h3>Getting Started</h3>
            <p>Silent Partners helps you create network visualizations inspired by Mark Lombardi's investigative art.</p>
            <ul>
              <li><strong>Add Entities:</strong> Use the form to add people, corporations, or organizations</li>
              <li><strong>Create Relationships:</strong> Connect entities to show their connections</li>
              <li><strong>Visualize:</strong> Choose layouts and customize the appearance</li>
              <li><strong>Export:</strong> Save your work or create high-resolution images</li>
            </ul>
          </div>

          <div class="help-section">
            <h3>Entity Types</h3>
            <ul>
              <li><strong>Person:</strong> Individual people</li>
              <li><strong>Corporation:</strong> Companies and businesses</li>
              <li><strong>Government:</strong> Government entities and agencies</li>
              <li><strong>Financial:</strong> Banks, funds, financial institutions</li>
              <li><strong>Organization:</strong> Non-profits, NGOs, other organizations</li>
            </ul>
          </div>

          <div class="help-section">
            <h3>Relationship Status</h3>
            <ul>
              <li><strong>Confirmed:</strong> Verified relationships (solid line)</li>
              <li><strong>Suspected:</strong> Unconfirmed connections (dashed line)</li>
              <li><strong>Former:</strong> Past relationships (dotted line)</li>
            </ul>
          </div>

          <div class="help-section">
            <h3>Layouts</h3>
            <ul>
              <li><strong>Force-Directed:</strong> Organic, physics-based layout</li>
              <li><strong>Circular:</strong> Entities arranged in a circle</li>
              <li><strong>Radial:</strong> Central entity with others radiating out</li>
              <li><strong>Timeline:</strong> Chronological arrangement (requires dates)</li>
              <li><strong>Hierarchical:</strong> Tree structure showing hierarchy</li>
            </ul>
          </div>

          <div class="help-section">
            <h3>Tips & Tricks</h3>
            <ul>
              <li>Hover over nodes to highlight connections</li>
              <li>Click a node to focus on its network</li>
              <li>Use the search bar to find specific entities</li>
              <li>Import CSV files for bulk data entry</li>
              <li>Save to cloud for collaboration and sharing</li>
            </ul>
          </div>

          <div class="help-section">
            <h3>Need More Help?</h3>
            <p>
              <a href="#" id="restart-tutorial">Restart Tutorial</a> | 
              <a href="#" id="show-shortcuts">Keyboard Shortcuts</a> | 
              <a href="https://silentpartners.app/docs" target="_blank">Full Documentation</a>
            </p>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    // Set up event listeners
    const closeBtn = modal.querySelector('.close-modal');
    closeBtn.addEventListener('click', () => modal.remove());

    const restartTutorial = modal.querySelector('#restart-tutorial');
    if (restartTutorial) {
      restartTutorial.addEventListener('click', (e) => {
        e.preventDefault();
        modal.remove();
        this.startTutorial();
      });
    }

    const showShortcuts = modal.querySelector('#show-shortcuts');
    if (showShortcuts) {
      showShortcuts.addEventListener('click', (e) => {
        e.preventDefault();
        modal.remove();
        this.showKeyboardShortcuts();
      });
    }

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.remove();
      }
    });

    logger.info('Help modal shown');
  }

  /**
   * Shows contextual tooltip for an element
   * @param {string} selector - Element selector
   * @param {string} message - Tooltip message
   * @param {number} duration - Duration in ms (0 = permanent)
   */
  showTooltip(selector, message, duration = 3000) {
    const element = document.querySelector(selector);
    if (!element) return;

    const tooltip = document.createElement('div');
    tooltip.className = 'contextual-tooltip';
    tooltip.textContent = message;

    const rect = element.getBoundingClientRect();
    tooltip.style.left = `${rect.left}px`;
    tooltip.style.top = `${rect.bottom + 10}px`;

    document.body.appendChild(tooltip);

    if (duration > 0) {
      setTimeout(() => tooltip.remove(), duration);
    }

    return tooltip;
  }
}

// Export singleton instance
export const onboardingManager = new OnboardingManager();
export default onboardingManager;
