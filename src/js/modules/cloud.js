/**
 * Cloud Storage Module
 * Handles cloud storage, authentication, and real-time collaboration
 * 
 * This module provides a backend-agnostic interface that can work with:
 * - Firebase (recommended for quick setup)
 * - Supabase (recommended for PostgreSQL and open-source preference)
 * - Custom backend
 */

import { logger } from '../utils/logger.js';
import { stateManager } from './state.js';
import { storageManager } from './storage.js';

class CloudStorageManager {
  constructor() {
    this.backend = null;
    this.user = null;
    this.currentNetworkId = null;
    this.isConnected = false;
    this.autoSaveInterval = null;
    this.syncEnabled = false;
  }

  /**
   * Initializes cloud storage with the specified backend
   * @param {string} backendType - 'firebase', 'supabase', or 'custom'
   * @param {Object} config - Backend configuration
   */
  async initialize(backendType = 'firebase', config = {}) {
    try {
      logger.info(`Initializing cloud storage with ${backendType}`);

      switch (backendType) {
        case 'firebase':
          this.backend = new FirebaseBackend(config);
          break;
        case 'supabase':
          this.backend = new SupabaseBackend(config);
          break;
        case 'custom':
          this.backend = new CustomBackend(config);
          break;
        default:
          throw new Error(`Unknown backend type: ${backendType}`);
      }

      await this.backend.initialize();
      this.setupEventListeners();
      this.isConnected = true;

      logger.info('Cloud storage initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize cloud storage:', error);
      throw error;
    }
  }

