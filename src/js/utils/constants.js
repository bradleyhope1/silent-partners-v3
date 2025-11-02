/**
 * Application Constants
 * Centralized configuration for the Silent Partners application
 */

export const LOMBARDI_COLORS = {
  nodes: {
    person: "rgba(249, 246, 238, 0.6)",
    corporation: "rgba(245, 245, 245, 0.6)",
    government: "rgba(240, 234, 214, 0.6)",
    financial: "rgba(255, 250, 240, 0.6)",
    organization: "rgba(248, 248, 255, 0.6)"
  },
  lines: {
    confirmed: "rgba(26, 26, 26, 0.85)",
    suspected: "rgba(26, 26, 26, 0.4)",
    former: "rgba(26, 26, 26, 0.25)",
    highlight: "#C41E3A"
  },
  text: "#2A2A2A",
  background: "#F9F7F4"
};

export const EXPORT_FORMATS = {
  square: { width: 2400, height: 2400, name: 'Instagram' },
  landscape: { width: 2400, height: 1350, name: 'Twitter/Web' },
  print: { width: 2400, height: 3000, name: 'High Resolution' }
};

export const LAYOUT_CONSTANTS = {
  FORCE_LINK_DISTANCE: 150,
  FORCE_CHARGE_STRENGTH: -500,
  FORCE_COLLIDE_BASE_RADIUS: 30,
  FORCE_COLLIDE_IMPORTANCE_MULTIPLIER: 20,
  DEFAULT_CURVATURE: 1.0,
  ZOOM_SCALE_MIN: 0.1,
  ZOOM_SCALE_MAX: 10,
  ZOOM_INITIAL_SCALE: 0.8,
  CIRCULAR_LAYOUT_RADIUS_FACTOR: 0.4,
  TIMELINE_LAYOUT_WIDTH_FACTOR: 0.8,
  TIMELINE_LAYOUT_START_X_FACTOR: 0.1,
  TIMELINE_LAYOUT_Y_MIN_FACTOR: 0.3,
  TIMELINE_LAYOUT_Y_RANGE_FACTOR: 0.4
};

export const ENTITY_TYPES = [
  'person',
  'corporation',
  'government',
  'financial',
  'organization'
];

export const RELATIONSHIP_STATUSES = [
  'confirmed',
  'suspected',
  'former'
];

export const LAYOUT_TYPES = [
  'force',
  'circular',
  'radial',
  'timeline'
];

export const STORAGE_KEYS = {
  NETWORK_DATA: 'silentPartners_networkData',
  PREFERENCES: 'silentPartners_preferences'
};

export const DEFAULT_NODE_IMPORTANCE = 0.5;
export const DEFAULT_NODE_RADIUS = 5;
export const NODE_RADIUS_MULTIPLIER = 10;
export const LABEL_OFFSET_Y = 20;
export const DATE_LABEL_OFFSET_Y = -10;
export const TOOLTIP_OFFSET_X = 10;
export const TOOLTIP_OFFSET_Y = 10;

export const EXPORT_CANVAS_PADDING = 0.05;
export const EXPORT_VERTICAL_SPACE_FACTOR = 0.75;
export const EXPORT_CENTER_Y_FACTOR = 0.45;
export const EXPORT_TITLE_SIZE_FACTOR = 0.04;
export const EXPORT_SUBTITLE_SIZE_FACTOR = 0.025;
export const EXPORT_TITLE_Y_FACTOR = 0.06;
export const EXPORT_SUBTITLE_Y_FACTOR = 0.09;

export const NETWORK_EXAMPLES = {
  '1mdb': 'oneMDB',
  'bcci': 'bcci',
  'epstein': 'epstein'
};

// Validation constants
export const VALIDATION = {
  MIN_ENTITY_NAME_LENGTH: 2,
  MAX_ENTITY_NAME_LENGTH: 200,
  MIN_IMPORTANCE: 0.1,
  MAX_IMPORTANCE: 1.0,
  MAX_STRING_LENGTH: 500,
  DATE_PATTERN: /^\d{4}(-\d{4})?$/
};

// Log levels
export const LOG_LEVELS = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3
};
