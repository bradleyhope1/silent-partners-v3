/**
 * Logging Utility
 * Provides configurable logging with different levels
 */

const LOG_LEVELS = {
  ERROR: 0,
  WARN: 1,
  INFO: 2,
  DEBUG: 3
};

class Logger {
  constructor() {
    // Set log level based on environment
    // In production, only show errors and warnings
    this.level = LOG_LEVELS.DEBUG; // Always debug for now
  }

  setLevel(level) {
    if (LOG_LEVELS[level] !== undefined) {
      this.level = LOG_LEVELS[level];
    }
  }

  error(...args) {
    if (this.level >= LOG_LEVELS.ERROR) {
      console.error('[Silent Partners Error]', ...args);
    }
  }

  warn(...args) {
    if (this.level >= LOG_LEVELS.WARN) {
      console.warn('[Silent Partners Warning]', ...args);
    }
  }

  info(...args) {
    if (this.level >= LOG_LEVELS.INFO) {
      console.info('[Silent Partners Info]', ...args);
    }
  }

  debug(...args) {
    if (this.level >= LOG_LEVELS.DEBUG) {
      console.log('[Silent Partners Debug]', ...args);
    }
  }
}

export const logger = new Logger();
export default logger;
