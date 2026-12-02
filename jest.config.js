module.exports = {
  preset: 'jest-expo',

  collectCoverage: true,

  collectCoverageFrom: [
    '**/*.{ts,tsx}',
    '!e2e/**',
    '!playwright.config.ts',
    '!**/coverage/**',
    '!**/node_modules/**',
    '!**/expo-env.d.ts',
    '!**/.expo/**',
  ],

  testPathIgnorePatterns: ['/node_modules/', '/e2e/'],

  coverageThreshold: {
    global: {
      branches: 0,
      functions: 0,
      lines: 0,
      statements: 0,
    },
  },
};
