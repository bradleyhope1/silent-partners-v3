/**
 * Shareability Module
 * Handles sharing, embeds, social media optimization, and presentation modes
 */

import { logger } from '../utils/logger.js';
import { stateManager } from './state.js';
import { exportManager } from './export.js';
import { cloudStorageManager } from './cloud.js';
import { themeManager } from './themes.js';

class ShareabilityManager {
  constructor() {
    this.shareUrl = null;
    this.embedCode = null;
  }

  /**
   * Initializes shareability features
   */
  initialize() {
    this.setupEventListeners();
    logger.info('Shareability manager initialized');
  }

  /**
   * Sets up event listeners
   */
  setupEventListeners() {
    // Share button
    const shareBtn = document.getElementById('share-network');
    if (shareBtn) {
      shareBtn.addEventListener('click', () => this.showShareModal());
    }

    // Embed button
    const embedBtn = document.getElementById('generate-embed');
    if (embedBtn) {
      embedBtn.addEventListener('click', () => this.showEmbedModal());
    }

    // Social media share buttons
    const twitterBtn = document.getElementById('share-twitter');
    const linkedinBtn = document.getElementById('share-linkedin');
    const facebookBtn = document.getElementById('share-facebook');

    if (twitterBtn) {
      twitterBtn.addEventListener('click', () => this.shareToTwitter());
    }

    if (linkedinBtn) {
      linkedinBtn.addEventListener('click', () => this.shareToLinkedIn());
    }

    if (facebookBtn) {
      facebookBtn.addEventListener('click', () => this.shareToFacebook());
    }

    // Presentation mode
    const presentBtn = document.getElementById('presentation-mode');
    if (presentBtn) {
      presentBtn.addEventListener('click', () => this.enterPresentationMode());
    }
  }

