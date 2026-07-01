/// <reference types="node" />

import type { Config } from 'prettier';

const config: Config = {
  bracketSpacing: true,
  singleQuote: true,
  trailingComma: 'all',
  printWidth: 80,
  overrides: [
    {
      files: '**.yml',
      options: {
        singleQuote: false
      }
    }
  ]
};

module.exports = config;
