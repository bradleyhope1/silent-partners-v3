/**
 * Theme System Module
 * Provides multiple visual modes and full aesthetic customization
 */

import { logger } from '../utils/logger.js';
import { stateManager } from './state.js';
import { storageManager } from './storage.js';

class ThemeManager {
  constructor() {
    this.currentTheme = 'lombardi';
    this.customColors = null;
    this.themes = this.defineThemes();
  }

  /**
   * Defines all available themes
   * @returns {Object} Theme definitions
   */
  defineThemes() {
    return {
      // Original Lombardi aesthetic
      lombardi: {
        name: 'Lombardi Classic',
        description: 'Original hand-drawn investigative aesthetic',
        colors: {
          background: '#F5F1E8',
          text: '#2C2416',
          lines: {
            confirmed: '#C41E3A',
            suspected: '#8B7355',
            former: '#A0A0A0'
          },
          nodes: {
            person: '#2C2416',
            corporation: '#1A4D2E',
            government: '#1E3A8A',
            financial: '#92400E',
            organization: '#581C87'
          },
          highlight: '#C41E3A',
          selection: '#FFD700'
        },
        styles: {
          lineWidth: 1.5,
          nodeSize: 8,
          fontSize: 12,
          fontFamily: 'Georgia, serif',
          lineCurve: 0.3,
          lineStyle: 'curved',
          nodeStyle: 'circle',
          labelPosition: 'below'
        }
      },

      // Clean minimal mode
      clean: {
        name: 'Clean Minimal',
        description: 'Pure, distraction-free visualization',
        colors: {
          background: '#FFFFFF',
          text: '#000000',
          lines: {
            confirmed: '#333333',
            suspected: '#999999',
            former: '#CCCCCC'
          },
          nodes: {
            person: '#000000',
            corporation: '#000000',
            government: '#000000',
            financial: '#000000',
            organization: '#000000'
          },
          highlight: '#0066FF',
          selection: '#0066FF'
        },
        styles: {
          lineWidth: 1,
          nodeSize: 6,
          fontSize: 11,
          fontFamily: 'Helvetica, Arial, sans-serif',
          lineCurve: 0,
          lineStyle: 'straight',
          nodeStyle: 'circle',
          labelPosition: 'hidden'
        }
      },

      // Dark mode
      dark: {
        name: 'Dark Mode',
        description: 'Easy on the eyes, modern dark theme',
        colors: {
          background: '#1A1A1A',
          text: '#E5E5E5',
          lines: {
            confirmed: '#FF6B6B',
            suspected: '#A0A0A0',
            former: '#666666'
          },
          nodes: {
            person: '#4ECDC4',
            corporation: '#95E1D3',
            government: '#F38181',
            financial: '#FFD93D',
            organization: '#AA96DA'
          },
          highlight: '#FF6B6B',
          selection: '#FFD93D'
        },
        styles: {
          lineWidth: 1.5,
          nodeSize: 8,
          fontSize: 12,
          fontFamily: 'Inter, sans-serif',
          lineCurve: 0.2,
          lineStyle: 'curved',
          nodeStyle: 'circle',
          labelPosition: 'below'
        }
      },

      // Corporate/presentation mode
      corporate: {
        name: 'Corporate',
        description: 'Professional presentation-ready theme',
        colors: {
          background: '#F8F9FA',
          text: '#212529',
          lines: {
            confirmed: '#0D6EFD',
            suspected: '#6C757D',
            former: '#ADB5BD'
          },
          nodes: {
            person: '#0D6EFD',
            corporation: '#198754',
            government: '#DC3545',
            financial: '#FFC107',
            organization: '#6F42C1'
          },
          highlight: '#0D6EFD',
          selection: '#FFC107'
        },
        styles: {
          lineWidth: 2,
          nodeSize: 10,
          fontSize: 13,
          fontFamily: 'Segoe UI, Roboto, sans-serif',
          lineCurve: 0.1,
          lineStyle: 'straight',
          nodeStyle: 'circle',
          labelPosition: 'below'
        }
      },

      // High contrast for accessibility
      highContrast: {
        name: 'High Contrast',
        description: 'Maximum readability and accessibility',
        colors: {
          background: '#FFFFFF',
          text: '#000000',
          lines: {
            confirmed: '#000000',
            suspected: '#666666',
            former: '#999999'
          },
          nodes: {
            person: '#000000',
            corporation: '#0000FF',
            government: '#FF0000',
            financial: '#008000',
            organization: '#800080'
          },
          highlight: '#FF00FF',
          selection: '#FFFF00'
        },
        styles: {
          lineWidth: 3,
          nodeSize: 12,
          fontSize: 14,
          fontFamily: 'Arial, sans-serif',
          lineCurve: 0,
          lineStyle: 'straight',
          nodeStyle: 'square',
          labelPosition: 'below'
        }
      },

      // Colorful/vibrant mode
      vibrant: {
        name: 'Vibrant',
        description: 'Bold colors for engaging presentations',
        colors: {
          background: '#FFFEF7',
          text: '#1A1A1A',
          lines: {
            confirmed: '#E63946',
            suspected: '#457B9D',
            former: '#A8DADC'
          },
          nodes: {
            person: '#E63946',
            corporation: '#F77F00',
            government: '#06FFA5',
            financial: '#FCBF49',
            organization: '#9D4EDD'
          },
          highlight: '#E63946',
          selection: '#FCBF49'
        },
        styles: {
          lineWidth: 2,
          nodeSize: 9,
          fontSize: 12,
          fontFamily: 'Poppins, sans-serif',
          lineCurve: 0.25,
          lineStyle: 'curved',
          nodeStyle: 'circle',
          labelPosition: 'below'
        }
      },

      // Blueprint/technical mode
      blueprint: {
        name: 'Blueprint',
        description: 'Technical diagram aesthetic',
        colors: {
          background: '#0D47A1',
          text: '#FFFFFF',
          lines: {
            confirmed: '#FFFFFF',
            suspected: '#90CAF9',
            former: '#64B5F6'
          },
          nodes: {
            person: '#FFFFFF',
            corporation: '#FFFFFF',
            government: '#FFFFFF',
            financial: '#FFFFFF',
            organization: '#FFFFFF'
          },
          highlight: '#FFD700',
          selection: '#FFD700'
        },
        styles: {
          lineWidth: 1,
          nodeSize: 6,
          fontSize: 11,
          fontFamily: 'Courier New, monospace',
          lineCurve: 0,
          lineStyle: 'straight',
          nodeStyle: 'square',
          labelPosition: 'below'
        }
      },

      // Pastel/soft mode
      pastel: {
        name: 'Pastel',
        description: 'Soft, gentle colors for reports',
        colors: {
          background: '#FFF9F0',
          text: '#4A4A4A',
          lines: {
            confirmed: '#B4A7D6',
            suspected: '#C9ADA7',
            former: '#D4C5C7'
          },
          nodes: {
            person: '#B4A7D6',
            corporation: '#A8DADC',
            government: '#F1FAEE',
            financial: '#FFE5B4',
            organization: '#FFB4A2'
          },
          highlight: '#B4A7D6',
          selection: '#FFE5B4'
        },
        styles: {
          lineWidth: 1.5,
          nodeSize: 8,
          fontSize: 12,
          fontFamily: 'Lora, serif',
          lineCurve: 0.3,
          lineStyle: 'curved',
          nodeStyle: 'circle',
          labelPosition: 'below'
        }
      },

      // Custom (user-defined)
      custom: {
        name: 'Custom',
        description: 'Your personalized theme',
        colors: null, // Will be set by user
        styles: null
      }
    };
  }

