/**
 * AI Configuration Module
 * Manages API keys and AI service configuration
 */

import { logger } from '../utils/logger.js';

class AIConfig {
  constructor() {
    this.apiKeys = {
      openai: import.meta.env.VITE_OPENAI_API_KEY || '',
      anthropic: import.meta.env.VITE_ANTHROPIC_API_KEY || '',
      xai: import.meta.env.VITE_XAI_API_KEY || ''
    };

    this.selectedProvider = 'openai'; // Default provider
  }

  /**
   * Checks if AI features are available
   * @returns {boolean}
   */
  isAvailable() {
    return this.apiKeys[this.selectedProvider] && this.apiKeys[this.selectedProvider].length > 0;
  }

  /**
   * Gets the current API key
   * @returns {string}
   */
  getApiKey() {
    return this.apiKeys[this.selectedProvider];
  }

  /**
   * Gets the current provider
   * @returns {string}
   */
  getProvider() {
    return this.selectedProvider;
  }

  /**
   * Sets the AI provider
   * @param {string} provider - 'openai', 'anthropic', or 'xai'
   */
  setProvider(provider) {
    if (this.apiKeys[provider]) {
      this.selectedProvider = provider;
      logger.info('AI provider set to:', provider);
    } else {
      logger.error('Invalid provider or no API key:', provider);
    }
  }

  /**
   * Gets available providers
   * @returns {Array<string>}
   */
  getAvailableProviders() {
    return Object.keys(this.apiKeys).filter(key => this.apiKeys[key]);
  }

  /**
   * Makes an AI API call
   * @param {string} prompt - The prompt to send
   * @param {Object} options - Additional options
   * @returns {Promise<string>}
   */
  async callAI(prompt, options = {}) {
    if (!this.isAvailable()) {
      throw new Error('No AI API key configured');
    }

    const provider = this.selectedProvider;
    const apiKey = this.getApiKey();

    logger.info('Calling AI:', provider);

    try {
      switch (provider) {
        case 'openai':
          return await this.callOpenAI(prompt, apiKey, options);
        case 'anthropic':
          return await this.callAnthropic(prompt, apiKey, options);
        case 'xai':
          return await this.callXAI(prompt, apiKey, options);
        default:
          throw new Error('Unknown provider');
      }
    } catch (error) {
      logger.error('AI call failed:', error);
      throw error;
    }
  }

  /**
   * Calls OpenAI API
   */
  async callOpenAI(prompt, apiKey, options) {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: options.model || 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: options.systemPrompt || 'You are a helpful assistant for network analysis.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: options.temperature || 0.7,
        max_tokens: options.maxTokens || 2000
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'OpenAI API error');
    }

    const data = await response.json();
    return data.choices[0].message.content;
  }

  /**
   * Calls Anthropic (Claude) API
   */
  async callAnthropic(prompt, apiKey, options) {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: options.model || 'claude-3-5-sonnet-20241022',
        max_tokens: options.maxTokens || 2000,
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ],
        system: options.systemPrompt || 'You are a helpful assistant for network analysis.'
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Anthropic API error');
    }

    const data = await response.json();
    return data.content[0].text;
  }

  /**
   * Calls xAI (Grok) API
   */
  async callXAI(prompt, apiKey, options) {
    const response = await fetch('https://api.x.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: options.model || 'grok-beta',
        messages: [
          {
            role: 'system',
            content: options.systemPrompt || 'You are a helpful assistant for network analysis.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: options.temperature || 0.7,
        max_tokens: options.maxTokens || 2000
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'xAI API error');
    }

    const data = await response.json();
    return data.choices[0].message.content;
  }
}

// Export singleton instance
export const aiConfig = new AIConfig();
export default aiConfig;