  /**
   * Sets up event listeners for cloud storage
   */
  setupEventListeners() {
    // Save to cloud button
    const saveCloudBtn = document.getElementById('save-cloud');
    if (saveCloudBtn) {
      saveCloudBtn.addEventListener('click', () => this.saveToCloud());
    }

    // Load from cloud button
    const loadCloudBtn = document.getElementById('load-cloud');
    if (loadCloudBtn) {
      loadCloudBtn.addEventListener('click', () => this.showNetworkList());
    }

    // Login button
    const loginBtn = document.getElementById('login-button');
    if (loginBtn) {
      loginBtn.addEventListener('click', () => this.showLoginModal());
    }

    // Logout button
    const logoutBtn = document.getElementById('logout-button');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => this.logout());
    }

    // Share button
    const shareBtn = document.getElementById('share-network');
    if (shareBtn) {
      shareBtn.addEventListener('click', () => this.shareNetwork());
    }

    // Auto-save toggle
    const autoSaveToggle = document.getElementById('auto-save-toggle');
    if (autoSaveToggle) {
      autoSaveToggle.addEventListener('change', (e) => {
        this.toggleAutoSave(e.target.checked);
      });
    }
  }

  /**
   * Authenticates the user
   * @param {string} email - User email
   * @param {string} password - User password
   * @returns {Promise<Object>} User object
   */
  async login(email, password) {
    try {
      logger.info('Logging in user');

      const user = await this.backend.login(email, password);
      this.user = user;

      this.updateAuthUI();

      logger.info('User logged in successfully');
      return user;
    } catch (error) {
      logger.error('Login failed:', error);
      throw error;
    }
  }

  /**
   * Registers a new user
   * @param {string} email - User email
   * @param {string} password - User password
   * @param {string} name - User name
   * @returns {Promise<Object>} User object
   */
  async register(email, password, name) {
    try {
      logger.info('Registering new user');

      const user = await this.backend.register(email, password, name);
      this.user = user;

      this.updateAuthUI();

      logger.info('User registered successfully');
      return user;
    } catch (error) {
      logger.error('Registration failed:', error);
      throw error;
    }
  }

  /**
   * Logs out the current user
   */
  async logout() {
    try {
      logger.info('Logging out user');

      await this.backend.logout();
      this.user = null;
      this.currentNetworkId = null;

      this.stopAutoSave();
      this.updateAuthUI();

      logger.info('User logged out successfully');
    } catch (error) {
      logger.error('Logout failed:', error);
      throw error;
    }
  }

  /**
   * Saves the current network to cloud
   * @returns {Promise<string>} Network ID
   */
  async saveToCloud() {
    if (!this.user) {
      this.showLoginModal();
      return;
    }

    try {
      logger.info('Saving network to cloud');

      const networkData = {
        title: stateManager.get('networkTitle') || 'Untitled Network',
        description: stateManager.get('networkDescription') || '',
        nodes: stateManager.get('nodes'),
        links: stateManager.get('links'),
        settings: {
          currentLayout: stateManager.get('currentLayout'),
          curvature: stateManager.get('curvature'),
          showDates: stateManager.get('showDates')
        },
        updatedAt: new Date().toISOString()
      };

      let networkId;
      if (this.currentNetworkId) {
        // Update existing network
        await this.backend.updateNetwork(this.currentNetworkId, networkData);
        networkId = this.currentNetworkId;
      } else {
        // Create new network
        networkId = await this.backend.createNetwork(networkData);
        this.currentNetworkId = networkId;
      }

      this.showNotification('Network saved to cloud', 'success');
      this.updateSyncIndicator('synced');

      logger.info('Network saved to cloud:', networkId);
      return networkId;
    } catch (error) {
      logger.error('Failed to save to cloud:', error);
      this.showNotification('Failed to save to cloud', 'error');
      throw error;
    }
  }

  /**
   * Loads a network from cloud
   * @param {string} networkId - Network ID to load
   */
  async loadFromCloud(networkId) {
    if (!this.user) {
      this.showLoginModal();
      return;
    }

    try {
      logger.info('Loading network from cloud:', networkId);

      const networkData = await this.backend.getNetwork(networkId);

      // Update state
      stateManager.update({
        nodes: networkData.nodes,
        links: networkData.links,
        networkTitle: networkData.title,
        networkDescription: networkData.description,
        currentLayout: networkData.settings?.currentLayout || 'force',
        curvature: networkData.settings?.curvature || 1.0,
        showDates: networkData.settings?.showDates || false
      });

      this.currentNetworkId = networkId;

      // Update UI
      const titleInput = document.getElementById('network-title');
      const descInput = document.getElementById('network-description');
      if (titleInput) titleInput.value = networkData.title;
      if (descInput) descInput.value = networkData.description;

      // Update visualization
      const { visualizationManager } = await import('./visualization.js');
      visualizationManager.update();

      this.showNotification('Network loaded from cloud', 'success');

      logger.info('Network loaded from cloud successfully');
    } catch (error) {
      logger.error('Failed to load from cloud:', error);
      this.showNotification('Failed to load from cloud', 'error');
      throw error;
    }
  }

  /**
   * Lists all networks for the current user
   * @returns {Promise<Array>} List of networks
   */
  async listNetworks() {
    if (!this.user) {
      return [];
    }

    try {
      const networks = await this.backend.listNetworks();
      return networks;
    } catch (error) {
      logger.error('Failed to list networks:', error);
      return [];
    }
  }

  /**
   * Deletes a network
   * @param {string} networkId - Network ID to delete
   */
  async deleteNetwork(networkId) {
    if (!this.user) {
      return;
    }

    try {
      await this.backend.deleteNetwork(networkId);
      
      if (this.currentNetworkId === networkId) {
        this.currentNetworkId = null;
      }

      this.showNotification('Network deleted', 'success');
      logger.info('Network deleted:', networkId);
    } catch (error) {
      logger.error('Failed to delete network:', error);
      this.showNotification('Failed to delete network', 'error');
      throw error;
    }
  }

  /**
   * Shares a network with others
   * @param {string} permission - 'view' or 'edit'
   * @returns {Promise<string>} Share URL
   */
  async shareNetwork(permission = 'view') {
    if (!this.user || !this.currentNetworkId) {
      this.showNotification('Please save the network first', 'warning');
      return;
    }

    try {
      const shareUrl = await this.backend.createShareLink(this.currentNetworkId, permission);
      
      // Copy to clipboard
      await navigator.clipboard.writeText(shareUrl);
      
      this.showNotification('Share link copied to clipboard', 'success');
      
      logger.info('Network shared:', shareUrl);
      return shareUrl;
    } catch (error) {
      logger.error('Failed to share network:', error);
      this.showNotification('Failed to create share link', 'error');
      throw error;
    }
  }

  /**
   * Enables or disables auto-save
   * @param {boolean} enabled - Whether to enable auto-save
   */
  toggleAutoSave(enabled) {
    if (enabled) {
      this.startAutoSave();
    } else {
      this.stopAutoSave();
    }
  }

  /**
   * Starts auto-save (every 30 seconds)
   */
  startAutoSave() {
    if (this.autoSaveInterval) {
      return;
    }

    this.autoSaveInterval = setInterval(() => {
      if (this.user && this.currentNetworkId) {
        this.saveToCloud().catch(error => {
          logger.error('Auto-save failed:', error);
        });
      }
    }, 30000); // 30 seconds

    logger.info('Auto-save enabled');
  }

  /**
   * Stops auto-save
   */
  stopAutoSave() {
    if (this.autoSaveInterval) {
      clearInterval(this.autoSaveInterval);
      this.autoSaveInterval = null;
      logger.info('Auto-save disabled');
    }
  }

  /**
   * Updates the authentication UI
   */
  updateAuthUI() {
    const loginBtn = document.getElementById('login-button');
    const logoutBtn = document.getElementById('logout-button');
    const userInfo = document.getElementById('user-info');
    const cloudControls = document.getElementById('cloud-controls');

    if (this.user) {
      if (loginBtn) loginBtn.style.display = 'none';
      if (logoutBtn) logoutBtn.style.display = 'block';
      if (userInfo) {
        userInfo.textContent = this.user.email;
        userInfo.style.display = 'block';
      }
      if (cloudControls) cloudControls.style.display = 'block';
    } else {
      if (loginBtn) loginBtn.style.display = 'block';
      if (logoutBtn) logoutBtn.style.display = 'none';
      if (userInfo) userInfo.style.display = 'none';
      if (cloudControls) cloudControls.style.display = 'none';
    }
  }

  /**
   * Updates the sync indicator
   * @param {string} status - 'syncing', 'synced', 'error'
   */
  updateSyncIndicator(status) {
    const indicator = document.getElementById('sync-indicator');
    if (!indicator) return;

    indicator.className = `sync-indicator sync-${status}`;
    
    const statusText = {
      syncing: 'Syncing...',
      synced: 'Synced',
      error: 'Sync error'
    };

    indicator.textContent = statusText[status] || '';
  }

  /**
   * Shows a notification to the user
   * @param {string} message - Notification message
   * @param {string} type - 'success', 'error', 'warning', 'info'
   */
  showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;

    // Add to DOM
    const container = document.getElementById('notification-container') || document.body;
    container.appendChild(notification);

    // Auto-remove after 3 seconds
    setTimeout(() => {
      notification.classList.add('fade-out');
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  }

  /**
   * Shows the login modal
   */
  showLoginModal() {
    // This would open a login modal
    // Implementation depends on UI framework
    logger.info('Show login modal');
  }

  /**
   * Shows the network list modal
   */
  async showNetworkList() {
    // This would open a network list modal
    // Implementation depends on UI framework
    const networks = await this.listNetworks();
    logger.info('Show network list:', networks);
  }
}

