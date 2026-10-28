module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/apps', '<rootDir>/libs'],
  testMatch: ['**/*.spec.ts', '**/*.test.ts'],
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        tsconfig: '<rootDir>/tsconfig.base.json',
        isolatedModules: true,
      },
    ],
  },
  moduleFileExtensions: ['ts', 'tsx', 'js', 'json'],
  moduleNameMapper: {
    '^@wertbot/shared-types$': '<rootDir>/libs/shared-types/src/index.ts',
  },
  testPathIgnorePatterns: ['/node_modules/', '/dist/', '/build/', '/apps/mobile/'],
  coveragePathIgnorePatterns: ['/node_modules/', '/dist/', '/build/'],
  testTimeout: 10000,
};
