/**
 * AI Assistant Module
 * Provides AI-powered features for rapid network creation and enhancement
 * 
 * Features:
 * - Natural language network creation
 * - Entity enrichment from public data
 * - Relationship discovery and suggestions
 * - Document analysis and extraction
 * - Conversational chat interface
 */

import { logger } from '../utils/logger.js';
import { stateManager } from './state.js';
import { entityManager } from './entities.js';
import { relationshipManager } from './relationships.js';
import { historyManager } from './history.js';
import { sanitizeString } from '../utils/sanitizer.js';

class AIAssistant {
  constructor() {
    this.apiKey = null;
    this.conversationHistory = [];
    this.isProcessing = false;
    this.chatOpen = false;
  }

  /**
   * Initializes AI assistant
   */
  async initialize() {
    // Check for API key in environment
    this.apiKey = process.env.OPENAI_API_KEY || '';

    this.setupEventListeners();
    this.setupChatInterface();

    logger.info('AI Assistant initialized');
  }

  /**
   * Sets up event listeners
   */
  setupEventListeners() {
    // AI chat toggle button
    const chatToggle = document.getElementById('ai-chat-toggle');
    if (chatToggle) {
      chatToggle.addEventListener('click', () => this.toggleChat());
    }

    // Natural language input
    const nlInput = document.getElementById('nl-network-input');
    const nlSubmit = document.getElementById('nl-submit');
    
    if (nlInput && nlSubmit) {
      nlSubmit.addEventListener('click', () => {
        const text = nlInput.value.trim();
        if (text) {
          this.createNetworkFromText(text);
          nlInput.value = '';
        }
      });

      nlInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          nlSubmit.click();
        }
      });
    }

    // Entity enrichment button
    const enrichBtn = document.getElementById('enrich-entity');
    if (enrichBtn) {
      enrichBtn.addEventListener('click', () => {
        const entityId = stateManager.get('selectedEntityId');
        if (entityId) {
          this.enrichEntity(entityId);
        } else {
          alert('Please select an entity to enrich');
        }
      });
    }

    // Document analysis button
    const analyzeDocBtn = document.getElementById('analyze-document');
    if (analyzeDocBtn) {
      analyzeDocBtn.addEventListener('click', () => this.analyzeDocument());
    }

    // Suggest relationships button
    const suggestBtn = document.getElementById('suggest-relationships');
    if (suggestBtn) {
      suggestBtn.addEventListener('click', () => this.suggestRelationships());
    }
  }

  /**
   * Sets up chat interface
   */
  setupChatInterface() {
    const chatContainer = document.getElementById('ai-chat-container');
    if (!chatContainer) return;

    const chatInput = document.getElementById('ai-chat-input');
    const chatSend = document.getElementById('ai-chat-send');
    const chatMessages = document.getElementById('ai-chat-messages');

    if (chatInput && chatSend) {
      chatSend.addEventListener('click', () => {
        const message = chatInput.value.trim();
        if (message) {
          this.sendChatMessage(message);
          chatInput.value = '';
        }
      });

      chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          chatSend.click();
        }
      });
    }
  }

  /**
   * Toggles chat interface
   */
  toggleChat() {
    const chatContainer = document.getElementById('ai-chat-container');
    if (!chatContainer) return;

    this.chatOpen = !this.chatOpen;
    chatContainer.classList.toggle('open', this.chatOpen);

    if (this.chatOpen && this.conversationHistory.length === 0) {
      this.addChatMessage('assistant', 
        'Hi! I can help you build your network. Try:\n' +
        '• "Add the key players in the Enron scandal"\n' +
        '• "Create a network showing Trump\'s business connections"\n' +
        '• "Find relationships between Elon Musk and Tesla"\n' +
        'What would you like to create?'
      );
    }
  }

  /**
   * Creates network from natural language description
   * @param {string} text - Natural language description
   */
  async createNetworkFromText(text) {
    try {
      this.showProcessing('Analyzing your request...');

      logger.info('Creating network from text:', text);

      // Call AI to parse the text
      const parsed = await this.parseNetworkDescription(text);

      if (!parsed || !parsed.entities || parsed.entities.length === 0) {
        this.hideProcessing();
        alert('Could not understand the network description. Please try again.');
        return;
      }

      // Show preview and ask for confirmation
      const confirmed = await this.confirmNetworkCreation(parsed);

      if (!confirmed) {
        this.hideProcessing();
        return;
      }

      // Create entities
      const entityMap = new Map();
      let entitiesAdded = 0;

      for (const entity of parsed.entities) {
        const result = entityManager.addEntity(
          entity.name,
          entity.type || 'person',
          entity.importance || 0.5,
          entity.date || '',
          entity.description || ''
        );

        if (result.success) {
          entityMap.set(entity.name.toLowerCase(), result.id);
          entitiesAdded++;
        }
      }

      // Create relationships
      let relationshipsAdded = 0;

      for (const rel of parsed.relationships || []) {
        const sourceId = entityMap.get(rel.source.toLowerCase());
        const targetId = entityMap.get(rel.target.toLowerCase());

        if (sourceId && targetId) {
          const result = relationshipManager.addRelationship(
            sourceId,
            targetId,
            rel.label || '',
            rel.status || 'confirmed',
            rel.directional || false,
            rel.startDate || '',
            rel.endDate || ''
          );

          if (result.success) {
            relationshipsAdded++;
          }
        }
      }

      this.hideProcessing();

      historyManager.takeSnapshot(`Created network from AI: ${entitiesAdded} entities, ${relationshipsAdded} relationships`);

      alert(`Network created!\n${entitiesAdded} entities and ${relationshipsAdded} relationships added.`);

      logger.info('Network created from text:', { entitiesAdded, relationshipsAdded });

    } catch (error) {
      this.hideProcessing();
      logger.error('Failed to create network from text:', error);
      alert('Failed to create network. Please try again.');
    }
  }

  /**
   * Parses network description using AI
   * @param {string} text - Natural language description
   * @returns {Promise<Object>} Parsed network structure
   */
  async parseNetworkDescription(text) {
    const prompt = `
You are a network analysis assistant. Parse the following description into a structured network format.

Extract:
1. Entities (people, corporations, organizations, etc.)
2. Relationships between entities
3. Dates and time periods
4. Relationship types and status (confirmed/suspected/former)

Description: "${text}"

Return a JSON object with this structure:
{
  "entities": [
    {
      "name": "Entity Name",
      "type": "person|corporation|government|financial|organization",
      "importance": 0.5,
      "date": "YYYY or YYYY-YYYY",
      "description": "Brief description"
    }
  ],
  "relationships": [
    {
      "source": "Entity 1 Name",
      "target": "Entity 2 Name",
      "label": "relationship type",
      "status": "confirmed|suspected|former",
      "directional": true|false,
      "startDate": "YYYY",
      "endDate": "YYYY"
    }
  ]
}

Only return the JSON object, no additional text.
`;

    const response = await this.callOpenAI(prompt);
    
    try {
      // Extract JSON from response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return null;
    } catch (error) {
      logger.error('Failed to parse AI response:', error);
      return null;
    }
  }

  /**
   * Shows confirmation dialog for network creation
   * @param {Object} parsed - Parsed network data
   * @returns {Promise<boolean>} True if confirmed
   */
  async confirmNetworkCreation(parsed) {
    const entityList = parsed.entities.map(e => `• ${e.name} (${e.type})`).join('\n');
    const relationshipList = (parsed.relationships || [])
      .map(r => `• ${r.source} → ${r.target}: ${r.label}`)
      .join('\n');

    const message = `
AI found the following network structure:

ENTITIES (${parsed.entities.length}):
${entityList}

RELATIONSHIPS (${(parsed.relationships || []).length}):
${relationshipList}

Create this network?
`;

    return confirm(message);
  }

  /**
   * Enriches an entity with AI-sourced information
   * @param {string} entityId - Entity ID
   */
  async enrichEntity(entityId) {
    try {
      const nodes = stateManager.get('nodes');
      const entity = nodes.find(n => n.id === entityId);

      if (!entity) return;

      this.showProcessing(`Enriching ${entity.name}...`);

      const enrichment = await this.getEntityEnrichment(entity.name, entity.type);

      if (!enrichment) {
        this.hideProcessing();
        alert('Could not find enrichment data');
        return;
      }

      // Show enrichment preview
      const confirmed = confirm(
        `Found information about ${entity.name}:\n\n` +
        `Type: ${enrichment.type}\n` +
        `Description: ${enrichment.description.substring(0, 200)}...\n\n` +
        `Apply this enrichment?`
      );

      if (!confirmed) {
        this.hideProcessing();
        return;
      }

      // Update entity
      entity.description = enrichment.description;
      entity.type = enrichment.type || entity.type;

      // Store additional data in annotations
      const { annotationsManager } = await import('./annotations.js');
      annotationsManager.entityProfiles.set(entityId, {
        biography: enrichment.description,
        externalLinks: enrichment.links || [],
        photoUrl: enrichment.photoUrl || ''
      });

      stateManager.set('nodes', nodes);
      this.hideProcessing();

      historyManager.takeSnapshot(`Enriched entity: ${entity.name}`);

      alert('Entity enriched successfully!');

      logger.info('Entity enriched:', entityId);

    } catch (error) {
      this.hideProcessing();
      logger.error('Failed to enrich entity:', error);
      alert('Failed to enrich entity');
    }
  }

  /**
   * Gets entity enrichment data from AI
   * @param {string} name - Entity name
   * @param {string} type - Entity type
   * @returns {Promise<Object>} Enrichment data
   */
  async getEntityEnrichment(name, type) {
    const prompt = `
Provide information about "${name}" (type: ${type}).

Return a JSON object with:
{
  "type": "person|corporation|government|financial|organization",
  "description": "Detailed description (200-500 words)",
  "links": [
    { "title": "Wikipedia", "url": "https://..." },
    { "title": "Official Website", "url": "https://..." }
  ],
  "knownAssociates": ["Name 1", "Name 2"],
  "suggestedRelationships": [
    {
      "entity": "Related Entity Name",
      "relationship": "relationship type",
      "confidence": 0.8
    }
  ]
}

Only return the JSON object.
`;

    const response = await this.callOpenAI(prompt);
    
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return null;
    } catch (error) {
      logger.error('Failed to parse enrichment response:', error);
      return null;
    }
  }

  /**
   * Suggests relationships based on existing entities
   */
  async suggestRelationships() {
    try {
      const nodes = stateManager.get('nodes');
      
      if (nodes.length < 2) {
        alert('Add at least 2 entities first');
        return;
      }

      this.showProcessing('Finding potential relationships...');

      const entityNames = nodes.map(n => n.name).join(', ');
      const suggestions = await this.findRelationships(entityNames);

      this.hideProcessing();

      if (!suggestions || suggestions.length === 0) {
        alert('No relationships found');
        return;
      }

      // Show suggestions
      this.showRelationshipSuggestions(suggestions);

      logger.info('Relationship suggestions:', suggestions);

    } catch (error) {
      this.hideProcessing();
      logger.error('Failed to suggest relationships:', error);
      alert('Failed to find relationships');
    }
  }

  /**
   * Finds relationships between entities using AI
   * @param {string} entityNames - Comma-separated entity names
   * @returns {Promise<Array>} Array of relationship suggestions
   */
  async findRelationships(entityNames) {
    const prompt = `
Given these entities: ${entityNames}

Find known relationships between them from public information.

Return a JSON array:
[
  {
    "source": "Entity 1",
    "target": "Entity 2",
    "relationship": "relationship type",
    "status": "confirmed|suspected",
    "confidence": 0.8,
    "source_info": "Brief explanation with source"
  }
]

Only return the JSON array.
`;

    const response = await this.callOpenAI(prompt);
    
    try {
      const jsonMatch = response.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return [];
    } catch (error) {
      logger.error('Failed to parse relationship suggestions:', error);
      return [];
    }
  }

  /**
   * Shows relationship suggestions modal
   * @param {Array} suggestions - Array of suggestions
   */
  showRelationshipSuggestions(suggestions) {
    const modal = document.createElement('div');
    modal.className = 'modal suggestions-modal';
    modal.innerHTML = `
      <div class="modal-content">
        <div class="modal-header">
          <h2>Suggested Relationships</h2>
          <button class="close-modal">&times;</button>
        </div>
        <div class="modal-body">
          <p>AI found ${suggestions.length} potential relationships:</p>
          <div class="suggestions-list">
            ${suggestions.map((s, i) => `
              <div class="suggestion-item">
                <input type="checkbox" id="suggestion-${i}" checked>
                <label for="suggestion-${i}">
                  <strong>${s.source} → ${s.target}</strong>
                  <span class="relationship-type">${s.relationship}</span>
                  <span class="confidence">Confidence: ${(s.confidence * 100).toFixed(0)}%</span>
                  <p class="source-info">${s.source_info}</p>
                </label>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="modal-footer">
          <button id="apply-suggestions" class="btn-primary">Add Selected</button>
          <button class="close-modal btn-secondary">Cancel</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    // Apply suggestions
    modal.querySelector('#apply-suggestions').addEventListener('click', () => {
      let added = 0;
      
      suggestions.forEach((s, i) => {
        const checkbox = modal.querySelector(`#suggestion-${i}`);
        if (checkbox.checked) {
          const nodes = stateManager.get('nodes');
          const source = nodes.find(n => n.name === s.source);
          const target = nodes.find(n => n.name === s.target);

          if (source && target) {
            relationshipManager.addRelationship(
              source.id,
              target.id,
              s.relationship,
              s.status,
              false
            );
            added++;
          }
        }
      });

      modal.remove();

      if (added > 0) {
        historyManager.takeSnapshot(`Added ${added} AI-suggested relationships`);
        alert(`Added ${added} relationships`);
      }
    });

    // Close modal
    modal.querySelectorAll('.close-modal').forEach(btn => {
      btn.addEventListener('click', () => modal.remove());
    });
  }

  /**
   * Analyzes a document and extracts entities/relationships
   */
  async analyzeDocument() {
    try {
      // Select file
      const file = await this.selectFile('.pdf,.txt,.doc,.docx');
      if (!file) return;

      this.showProcessing('Analyzing document...');

      // Extract text from file
      const text = await this.extractTextFromFile(file);

      if (!text) {
        this.hideProcessing();
        alert('Could not extract text from file');
        return;
      }

      // Analyze with AI
      const analysis = await this.analyzeDocumentText(text);

      this.hideProcessing();

      if (!analysis || !analysis.entities) {
        alert('No entities found in document');
        return;
      }

      // Show analysis results
      const confirmed = await this.confirmNetworkCreation(analysis);

      if (confirmed) {
        this.createNetworkFromParsed(analysis);
      }

      logger.info('Document analyzed:', file.name);

    } catch (error) {
      this.hideProcessing();
      logger.error('Failed to analyze document:', error);
      alert('Failed to analyze document');
    }
  }

  /**
   * Extracts text from file
   * @param {File} file - File to extract from
   * @returns {Promise<string>} Extracted text
   */
  async extractTextFromFile(file) {
    if (file.type === 'text/plain') {
      return await file.text();
    }

    // For PDF and other formats, would need additional libraries
    // For now, just return empty
    logger.warn('PDF extraction not yet implemented');
    return '';
  }

  /**
   * Analyzes document text with AI
   * @param {string} text - Document text
   * @returns {Promise<Object>} Analysis results
   */
  async analyzeDocumentText(text) {
    // Truncate if too long
    const maxLength = 10000;
    const truncated = text.length > maxLength ? text.substring(0, maxLength) : text;

    return await this.parseNetworkDescription(
      `Extract all entities and relationships from this document:\n\n${truncated}`
    );
  }

  /**
   * Sends a chat message to AI
   * @param {string} message - User message
   */
  async sendChatMessage(message) {
    if (this.isProcessing) return;

    this.addChatMessage('user', message);
    this.conversationHistory.push({ role: 'user', content: message });

    this.isProcessing = true;
    this.addChatMessage('assistant', '...', true);

    try {
      const response = await this.getChatResponse(message);
      
      // Remove typing indicator
      const chatMessages = document.getElementById('ai-chat-messages');
      const typingIndicator = chatMessages.querySelector('.typing-indicator');
      if (typingIndicator) {
        typingIndicator.remove();
      }

      this.addChatMessage('assistant', response);
      this.conversationHistory.push({ role: 'assistant', content: response });

      // Execute any actions from the response
      await this.executeAIActions(response);

    } catch (error) {
      logger.error('Chat error:', error);
      this.addChatMessage('assistant', 'Sorry, I encountered an error. Please try again.');
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Gets chat response from AI
   * @param {string} message - User message
   * @returns {Promise<string>} AI response
   */
  async getChatResponse(message) {
    const systemPrompt = `
You are an AI assistant for Silent Partners, a network visualization tool.
You help users build network diagrams by:
- Adding entities and relationships from natural language
- Suggesting connections
- Enriching entities with information
- Analyzing documents

Current network state:
- ${stateManager.get('nodes').length} entities
- ${stateManager.get('links').length} relationships

When the user asks to add entities or relationships, provide a clear summary of what you'll add.
Be concise and helpful.
`;

    const messages = [
      { role: 'system', content: systemPrompt },
      ...this.conversationHistory.slice(-10), // Last 10 messages
      { role: 'user', content: message }
    ];

    const response = await this.callOpenAI(messages);
    return response;
  }

  /**
   * Executes actions based on AI response
   * @param {string} response - AI response
   */
  async executeAIActions(response) {
    // Check if response contains network creation instructions
    if (response.toLowerCase().includes('adding') || response.toLowerCase().includes('creating')) {
      // Extract and create network if possible
      // This would parse the response for entity/relationship data
      logger.debug('AI action execution not yet implemented');
    }
  }

  /**
   * Adds message to chat
   * @param {string} role - 'user' or 'assistant'
   * @param {string} content - Message content
   * @param {boolean} isTyping - Whether this is a typing indicator
   */
  addChatMessage(role, content, isTyping = false) {
    const chatMessages = document.getElementById('ai-chat-messages');
    if (!chatMessages) return;

    const messageEl = document.createElement('div');
    messageEl.className = `chat-message ${role}${isTyping ? ' typing-indicator' : ''}`;
    messageEl.textContent = content;

    chatMessages.appendChild(messageEl);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  /**
   * Calls OpenAI API
   * @param {string|Array} prompt - Prompt or messages array
   * @returns {Promise<string>} AI response
   */
  async callOpenAI(prompt) {
    // This is a placeholder - actual implementation would use OpenAI SDK
    // For now, return mock responses

    logger.info('OpenAI API call (mock):', typeof prompt === 'string' ? prompt.substring(0, 100) : 'messages');

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Return mock response
    return JSON.stringify({
      entities: [
        { name: "Example Entity", type: "person", importance: 0.7 }
      ],
      relationships: []
    });
  }

  /**
   * Shows processing indicator
   * @param {string} message - Processing message
   */
  showProcessing(message) {
    const indicator = document.getElementById('ai-processing-indicator');
    if (indicator) {
      indicator.textContent = message;
      indicator.style.display = 'block';
    }
  }

  /**
   * Hides processing indicator
   */
  hideProcessing() {
    const indicator = document.getElementById('ai-processing-indicator');
    if (indicator) {
      indicator.style.display = 'none';
    }
  }

  /**
   * Selects a file
   * @param {string} accept - File types
   * @returns {Promise<File>} Selected file
   */
  selectFile(accept = '*') {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = accept;
      input.onchange = (e) => resolve(e.target.files[0]);
      input.click();
    });
  }
}

// Export singleton instance
export const aiAssistant = new AIAssistant();
export default aiAssistant;