/**
 * Firebase Backend Implementation
 */
class FirebaseBackend {
  constructor(config) {
    this.config = config;
    this.db = null;
    this.auth = null;
  }

  async initialize() {
    // Firebase initialization would go here
    // This is a placeholder for the actual Firebase SDK integration
    logger.info('Firebase backend initialized (placeholder)');
  }

  async login(email, password) {
    // Firebase auth login
    logger.info('Firebase login (placeholder)');
    return { id: '1', email, name: 'User' };
  }

  async register(email, password, name) {
    // Firebase auth register
    logger.info('Firebase register (placeholder)');
    return { id: '1', email, name };
  }

  async logout() {
    // Firebase auth logout
    logger.info('Firebase logout (placeholder)');
  }

  async createNetwork(data) {
    // Firebase Firestore create
    logger.info('Firebase create network (placeholder)');
    return 'network-id-' + Date.now();
  }

  async updateNetwork(id, data) {
    // Firebase Firestore update
    logger.info('Firebase update network (placeholder)');
  }

  async getNetwork(id) {
    // Firebase Firestore get
    logger.info('Firebase get network (placeholder)');
    return { title: 'Network', description: '', nodes: [], links: [] };
  }

  async listNetworks() {
    // Firebase Firestore list
    logger.info('Firebase list networks (placeholder)');
    return [];
  }

