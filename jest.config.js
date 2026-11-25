/**
 * Jest runs backend + library tests (Node). The web app uses Vitest (see apps/web).
 * No --passWithNoTests: an empty suite should fail CI, not pass silently.
 * @type {import('jest').Config}
 */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/libs', '<rootDir>/apps/api', '<rootDir>/apps/signals'],
  testMatch: ['**/*.spec.ts'],
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.json' }],
  },
  moduleFileExtensions: ['ts', 'js', 'json'],
  moduleNameMapper: {
    '^@wertbot/money$': '<rootDir>/libs/money/src/index.ts',
    '^@wertbot/contracts$': '<rootDir>/libs/contracts/src/index.ts',
  },
  testPathIgnorePatterns: ['/node_modules/', '/dist/', '/legacy/'],
  collectCoverageFrom: ['libs/*/src/**/*.ts', 'apps/{api,signals}/src/**/*.ts', '!**/*.spec.ts'],
  coverageDirectory: '<rootDir>/coverage',
  testTimeout: 10000,
};
