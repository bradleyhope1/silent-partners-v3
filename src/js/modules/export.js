/**
 * Export Module
 * Handles high-resolution export to PNG, SVG, and PDF
 */

import { logger } from '../utils/logger.js';
import { stateManager } from './state.js';
import { 
  EXPORT_FORMATS, 
  LOMBARDI_COLORS,
  EXPORT_CANVAS_PADDING,
  EXPORT_VERTICAL_SPACE_FACTOR,
  EXPORT_CENTER_Y_FACTOR,
  EXPORT_TITLE_SIZE_FACTOR,
  EXPORT_SUBTITLE_SIZE_FACTOR,
  EXPORT_TITLE_Y_FACTOR,
  EXPORT_SUBTITLE_Y_FACTOR
} from '../utils/constants.js';

class ExportManager {
  constructor() {
    this.modal = null;
    this.canvas = null;
    this.ctx = null;
    this.currentFormat = 'print';
    this.exportData = {
      title: '',
      subtitle: '',
      notes: ''
    };
  }

  /**
   * Initializes the export modal
   */
  initialize() {
    this.modal = document.getElementById('export-modal');
    this.canvas = document.getElementById('export-preview');
    
    if (this.canvas) {
      this.ctx = this.canvas.getContext('2d');
    }

    this.setupEventListeners();
    logger.info('Export module initialized');
  }

