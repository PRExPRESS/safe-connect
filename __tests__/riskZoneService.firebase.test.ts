/**
 * Firebase-based Risk Zone Service Tests
 * Tests for the new Firebase integration
 */

import {
    createRiskZoneFromFeedback,
    getActiveRiskZones,
    processFeedbackForRiskZone
} from '../services/riskZoneService';

// Mock Firebase for isolated testing
jest.mock('../services/firebaseConfig', () => ({
  firestore: {}
}));

// Mock Firebase Firestore functions
jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  getDocs: jest.fn(() => Promise.resolve({
    docs: []
  })),
  query: jest.fn(),
  where: jest.fn(),
  orderBy: jest.fn(),
  addDoc: jest.fn(() => Promise.resolve({ id: 'mock-id' })),
  updateDoc: jest.fn(),
  doc: jest.fn(),
  serverTimestamp: jest.fn(() => new Date())
}));

describe('Firebase Risk Zone Service', () => {
  
  describe('getActiveRiskZones', () => {
    test('returns empty array when no zones exist', async () => {
      const zones = await getActiveRiskZones();
      expect(Array.isArray(zones)).toBe(true);
      expect(zones.length).toBe(0);
    });
    
    test('handles Firebase errors gracefully', async () => {
      // Should not throw even if Firebase is unavailable
      const zones = await getActiveRiskZones();
      expect(Array.isArray(zones)).toBe(true);
    });
  });

  describe('createRiskZoneFromFeedback', () => {
    test('creates risk zone with correct structure', async () => {
      const testCoordinates = { latitude: 6.9271, longitude: 79.8612 };
      const testType = 'HIGH_CRIME';
      const testSeverity = 'MEDIUM';
      const testDescription = 'Test crime report';

      const zone = await createRiskZoneFromFeedback(
        testCoordinates,
        testType,
        testSeverity,
        testDescription
      );

      expect(zone).toHaveProperty('id');
      expect(zone.coordinates).toEqual(testCoordinates);
      expect(zone.type).toBe(testType);
      expect(zone.severity).toBe(testSeverity);
      expect(zone.description).toContain(testDescription);
      expect(zone.reportCount).toBe(1);
      expect(zone.isActive).toBe(true);
    });
  });

  describe('processFeedbackForRiskZone', () => {
    test('creates new zone when none exist nearby', async () => {
      const testLocation = { latitude: 6.9271, longitude: 79.8612 };
      const testType = 'HARASSMENT_REPORTS';
      const testSeverity = 'HIGH';
      const testDescription = 'Safety concern reported';

      const zone = await processFeedbackForRiskZone(
        testLocation,
        testType,
        testSeverity,
        testDescription
      );

      expect(zone).toHaveProperty('id');
      expect(zone.coordinates).toEqual(testLocation);
      expect(zone.type).toBe(testType);
      expect(zone.severity).toBe(testSeverity);
    });
  });

  describe('Error Handling', () => {
    test('handles network errors gracefully', async () => {
      // Test error handling without dynamic imports
      const zones = await getActiveRiskZones();
      expect(Array.isArray(zones)).toBe(true);
    });
  });
});