  /**
   * Shows share modal
   */
  async showShareModal() {
    const modal = document.createElement('div');
    modal.className = 'modal share-modal';
    modal.innerHTML = `
      <div class="modal-content">
        <div class="modal-header">
          <h2>Share Network</h2>
          <button class="close-modal">&times;</button>
        </div>
        <div class="modal-body">
          <div class="share-options">
            <!-- Cloud Share -->
            <div class="share-option">
              <h3>🔗 Share Link</h3>
              <p>Upload to cloud and get a shareable link</p>
              <div class="share-link-container">
                <input type="text" id="share-link-input" readonly placeholder="Click 'Generate Link' to create">
                <button id="generate-share-link" class="btn-primary">Generate Link</button>
                <button id="copy-share-link" class="btn-secondary" disabled>Copy</button>
              </div>
              <div class="share-permissions">
                <label>
                  <input type="radio" name="permission" value="view" checked>
                  View only
                </label>
                <label>
                  <input type="radio" name="permission" value="edit">
                  Can edit
                </label>
              </div>
            </div>

            <!-- Social Media -->
            <div class="share-option">
              <h3>📱 Social Media</h3>
              <p>Share on social platforms</p>
              <div class="social-buttons">
                <button id="share-twitter-modal" class="social-btn twitter">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M23 3a10.9 10.9 0 01-3.14 1.53 4.48 4.48 0 00-7.86 3v1A10.66 10.66 0 013 4s-4 9 5 13a11.64 11.64 0 01-7 2c9 5 20 0 20-11.5a4.5 4.5 0 00-.08-.83A7.72 7.72 0 0023 3z"/>
                  </svg>
                  Twitter
                </button>
                <button id="share-linkedin-modal" class="social-btn linkedin">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6zM2 9h4v12H2z"/>
                    <circle cx="4" cy="4" r="2"/>
                  </svg>
                  LinkedIn
                </button>
                <button id="share-facebook-modal" class="social-btn facebook">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z"/>
                  </svg>
                  Facebook
                </button>
              </div>
            </div>

            <!-- Export Image -->
            <div class="share-option">
              <h3>🖼️ Export Image</h3>
              <p>Download high-resolution image for sharing</p>
              <div class="export-presets">
                <button class="preset-btn" data-preset="twitter">Twitter (1200x675)</button>
                <button class="preset-btn" data-preset="instagram">Instagram (1080x1080)</button>
                <button class="preset-btn" data-preset="linkedin">LinkedIn (1200x627)</button>
                <button class="preset-btn" data-preset="presentation">Presentation (1920x1080)</button>
              </div>
            </div>

            <!-- QR Code -->
            <div class="share-option">
              <h3>📱 QR Code</h3>
              <p>Generate QR code for mobile sharing</p>
              <div id="qr-code-container"></div>
              <button id="generate-qr" class="btn-secondary">Generate QR Code</button>
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    // Set up event listeners
    this.setupShareModalListeners(modal);

    // Close modal
    modal.querySelectorAll('.close-modal').forEach(btn => {
      btn.addEventListener('click', () => modal.remove());
    });
  }

  /**
   * Sets up share modal event listeners
   */
  setupShareModalListeners(modal) {
    // Generate share link
    modal.querySelector('#generate-share-link').addEventListener('click', async () => {
      const permission = modal.querySelector('input[name="permission"]:checked').value;
      const link = await this.generateShareLink(permission);
      
      if (link) {
        const input = modal.querySelector('#share-link-input');
        input.value = link;
        modal.querySelector('#copy-share-link').disabled = false;
      }
    });

    // Copy share link
    modal.querySelector('#copy-share-link').addEventListener('click', () => {
      const input = modal.querySelector('#share-link-input');
      input.select();
      document.execCommand('copy');
      alert('Link copied to clipboard!');
    });

    // Social media buttons
    modal.querySelector('#share-twitter-modal').addEventListener('click', () => {
      this.shareToTwitter();
    });

    modal.querySelector('#share-linkedin-modal').addEventListener('click', () => {
      this.shareToLinkedIn();
    });

    modal.querySelector('#share-facebook-modal').addEventListener('click', () => {
      this.shareToFacebook();
    });

    // Export presets
    modal.querySelectorAll('.preset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const preset = btn.dataset.preset;
        this.exportForSocialMedia(preset);
      });
    });

    // QR code
    modal.querySelector('#generate-qr').addEventListener('click', async () => {
      const link = await this.generateShareLink('view');
      if (link) {
        this.generateQRCode(link, modal.querySelector('#qr-code-container'));
      }
    });
  }

  /**
   * Generates shareable link
   * @param {string} permission - 'view' or 'edit'
   * @returns {Promise<string>} Share URL
   */
  async generateShareLink(permission = 'view') {
    try {
      logger.info('Generating share link...');

      // Save to cloud
      const shareId = await cloudStorageManager.saveToCloud({
        permission,
        expiresIn: null // Never expires
      });

      if (!shareId) {
        alert('Failed to generate share link. Please try again.');
        return null;
      }

      // Generate URL
      const baseUrl = window.location.origin + window.location.pathname;
      this.shareUrl = `${baseUrl}?share=${shareId}&permission=${permission}`;

      logger.info('Share link generated:', this.shareUrl);
      return this.shareUrl;

    } catch (error) {
      logger.error('Failed to generate share link:', error);
      alert('Failed to generate share link');
      return null;
    }
  }

  /**
   * Shares to Twitter
   */
  async shareToTwitter() {
    const nodes = stateManager.get('nodes');
    const links = stateManager.get('links');

    const text = `Check out this network visualization: ${nodes.length} entities, ${links.length} connections`;
    const url = this.shareUrl || window.location.href;
    const hashtags = 'NetworkAnalysis,DataViz,Investigation';

    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}&hashtags=${hashtags}`;

    window.open(twitterUrl, '_blank', 'width=550,height=420');

    logger.info('Shared to Twitter');
  }

  /**
   * Shares to LinkedIn
   */
  async shareToLinkedIn() {
    const url = this.shareUrl || window.location.href;
    const linkedinUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;

    window.open(linkedinUrl, '_blank', 'width=550,height=420');

    logger.info('Shared to LinkedIn');
  }

  /**
   * Shares to Facebook
   */
  async shareToFacebook() {
    const url = this.shareUrl || window.location.href;
    const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;

    window.open(facebookUrl, '_blank', 'width=550,height=420');

    logger.info('Shared to Facebook');
  }