  /**
   * Sets up event listeners for export modal
   */
  setupEventListeners() {
    // Open modal
    const createArtworkBtn = document.getElementById('create-artwork');
    if (createArtworkBtn) {
      createArtworkBtn.addEventListener('click', () => this.openModal());
    }

    // Close modal
    const closeBtn = document.getElementById('export-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.closeModal());
    }

    // Format selection
    const formatOptions = document.querySelectorAll('.format-option');
    formatOptions.forEach(option => {
      option.addEventListener('click', () => this.selectFormat(option));
      option.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          this.selectFormat(option);
        }
      });
    });

    // Input fields
    const titleInput = document.getElementById('export-title');
    const subtitleInput = document.getElementById('export-subtitle');
    const notesInput = document.getElementById('export-notes');

    if (titleInput) {
      titleInput.addEventListener('input', (e) => {
        this.exportData.title = e.target.value;
        this.updatePreview();
      });
    }

    if (subtitleInput) {
      subtitleInput.addEventListener('input', (e) => {
        this.exportData.subtitle = e.target.value;
        this.updatePreview();
      });
    }

    if (notesInput) {
      notesInput.addEventListener('input', (e) => {
        this.exportData.notes = e.target.value;
        this.updatePreview();
      });
    }

    // Download button
    const downloadBtn = document.getElementById('download-artwork');
    if (downloadBtn) {
      downloadBtn.addEventListener('click', () => this.downloadArtwork());
    }

    // Share button
    const shareBtn = document.getElementById('share-artwork');
    if (shareBtn) {
      shareBtn.addEventListener('click', () => this.shareArtwork());
    }

    // Close on outside click
    if (this.modal) {
      this.modal.addEventListener('click', (e) => {
        if (e.target === this.modal) {
          this.closeModal();
        }
      });
    }
  }

  /**
   * Opens the export modal
   */
  openModal() {
    if (!this.modal) return;

    // Pre-fill with network title
    const networkTitle = stateManager.get('networkTitle') || 'Untitled Network';
    const networkDescription = stateManager.get('networkDescription') || '';

    this.exportData.title = networkTitle;
    this.exportData.subtitle = '';
    this.exportData.notes = networkDescription;

    const titleInput = document.getElementById('export-title');
    const notesInput = document.getElementById('export-notes');

    if (titleInput) titleInput.value = networkTitle;
    if (notesInput) notesInput.value = networkDescription;

    this.modal.style.display = 'flex';
    this.modal.setAttribute('aria-hidden', 'false');

    // Generate preview
    this.updatePreview();

    logger.info('Export modal opened');
  }

  /**
   * Closes the export modal
   */
  closeModal() {
    if (!this.modal) return;

    this.modal.style.display = 'none';
    this.modal.setAttribute('aria-hidden', 'true');

    logger.info('Export modal closed');
  }

  /**
   * Selects an export format
   */
  selectFormat(option) {
    // Remove selected class from all options
    document.querySelectorAll('.format-option').forEach(opt => {
      opt.classList.remove('selected');
      opt.setAttribute('aria-checked', 'false');
    });

    // Add selected class to clicked option
    option.classList.add('selected');
    option.setAttribute('aria-checked', 'true');

    // Update current format
    this.currentFormat = option.dataset.format;

    // Update preview
    this.updatePreview();

    logger.debug(`Format selected: ${this.currentFormat}`);
  }

  /**
   * Updates the preview canvas
   */
  updatePreview() {
    if (!this.canvas || !this.ctx) return;

    try {
      const format = EXPORT_FORMATS[this.currentFormat];
      if (!format) return;

      // Set canvas size (scaled down for preview)
      const scale = 0.2; // 20% of actual size for preview
      this.canvas.width = format.width * scale;
      this.canvas.height = format.height * scale;

      // Clear canvas
      this.ctx.fillStyle = LOMBARDI_COLORS.background;
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

      // Render network visualization
      this.renderNetworkToCanvas(this.ctx, this.canvas.width, this.canvas.height, scale);

      // Render title card if enabled
      const showTitleCard = document.getElementById('show-title-card')?.checked;
      if (showTitleCard && this.exportData.title) {
        this.renderTitleCard(this.ctx, this.canvas.width, this.canvas.height);
      }

      logger.debug('Preview updated');
    } catch (error) {
      logger.error('Failed to update preview:', error);
    }
  }

  /**
   * Renders the network visualization to canvas
   */
  renderNetworkToCanvas(ctx, width, height, scale) {
    const nodes = stateManager.get('nodes');
    const links = stateManager.get('links');

    if (!nodes || !links) return;

    // Calculate bounds
    const bounds = this.calculateBounds(nodes);
    const padding = width * EXPORT_CANVAS_PADDING;

    // Calculate scale to fit
    const scaleX = (width - 2 * padding) / (bounds.maxX - bounds.minX || 1);
    const scaleY = (height - 2 * padding) / (bounds.maxY - bounds.minY || 1);
    const fitScale = Math.min(scaleX, scaleY) * scale;

    // Calculate offset to center
    const offsetX = (width - (bounds.maxX - bounds.minX) * fitScale) / 2 - bounds.minX * fitScale;
    const offsetY = (height - (bounds.maxY - bounds.minY) * fitScale) / 2 - bounds.minY * fitScale;

    // Draw links
    ctx.strokeStyle = LOMBARDI_COLORS.lines.confirmed;
    ctx.lineWidth = 1.5 * scale;

    links.forEach(link => {
      const source = link.source.x !== undefined ? link.source : nodes.find(n => n.id === link.source);
      const target = link.target.x !== undefined ? link.target : nodes.find(n => n.id === link.target);

      if (!source || !target) return;

      const sx = source.x * fitScale + offsetX;
      const sy = source.y * fitScale + offsetY;
      const tx = target.x * fitScale + offsetX;
      const ty = target.y * fitScale + offsetY;

      // Set line style based on status
      ctx.strokeStyle = LOMBARDI_COLORS.lines[link.status || 'confirmed'];

      ctx.beginPath();
      ctx.moveTo(sx, sy);

      // Draw curved line
      const curvature = stateManager.get('curvature') || 1.0;
      const dx = tx - sx;
      const dy = ty - sy;
      const dr = Math.sqrt(dx * dx + dy * dy) * curvature;

      if (link.status === 'former') {
        ctx.lineTo(tx, ty);
      } else {
        const mx = (sx + tx) / 2 + dy * 0.2 * curvature;
        const my = (sy + ty) / 2 - dx * 0.2 * curvature;
        ctx.quadraticCurveTo(mx, my, tx, ty);
      }

      ctx.stroke();
    });

    // Draw nodes
    nodes.forEach(node => {
      if (!node.x || !node.y) return;

      const x = node.x * fitScale + offsetX;
      const y = node.y * fitScale + offsetY;
      const radius = (8 + (node.importance || 0.5) * 12) * scale;

      ctx.fillStyle = LOMBARDI_COLORS.nodes[node.type || 'person'];
      ctx.strokeStyle = LOMBARDI_COLORS.text;
      ctx.lineWidth = 1 * scale;

      ctx.beginPath();
      ctx.arc(x, y, radius, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();

      // Draw label
      ctx.fillStyle = LOMBARDI_COLORS.text;
      ctx.font = `${10 * scale}px Arial`;
      ctx.textAlign = 'center';
      ctx.fillText(node.name, x, y + radius + 15 * scale);
    });
  }

  /**
   * Renders the title card
   */
  renderTitleCard(ctx, width, height) {
    const titleSize = width * EXPORT_TITLE_SIZE_FACTOR;
    const subtitleSize = width * EXPORT_SUBTITLE_SIZE_FACTOR;

    // Title
    if (this.exportData.title) {
      ctx.fillStyle = LOMBARDI_COLORS.text;
      ctx.font = `bold ${titleSize}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText(this.exportData.title, width / 2, height * EXPORT_TITLE_Y_FACTOR);
    }

    // Subtitle
    if (this.exportData.subtitle) {
      ctx.font = `${subtitleSize}px Georgia, serif`;
      ctx.fillText(this.exportData.subtitle, width / 2, height * EXPORT_SUBTITLE_Y_FACTOR);
    }

    // Notes (bottom)
    if (this.exportData.notes) {
      ctx.font = `${subtitleSize * 0.8}px Arial`;
      ctx.textAlign = 'center';
      const lines = this.wrapText(ctx, this.exportData.notes, width * 0.8);
      lines.forEach((line, i) => {
        ctx.fillText(line, width / 2, height * 0.95 - (lines.length - i - 1) * subtitleSize);
      });
    }
  }

  /**
   * Wraps text to fit within a given width
   */
  wrapText(ctx, text, maxWidth) {
    const words = text.split(' ');
    const lines = [];
    let currentLine = '';

    words.forEach(word => {
      const testLine = currentLine + (currentLine ? ' ' : '') + word;
      const metrics = ctx.measureText(testLine);

      if (metrics.width > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    });

    if (currentLine) {
      lines.push(currentLine);
    }

    return lines;
  }

  /**
   * Calculates the bounding box of all nodes
   */
  calculateBounds(nodes) {
    let minX = Infinity, minY = Infinity;
    let maxX = -Infinity, maxY = -Infinity;

    nodes.forEach(node => {
      if (node.x !== undefined && node.y !== undefined) {
        minX = Math.min(minX, node.x);
        minY = Math.min(minY, node.y);
        maxX = Math.max(maxX, node.x);
        maxY = Math.max(maxY, node.y);
      }
    });

    return { minX, minY, maxX, maxY };
  }

  /**
   * Downloads the artwork as PNG
   */
  async downloadArtwork() {
    try {
      const format = EXPORT_FORMATS[this.currentFormat];
      
      // Create high-res canvas
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = format.width;
      exportCanvas.height = format.height;
      const exportCtx = exportCanvas.getContext('2d');

      // Clear background
      exportCtx.fillStyle = LOMBARDI_COLORS.background;
      exportCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

      // Render network at full resolution
      this.renderNetworkToCanvas(exportCtx, exportCanvas.width, exportCanvas.height, 1.0);

      // Render title card if enabled
      const showTitleCard = document.getElementById('show-title-card')?.checked;
      if (showTitleCard && this.exportData.title) {
        this.renderTitleCard(exportCtx, exportCanvas.width, exportCanvas.height);
      }

      // Convert to blob and download
      exportCanvas.toBlob((blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        const filename = `${this.exportData.title || 'network'}-${Date.now()}.png`;
        
        link.href = url;
        link.download = filename;
        link.click();

        // Cleanup
        setTimeout(() => URL.revokeObjectURL(url), 100);

        logger.info('Artwork downloaded:', filename);
      }, 'image/png');

    } catch (error) {
      logger.error('Failed to download artwork:', error);
      alert('Failed to download artwork. Please try again.');
    }
  }

  /**
   * Shares the artwork (Web Share API or fallback)
   */
  async shareArtwork() {
    try {
      const format = EXPORT_FORMATS[this.currentFormat];
      
      // Create high-res canvas
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = format.width;
      exportCanvas.height = format.height;
      const exportCtx = exportCanvas.getContext('2d');

      // Render
      exportCtx.fillStyle = LOMBARDI_COLORS.background;
      exportCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
      this.renderNetworkToCanvas(exportCtx, exportCanvas.width, exportCanvas.height, 1.0);

      const showTitleCard = document.getElementById('show-title-card')?.checked;
      if (showTitleCard && this.exportData.title) {
        this.renderTitleCard(exportCtx, exportCanvas.width, exportCanvas.height);
      }

      // Convert to blob
      exportCanvas.toBlob(async (blob) => {
        const file = new File([blob], `${this.exportData.title || 'network'}.png`, { type: 'image/png' });

        // Try Web Share API
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: this.exportData.title || 'Network Visualization',
            text: this.exportData.subtitle || 'Created with Silent Partners',
            files: [file]
          });
          logger.info('Artwork shared via Web Share API');
        } else {
          // Fallback: copy link to clipboard
          alert('Sharing not supported on this device. The image will be downloaded instead.');
          this.downloadArtwork();
        }
      }, 'image/png');

    } catch (error) {
      logger.error('Failed to share artwork:', error);
      alert('Failed to share artwork. Please try downloading instead.');
    }
  }
}

// Export singleton instance
export const exportManager = new ExportManager();
export default exportManager;
