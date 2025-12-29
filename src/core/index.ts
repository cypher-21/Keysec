/**
 * Core module exports
 * Re-exports all core functionality for convenient imports
 */

export * from './types';
export * from './helpers';
export * from './registry';

// Magic Detection 2.0
export * from './magic-detection/types';
export * from './magic-detection/engine';
export * from './magic-detection/analyzer';
export * from './magic-detection/chain-suggester';

// Smart Suggestions
export * from './patterns';
export * from './smart-suggestions';
export * from './nlp-search';