  /**
   * Initializes theme system
   */
  initialize() {
    // Load saved theme
    const savedTheme = storageManager.get('currentTheme');
    const savedCustom = storageManager.get('customTheme');

    if (savedCustom) {
      this.themes.custom = JSON.parse(savedCustom);
    }

    if (savedTheme && this.themes[savedTheme]) {
      this.applyTheme(savedTheme);
    } else {
      this.applyTheme('lombardi');
    }

    this.setupEventListeners();
    logger.info('Theme system initialized');
  }

  /**
   * Sets up event listeners
   */
  setupEventListeners() {
    // Theme selector
    const themeSelect = document.getElementById('theme-select');
    if (themeSelect) {
      themeSelect.addEventListener('change', (e) => {
        this.applyTheme(e.target.value);
      });
    }

    // Custom theme button
    const customThemeBtn = document.getElementById('customize-theme');
    if (customThemeBtn) {
      customThemeBtn.addEventListener('click', () => {
        this.showThemeCustomizer();
      });
    }

    // Export theme button
    const exportThemeBtn = document.getElementById('export-theme');
    if (exportThemeBtn) {
      exportThemeBtn.addEventListener('click', () => {
        this.exportTheme();
      });
    }

    // Import theme button
    const importThemeBtn = document.getElementById('import-theme');
    if (importThemeBtn) {
      importThemeBtn.addEventListener('click', () => {
        this.importTheme();
      });
    }
  }