  /**
   * Exports image optimized for social media platform
   * @param {string} preset - Platform preset
   */
  async exportForSocialMedia(preset) {
    const presets = {
      twitter: { width: 1200, height: 675, name: 'Twitter Post' },
      instagram: { width: 1080, height: 1080, name: 'Instagram Post' },
      linkedin: { width: 1200, height: 627, name: 'LinkedIn Post' },
      presentation: { width: 1920, height: 1080, name: 'Presentation Slide' }
    };

    const config = presets[preset];
    if (!config) return;

    // Export with specific dimensions
    await exportManager.exportImage({
      width: config.width,
      height: config.height,
      format: 'png',
      quality: 1.0,
      filename: `network-${preset}.png`,
      includeTitle: true,
      includeWatermark: false
    });

    logger.info('Exported for social media:', preset);
  }

  /**
   * Shows embed modal
   */
  showEmbedModal() {
    const modal = document.createElement('div');
    modal.className = 'modal embed-modal';
    modal.innerHTML = `
      <div class="modal-content">
        <div class="modal-header">
          <h2>Embed Network</h2>
          <button class="close-modal">&times;</button>
        </div>
        <div class="modal-body">
          <div class="embed-options">
            <h3>Embed Options</h3>
            
            <div class="embed-option">
              <label>Width:</label>
              <input type="number" id="embed-width" value="800" min="400" max="2000">
              <span>px</span>
            </div>

            <div class="embed-option">
              <label>Height:</label>
              <input type="number" id="embed-height" value="600" min="300" max="1500">
              <span>px</span>
            </div>

            <div class="embed-option">
              <label>
                <input type="checkbox" id="embed-interactive" checked>
                Interactive (allow zoom/pan)
              </label>
            </div>

            <div class="embed-option">
              <label>
                <input type="checkbox" id="embed-controls" checked>
                Show controls
              </label>
            </div>

            <div class="embed-option">
              <label>Theme:</label>
              <select id="embed-theme">
                <option value="lombardi">Lombardi Classic</option>
                <option value="clean">Clean Minimal</option>
                <option value="dark">Dark Mode</option>
                <option value="corporate">Corporate</option>
              </select>
            </div>

            <button id="generate-embed-code" class="btn-primary">Generate Embed Code</button>
          </div>

          <div class="embed-code-container">
            <h3>Embed Code</h3>
            <textarea id="embed-code" readonly rows="10"></textarea>
            <button id="copy-embed-code" class="btn-secondary">Copy Code</button>
          </div>

          <div class="embed-preview">
            <h3>Preview</h3>
            <div id="embed-preview-container"></div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    // Set up event listeners
    modal.querySelector('#generate-embed-code').addEventListener('click', async () => {
      const code = await this.generateEmbedCode({
        width: modal.querySelector('#embed-width').value,
        height: modal.querySelector('#embed-height').value,
        interactive: modal.querySelector('#embed-interactive').checked,
        controls: modal.querySelector('#embed-controls').checked,
        theme: modal.querySelector('#embed-theme').value
      });

      modal.querySelector('#embed-code').value = code;
      modal.querySelector('#embed-preview-container').innerHTML = code;
    });

    modal.querySelector('#copy-embed-code').addEventListener('click', () => {
      const textarea = modal.querySelector('#embed-code');
      textarea.select();
      document.execCommand('copy');
      alert('Embed code copied to clipboard!');
    });

    modal.querySelector('.close-modal').addEventListener('click', () => {
      modal.remove();
    });
  }

  /**
   * Generates embed code
   * @param {Object} options - Embed options
   * @returns {Promise<string>} Embed HTML code
   */
  async generateEmbedCode(options) {
    // Generate share link first
    const shareLink = await this.generateShareLink('view');

    if (!shareLink) {
      return '<!-- Failed to generate embed code -->';
    }

    const { width, height, interactive, controls, theme } = options;

    const embedCode = `<iframe 
  src="${shareLink}&embed=true&theme=${theme}&interactive=${interactive}&controls=${controls}"
  width="${width}"
  height="${height}"
  frameborder="0"
  style="border: 1px solid #ccc; border-radius: 4px;"
  allowfullscreen
></iframe>`;

    this.embedCode = embedCode;
    logger.info('Embed code generated');

    return embedCode;
  }

  /**
   * Generates QR code for URL
   * @param {string} url - URL to encode
   * @param {HTMLElement} container - Container element
   */
  generateQRCode(url, container) {
    // Simple QR code generation using API
    const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(url)}`;

    container.innerHTML = `
      <img src="${qrApiUrl}" alt="QR Code" style="max-width: 200px;">
      <p style="font-size: 12px; color: #666;">Scan to view network</p>
    `;

    logger.info('QR code generated');
  }