  async deleteNetwork(id) {
    // Firebase Firestore delete
    logger.info('Firebase delete network (placeholder)');
  }

  async createShareLink(networkId, permission) {
    // Firebase share link creation
    logger.info('Firebase create share link (placeholder)');
    return `https://silentpartners.app/shared/${networkId}?permission=${permission}`;
  }
}

/**
 * Supabase Backend Implementation
 */
class SupabaseBackend {
  constructor(config) {
    this.config = config;
    this.client = null;
  }

  async initialize() {
    // Supabase initialization would go here
    logger.info('Supabase backend initialized (placeholder)');
  }

  async login(email, password) {
    logger.info('Supabase login (placeholder)');
    return { id: '1', email, name: 'User' };
  }

  async register(email, password, name) {
    logger.info('Supabase register (placeholder)');
    return { id: '1', email, name };
  }

  async logout() {
    logger.info('Supabase logout (placeholder)');
  }

  async createNetwork(data) {
    logger.info('Supabase create network (placeholder)');
    return 'network-id-' + Date.now();
  }

  async updateNetwork(id, data) {
    logger.info('Supabase update network (placeholder)');
  }

  async getNetwork(id) {
    logger.info('Supabase get network (placeholder)');
    return { title: 'Network', description: '', nodes: [], links: [] };
  }

  async listNetworks() {
    logger.info('Supabase list networks (placeholder)');
    return [];
  }

  async deleteNetwork(id) {
    logger.info('Supabase delete network (placeholder)');
  }

  async createShareLink(networkId, permission) {
    logger.info('Supabase create share link (placeholder)');
    return `https://silentpartners.app/shared/${networkId}?permission=${permission}`;
  }
}

/**
 * Custom Backend Implementation
 */
class CustomBackend {
  constructor(config) {
    this.config = config;
    this.apiUrl = config.apiUrl || '/api';
  }

  async initialize() {
    logger.info('Custom backend initialized');
  }

  async login(email, password) {
    const response = await fetch(`${this.apiUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    if (!response.ok) {
      throw new Error('Login failed');
    }

    return await response.json();
  }

  async register(email, password, name) {
    const response = await fetch(`${this.apiUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name })
    });

    if (!response.ok) {
      throw new Error('Registration failed');
    }

    return await response.json();
  }

  async logout() {
    await fetch(`${this.apiUrl}/auth/logout`, { method: 'POST' });
  }

  async createNetwork(data) {
    const response = await fetch(`${this.apiUrl}/networks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    if (!response.ok) {
      throw new Error('Failed to create network');
    }

    const result = await response.json();
    return result.id;
  }

  async updateNetwork(id, data) {
    const response = await fetch(`${this.apiUrl}/networks/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    if (!response.ok) {
      throw new Error('Failed to update network');
    }
  }

  async getNetwork(id) {
    const response = await fetch(`${this.apiUrl}/networks/${id}`);

    if (!response.ok) {
      throw new Error('Failed to get network');
    }

    return await response.json();
  }

  async listNetworks() {
    const response = await fetch(`${this.apiUrl}/networks`);

    if (!response.ok) {
      throw new Error('Failed to list networks');
    }

    return await response.json();
  }

  async deleteNetwork(id) {
    const response = await fetch(`${this.apiUrl}/networks/${id}`, {
      method: 'DELETE'
    });

    if (!response.ok) {
      throw new Error('Failed to delete network');
    }
  }

  async createShareLink(networkId, permission) {
    const response = await fetch(`${this.apiUrl}/networks/${networkId}/share`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ permission })
    });

    if (!response.ok) {
      throw new Error('Failed to create share link');
    }

    const result = await response.json();
    return result.shareUrl;
  }
}

// Export singleton instance
export const cloudStorageManager = new CloudStorageManager();
export default cloudStorageManager;