  /**
   * Applies a theme
   * @param {string} themeId - Theme identifier
   */
  applyTheme(themeId) {
    const theme = this.themes[themeId];
    if (!theme) {
      logger.error('Theme not found:', themeId);
      return;
    }

    this.currentTheme = themeId;

    // Apply colors
    if (theme.colors) {
      this.applyColors(theme.colors);
    }

    // Apply styles
    if (theme.styles) {
      this.applyStyles(theme.styles);
    }

    // Update UI
    this.updateThemeUI(themeId);

    // Save preference
    storageManager.set('currentTheme', themeId);

    // Trigger visualization update
    stateManager.notify('themeChanged', theme);

    logger.info('Theme applied:', themeId);
  }

  /**
   * Applies color scheme
   * @param {Object} colors - Color configuration
   */
  applyColors(colors) {
    // Update CSS variables
    const root = document.documentElement;

    root.style.setProperty('--bg-color', colors.background);
    root.style.setProperty('--text-color', colors.text);
    root.style.setProperty('--line-confirmed', colors.lines.confirmed);
    root.style.setProperty('--line-suspected', colors.lines.suspected);
    root.style.setProperty('--line-former', colors.lines.former);
    root.style.setProperty('--node-person', colors.nodes.person);
    root.style.setProperty('--node-corporation', colors.nodes.corporation);
    root.style.setProperty('--node-government', colors.nodes.government);
    root.style.setProperty('--node-financial', colors.nodes.financial);
    root.style.setProperty('--node-organization', colors.nodes.organization);
    root.style.setProperty('--highlight-color', colors.highlight);
    root.style.setProperty('--selection-color', colors.selection);

    // Store in state for D3 access
    stateManager.set('themeColors', colors);
  }

  /**
   * Applies style configuration
   * @param {Object} styles - Style configuration
   */
  applyStyles(styles) {
    // Update CSS variables
    const root = document.documentElement;

    root.style.setProperty('--line-width', `${styles.lineWidth}px`);
    root.style.setProperty('--node-size', `${styles.nodeSize}px`);
    root.style.setProperty('--font-size', `${styles.fontSize}px`);
    root.style.setProperty('--font-family', styles.fontFamily);

    // Store in state for D3 access
    stateManager.set('themeStyles', styles);
  }

  /**
   * Updates theme UI elements
   * @param {string} themeId - Theme identifier
   */
  updateThemeUI(themeId) {
    const themeSelect = document.getElementById('theme-select');
    if (themeSelect) {
      themeSelect.value = themeId;
    }

    // Update theme preview
    const preview = document.getElementById('theme-preview');
    if (preview) {
      const theme = this.themes[themeId];
      preview.style.background = theme.colors?.background || '#FFF';
    }
  }