  /**
   * Enters presentation mode
   */
  enterPresentationMode() {
    // Hide UI elements
    document.querySelectorAll('.sidebar, .controls, .toolbar').forEach(el => {
      el.style.display = 'none';
    });

    // Fullscreen
    const elem = document.documentElement;
    if (elem.requestFullscreen) {
      elem.requestFullscreen();
    } else if (elem.webkitRequestFullscreen) {
      elem.webkitRequestFullscreen();
    } else if (elem.msRequestFullscreen) {
      elem.msRequestFullscreen();
    }

    // Add exit button
    const exitBtn = document.createElement('button');
    exitBtn.id = 'exit-presentation';
    exitBtn.className = 'exit-presentation-btn';
    exitBtn.innerHTML = 'Exit Presentation (ESC)';
    exitBtn.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      padding: 10px 20px;
      background: rgba(0,0,0,0.7);
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      z-index: 10000;
    `;

    document.body.appendChild(exitBtn);

    exitBtn.addEventListener('click', () => {
      this.exitPresentationMode();
    });

    // ESC key to exit
    const escHandler = (e) => {
      if (e.key === 'Escape') {
        this.exitPresentationMode();
        document.removeEventListener('keydown', escHandler);
      }
    };
    document.addEventListener('keydown', escHandler);

    logger.info('Entered presentation mode');
  }

  /**
   * Exits presentation mode
   */
  exitPresentationMode() {
    // Show UI elements
    document.querySelectorAll('.sidebar, .controls, .toolbar').forEach(el => {
      el.style.display = '';
    });

    // Exit fullscreen
    if (document.exitFullscreen) {
      document.exitFullscreen();
    } else if (document.webkitExitFullscreen) {
      document.webkitExitFullscreen();
    } else if (document.msExitFullscreen) {
      document.msExitFullscreen();
    }

    // Remove exit button
    const exitBtn = document.getElementById('exit-presentation');
    if (exitBtn) {
      exitBtn.remove();
    }

    logger.info('Exited presentation mode');
  }

  /**
   * Generates Open Graph meta tags for social media
   * @returns {string} Meta tags HTML
   */
  generateOpenGraphTags() {
    const nodes = stateManager.get('nodes');
    const links = stateManager.get('links');

    const title = `Network Visualization: ${nodes.length} Entities`;
    const description = `Interactive network showing ${nodes.length} entities and ${links.length} connections`;
    const url = this.shareUrl || window.location.href;

    return `
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${url}">
<meta property="og:type" content="website">
<meta property="og:image" content="${url}/preview.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${url}/preview.png">
    `.trim();
  }

  /**
   * Copies network to clipboard
   */
  async copyToClipboard() {
    try {
      // Export as image
      const imageBlob = await exportManager.exportAsBlob({
        format: 'png',
        width: 1200,
        height: 675
      });

      // Copy to clipboard
      await navigator.clipboard.write([
        new ClipboardItem({
          'image/png': imageBlob
        })
      ]);

      alert('Network copied to clipboard!');
      logger.info('Network copied to clipboard');

    } catch (error) {
      logger.error('Failed to copy to clipboard:', error);
      alert('Failed to copy to clipboard');
    }
  }
}

// Export singleton instance
export const shareabilityManager = new ShareabilityManager();
export default shareabilityManager;
