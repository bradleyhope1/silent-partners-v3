/**
 * Tests for sanitizer utility functions
 */

import { describe, it, expect } from 'vitest';
import {
  escapeHtml,
  sanitizeString,
  validateEntityName,
  validateImportance,
  validateDate,
  validateRelationshipValue
} from '../src/js/utils/sanitizer.js';

describe('escapeHtml', () => {
  it('should escape HTML special characters', () => {
    expect(escapeHtml('<script>alert("xss")</script>'))
      .toBe('&lt;script&gt;alert(&quot;xss&quot;)&lt;&#x2F;script&gt;');
  });

  it('should escape ampersands', () => {
    expect(escapeHtml('A & B')).toBe('A &amp; B');
  });

  it('should handle empty string', () => {
    expect(escapeHtml('')).toBe('');
  });

  it('should handle non-string input', () => {
    expect(escapeHtml(null)).toBe('');
    expect(escapeHtml(undefined)).toBe('');
    expect(escapeHtml(123)).toBe('');
  });
});

describe('sanitizeString', () => {
  it('should trim whitespace', () => {
    expect(sanitizeString('  hello  ')).toBe('hello');
  });

  it('should limit length', () => {
    const longString = 'a'.repeat(1000);
    expect(sanitizeString(longString, 100).length).toBe(100);
  });

  it('should use default max length', () => {
    const longString = 'a'.repeat(1000);
    expect(sanitizeString(longString).length).toBe(500);
  });

  it('should handle empty string', () => {
    expect(sanitizeString('')).toBe('');
  });
});

describe('validateEntityName', () => {
  it('should accept valid names', () => {
    const result = validateEntityName('John Doe');
    expect(result.isValid).toBe(true);
    expect(result.value).toBe('John Doe');
  });

  it('should reject empty names', () => {
    const result = validateEntityName('');
    expect(result.isValid).toBe(false);
    expect(result.error).toBe('Entity name is required');
  });

  it('should reject names that are too short', () => {
    const result = validateEntityName('A');
    expect(result.isValid).toBe(false);
    expect(result.error).toBe('Entity name must be at least 2 characters');
  });

  it('should trim whitespace', () => {
    const result = validateEntityName('  John Doe  ');
    expect(result.isValid).toBe(true);
    expect(result.value).toBe('John Doe');
  });

  it('should limit length', () => {
    const longName = 'a'.repeat(300);
    const result = validateEntityName(longName);
    expect(result.isValid).toBe(true);
    expect(result.value.length).toBe(200);
  });
});

describe('validateImportance', () => {
  it('should accept valid importance values', () => {
    const result = validateImportance(0.5);
    expect(result.isValid).toBe(true);
    expect(result.value).toBe(0.5);
  });

  it('should clamp values below minimum', () => {
    const result = validateImportance(0.05);
    expect(result.isValid).toBe(true);
    expect(result.value).toBe(0.1);
  });

  it('should clamp values above maximum', () => {
    const result = validateImportance(1.5);
    expect(result.isValid).toBe(true);
    expect(result.value).toBe(1.0);
  });

  it('should reject non-numeric values', () => {
    const result = validateImportance('abc');
    expect(result.isValid).toBe(false);
    expect(result.error).toBe('Importance must be a number');
  });
});

describe('validateDate', () => {
  it('should accept valid YYYY format', () => {
    const result = validateDate('2020');
    expect(result.isValid).toBe(true);
    expect(result.value).toBe('2020');
  });

  it('should accept valid YYYY-YYYY format', () => {
    const result = validateDate('2020-2022');
    expect(result.isValid).toBe(true);
    expect(result.value).toBe('2020-2022');
  });

  it('should accept empty date', () => {
    const result = validateDate('');
    expect(result.isValid).toBe(true);
    expect(result.value).toBe('');
  });

  it('should reject invalid format', () => {
    const result = validateDate('20-20');
    expect(result.isValid).toBe(false);
    expect(result.error).toBe('Date must be in YYYY or YYYY-YYYY format');
  });

  it('should reject invalid year range', () => {
    const result = validateDate('2020-20');
    expect(result.isValid).toBe(false);
  });
});

describe('validateRelationshipValue', () => {
  it('should accept valid positive numbers', () => {
    const result = validateRelationshipValue('1000000');
    expect(result.isValid).toBe(true);
    expect(result.value).toBe(1000000);
  });

  it('should accept empty value', () => {
    const result = validateRelationshipValue('');
    expect(result.isValid).toBe(true);
    expect(result.value).toBe(null);
  });

  it('should reject negative numbers', () => {
    const result = validateRelationshipValue('-1000');
    expect(result.isValid).toBe(false);
    expect(result.error).toBe('Value must be positive');
  });

  it('should reject non-numeric values', () => {
    const result = validateRelationshipValue('abc');
    expect(result.isValid).toBe(false);
    expect(result.error).toBe('Value must be a number');
  });

  it('should accept decimal numbers', () => {
    const result = validateRelationshipValue('1000.50');
    expect(result.isValid).toBe(true);
    expect(result.value).toBe(1000.50);
  });
});