  /**
   * Shows theme customizer modal
   */
  showThemeCustomizer() {
    const modal = document.createElement('div');
    modal.className = 'modal theme-customizer-modal';
    modal.innerHTML = `
      <div class="modal-content large">
        <div class="modal-header">
          <h2>Customize Theme</h2>
          <button class="close-modal">&times;</button>
        </div>
        <div class="modal-body">
          <div class="customizer-grid">
            <!-- Background Colors -->
            <div class="customizer-section">
              <h3>Background & Text</h3>
              <div class="color-input-group">
                <label>Background Color:</label>
                <input type="color" id="custom-bg" value="#F5F1E8">
                <input type="text" id="custom-bg-hex" value="#F5F1E8">
              </div>
              <div class="color-input-group">
                <label>Text Color:</label>
                <input type="color" id="custom-text" value="#2C2416">
                <input type="text" id="custom-text-hex" value="#2C2416">
              </div>
            </div>

            <!-- Line Colors -->
            <div class="customizer-section">
              <h3>Relationship Lines</h3>
              <div class="color-input-group">
                <label>Confirmed:</label>
                <input type="color" id="custom-line-confirmed" value="#C41E3A">
                <input type="text" id="custom-line-confirmed-hex" value="#C41E3A">
              </div>
              <div class="color-input-group">
                <label>Suspected:</label>
                <input type="color" id="custom-line-suspected" value="#8B7355">
                <input type="text" id="custom-line-suspected-hex" value="#8B7355">
              </div>
              <div class="color-input-group">
                <label>Former:</label>
                <input type="color" id="custom-line-former" value="#A0A0A0">
                <input type="text" id="custom-line-former-hex" value="#A0A0A0">
              </div>
            </div>

            <!-- Node Colors -->
            <div class="customizer-section">
              <h3>Entity Types</h3>
              <div class="color-input-group">
                <label>Person:</label>
                <input type="color" id="custom-node-person" value="#2C2416">
                <input type="text" id="custom-node-person-hex" value="#2C2416">
              </div>
              <div class="color-input-group">
                <label>Corporation:</label>
                <input type="color" id="custom-node-corporation" value="#1A4D2E">
                <input type="text" id="custom-node-corporation-hex" value="#1A4D2E">
              </div>
              <div class="color-input-group">
                <label>Government:</label>
                <input type="color" id="custom-node-government" value="#1E3A8A">
                <input type="text" id="custom-node-government-hex" value="#1E3A8A">
              </div>
              <div class="color-input-group">
                <label>Financial:</label>
                <input type="color" id="custom-node-financial" value="#92400E">
                <input type="text" id="custom-node-financial-hex" value="#92400E">
              </div>
              <div class="color-input-group">
                <label>Organization:</label>
                <input type="color" id="custom-node-organization" value="#581C87">
                <input type="text" id="custom-node-organization-hex" value="#581C87">
              </div>
            </div>

            <!-- Styles -->
            <div class="customizer-section">
              <h3>Visual Style</h3>
              <div class="style-input-group">
                <label>Line Width:</label>
                <input type="range" id="custom-line-width" min="0.5" max="5" step="0.5" value="1.5">
                <span id="line-width-value">1.5px</span>
              </div>
              <div class="style-input-group">
                <label>Node Size:</label>
                <input type="range" id="custom-node-size" min="4" max="20" step="1" value="8">
                <span id="node-size-value">8px</span>
              </div>
              <div class="style-input-group">
                <label>Font Size:</label>
                <input type="range" id="custom-font-size" min="8" max="20" step="1" value="12">
                <span id="font-size-value">12px</span>
              </div>
              <div class="style-input-group">
                <label>Line Curve:</label>
                <input type="range" id="custom-line-curve" min="0" max="1" step="0.1" value="0.3">
                <span id="line-curve-value">0.3</span>
              </div>
              <div class="style-input-group">
                <label>Font Family:</label>
                <select id="custom-font-family">
                  <option value="Georgia, serif">Georgia (Serif)</option>
                  <option value="Arial, sans-serif">Arial (Sans-serif)</option>
                  <option value="Courier New, monospace">Courier (Monospace)</option>
                  <option value="Inter, sans-serif">Inter (Modern)</option>
                  <option value="Poppins, sans-serif">Poppins (Friendly)</option>
                </select>
              </div>
            </div>

            <!-- Preview -->
            <div class="customizer-section full-width">
              <h3>Preview</h3>
              <div id="theme-preview-canvas" class="theme-preview"></div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button id="apply-custom-theme" class="btn-primary">Apply Theme</button>
          <button id="save-custom-theme" class="btn-secondary">Save as Custom</button>
          <button class="close-modal btn-secondary">Cancel</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    // Set up color input sync
    this.setupColorInputSync(modal);

    // Set up range input display
    this.setupRangeInputDisplay(modal);

    // Set up preview update
    this.setupPreviewUpdate(modal);

    // Apply button
    modal.querySelector('#apply-custom-theme').addEventListener('click', () => {
      const customTheme = this.getCustomThemeFromInputs(modal);
      this.themes.custom = customTheme;
      this.applyTheme('custom');
      modal.remove();
    });

    // Save button
    modal.querySelector('#save-custom-theme').addEventListener('click', () => {
      const customTheme = this.getCustomThemeFromInputs(modal);
      this.themes.custom = customTheme;
      storageManager.set('customTheme', JSON.stringify(customTheme));
      this.applyTheme('custom');
      modal.remove();
      alert('Custom theme saved!');
    });

    // Close buttons
    modal.querySelectorAll('.close-modal').forEach(btn => {
      btn.addEventListener('click', () => modal.remove());
    });
  }

  /**
   * Sets up color input synchronization
   */
  setupColorInputSync(modal) {
    const colorInputs = modal.querySelectorAll('input[type="color"]');
    
    colorInputs.forEach(input => {
      const hexInput = modal.querySelector(`#${input.id}-hex`);
      
      if (hexInput) {
        // Color picker changes hex input
        input.addEventListener('input', (e) => {
          hexInput.value = e.target.value;
        });

        // Hex input changes color picker
        hexInput.addEventListener('input', (e) => {
          if (/^#[0-9A-F]{6}$/i.test(e.target.value)) {
            input.value = e.target.value;
          }
        });
      }
    });
  }

  /**
   * Sets up range input value display
   */
  setupRangeInputDisplay(modal) {
    const rangeInputs = {
      'custom-line-width': 'line-width-value',
      'custom-node-size': 'node-size-value',
      'custom-font-size': 'font-size-value',
      'custom-line-curve': 'line-curve-value'
    };

    Object.entries(rangeInputs).forEach(([inputId, displayId]) => {
      const input = modal.querySelector(`#${inputId}`);
      const display = modal.querySelector(`#${displayId}`);

      if (input && display) {
        input.addEventListener('input', (e) => {
          const value = e.target.value;
          const unit = inputId.includes('curve') ? '' : 'px';
          display.textContent = `${value}${unit}`;
        });
      }
    });
  }

  /**
   * Sets up live preview update
   */
  setupPreviewUpdate(modal) {
    const inputs = modal.querySelectorAll('input, select');
    
    inputs.forEach(input => {
      input.addEventListener('input', () => {
        this.updateThemePreview(modal);
      });
    });

    // Initial preview
    this.updateThemePreview(modal);
  }

  /**
   * Updates theme preview
   */
  updateThemePreview(modal) {
    const preview = modal.querySelector('#theme-preview-canvas');
    if (!preview) return;

    const customTheme = this.getCustomThemeFromInputs(modal);

    // Create simple preview visualization
    preview.style.background = customTheme.colors.background;
    preview.innerHTML = `
      <svg width="100%" height="200">
        <line x1="50" y1="100" x2="150" y2="100" 
          stroke="${customTheme.colors.lines.confirmed}" 
          stroke-width="${customTheme.styles.lineWidth}" />
        <line x1="150" y1="100" x2="250" y2="100" 
          stroke="${customTheme.colors.lines.suspected}" 
          stroke-width="${customTheme.styles.lineWidth}" 
          stroke-dasharray="5,5" />
        <circle cx="50" cy="100" r="${customTheme.styles.nodeSize}" 
          fill="${customTheme.colors.nodes.person}" />
        <circle cx="150" cy="100" r="${customTheme.styles.nodeSize}" 
          fill="${customTheme.colors.nodes.corporation}" />
        <circle cx="250" cy="100" r="${customTheme.styles.nodeSize}" 
          fill="${customTheme.colors.nodes.government}" />
        <text x="50" y="130" 
          fill="${customTheme.colors.text}" 
          font-size="${customTheme.styles.fontSize}" 
          font-family="${customTheme.styles.fontFamily}"
          text-anchor="middle">Person</text>
        <text x="150" y="130" 
          fill="${customTheme.colors.text}" 
          font-size="${customTheme.styles.fontSize}" 
          font-family="${customTheme.styles.fontFamily}"
          text-anchor="middle">Corporation</text>
        <text x="250" y="130" 
          fill="${customTheme.colors.text}" 
          font-size="${customTheme.styles.fontSize}" 
          font-family="${customTheme.styles.fontFamily}"
          text-anchor="middle">Government</text>
      </svg>
    `;
  }

  /**
   * Gets custom theme from modal inputs
   */
  getCustomThemeFromInputs(modal) {
    return {
      name: 'Custom',
      description: 'Your personalized theme',
      colors: {
        background: modal.querySelector('#custom-bg').value,
        text: modal.querySelector('#custom-text').value,
        lines: {
          confirmed: modal.querySelector('#custom-line-confirmed').value,
          suspected: modal.querySelector('#custom-line-suspected').value,
          former: modal.querySelector('#custom-line-former').value
        },
        nodes: {
          person: modal.querySelector('#custom-node-person').value,
          corporation: modal.querySelector('#custom-node-corporation').value,
          government: modal.querySelector('#custom-node-government').value,
          financial: modal.querySelector('#custom-node-financial').value,
          organization: modal.querySelector('#custom-node-organization').value
        },
        highlight: modal.querySelector('#custom-line-confirmed').value,
        selection: modal.querySelector('#custom-line-confirmed').value
      },
      styles: {
        lineWidth: parseFloat(modal.querySelector('#custom-line-width').value),
        nodeSize: parseInt(modal.querySelector('#custom-node-size').value),
        fontSize: parseInt(modal.querySelector('#custom-font-size').value),
        fontFamily: modal.querySelector('#custom-font-family').value,
        lineCurve: parseFloat(modal.querySelector('#custom-line-curve').value),
        lineStyle: 'curved',
        nodeStyle: 'circle',
        labelPosition: 'below'
      }
    };
  }

  /**
   * Exports current theme as JSON
   */
  exportTheme() {
    const theme = this.themes[this.currentTheme];
    const json = JSON.stringify(theme, null, 2);
    
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    link.href = url;
    link.download = `${this.currentTheme}-theme.json`;
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 100);

    logger.info('Theme exported:', this.currentTheme);
  }

  /**
   * Imports theme from JSON file
   */
  async importTheme() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';

    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      try {
        const text = await file.text();
        const theme = JSON.parse(text);

        // Validate theme structure
        if (!theme.colors || !theme.styles) {
          alert('Invalid theme file');
          return;
        }

        // Save as custom theme
        this.themes.custom = theme;
        storageManager.set('customTheme', JSON.stringify(theme));
        this.applyTheme('custom');

        alert('Theme imported successfully!');
        logger.info('Theme imported from file');

      } catch (error) {
        logger.error('Failed to import theme:', error);
        alert('Failed to import theme file');
      }
    };

    input.click();
  }

  /**
   * Gets current theme
   * @returns {Object} Current theme
   */
  getCurrentTheme() {
    return this.themes[this.currentTheme];
  }

  /**
   * Gets all available themes
   * @returns {Object} All themes
   */
  getAllThemes() {
    return this.themes;
  }
}

// Export singleton instance
export const themeManager = new ThemeManager();
export default themeManager;
