// Set required environment variables before any module imports them
process.env.AUTH_SECRET = "nexus-test-secret-key-for-unit-testing-only";

// Extend Vitest's expect with @testing-library/jest-dom matchers
import "@testing-library/jest-dom/vitest";
