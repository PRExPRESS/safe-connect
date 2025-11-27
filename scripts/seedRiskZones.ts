#!/usr/bin/env tsx
/**
 * Seed script to populate Firestore with initial risk zone data
 * Run this script to add sample risk zones to your Firebase database
 * 
 * Usage: npx tsx scripts/seedRiskZones.ts
 */

import { config } from 'dotenv';
import { initializeApp } from 'firebase/app';
import { addDoc, collection, getFirestore, serverTimestamp } from 'firebase/firestore';
import { resolve } from 'path';

// Load environment variables
config({ path: resolve(__dirname, '../.env.local') });

// Firebase configuration using environment variables
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

// Validate configuration
if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
  console.error('❌ Firebase configuration missing! Check your .env.local file');
  console.error('Required variables: EXPO_PUBLIC_FIREBASE_API_KEY, EXPO_PUBLIC_FIREBASE_PROJECT_ID');
  process.exit(1);
}

console.log('🔥 Firebase Config:', {
  apiKey: firebaseConfig.apiKey?.substring(0, 10) + '...',
  projectId: firebaseConfig.projectId,
  authDomain: firebaseConfig.authDomain
});

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Sample risk zones data for Colombo, Sri Lanka
const sampleRiskZones = [
  {
    coordinates: { latitude: 6.9359, longitude: 79.8513 },
    radius: 200,
    severity: 'MEDIUM' as const,
    type: 'POOR_LIGHTING' as const,
    description: 'Poor street lighting reported in main commercial area',
    reportCount: 12,
    lastUpdated: new Date().toISOString(),
    isActive: true,
  },
  {
    coordinates: { latitude: 6.9342, longitude: 79.8523 },
    radius: 150,
    severity: 'HIGH' as const,
    type: 'HIGH_CRIME' as const,
    description: 'Multiple pickpocketing incidents reported',
    reportCount: 8,
    lastUpdated: new Date().toISOString(),
    isActive: true,
  },
  {
    coordinates: { latitude: 6.9344, longitude: 79.8428 },
    radius: 100,
    severity: 'MEDIUM' as const,
    type: 'CONSTRUCTION' as const,
    description: 'Active construction zone with temporary road closures',
    reportCount: 5,
    lastUpdated: new Date().toISOString(),
    isActive: true,
  },
  {
    coordinates: { latitude: 6.9147, longitude: 79.8481 },
    radius: 180,
    severity: 'HIGH' as const,
    type: 'HARASSMENT_REPORTS' as const,
    description: 'Multiple harassment incidents reported, especially during evening hours',
    reportCount: 15,
    lastUpdated: new Date().toISOString(),
    isActive: true,
  },
  {
    coordinates: { latitude: 6.8942, longitude: 79.8588 },
    radius: 250,
    severity: 'MEDIUM' as const,
    type: 'POOR_LIGHTING' as const,
    description: 'Inadequate street lighting on side roads',
    reportCount: 7,
    lastUpdated: new Date().toISOString(),
    isActive: true,
  },
  {
    coordinates: { latitude: 6.8742, longitude: 79.8623 },
    radius: 300,
    severity: 'MEDIUM' as const,
    type: 'ISOLATED_AREA' as const,
    description: 'Isolated area with low foot traffic during night hours',
    reportCount: 4,
    lastUpdated: new Date().toISOString(),
    isActive: true,
  },
  {
    coordinates: { latitude: 6.8532, longitude: 79.8664 },
    radius: 120,
    severity: 'HIGH' as const,
    type: 'UNSAFE_INFRASTRUCTURE' as const,
    description: 'Damaged sidewalks and poor road conditions',
    reportCount: 9,
    lastUpdated: new Date().toISOString(),
    isActive: true,
  },
  {
    coordinates: { latitude: 6.9074, longitude: 79.8916 },
    radius: 180,
    severity: 'CRITICAL' as const,
    type: 'HIGH_CRIME' as const,
    description: 'High crime area with recent robbery incidents',
    reportCount: 20,
    lastUpdated: new Date().toISOString(),
    isActive: true,
  },
];

async function seedRiskZones() {
  console.log('🌱 Starting risk zones seeding...');
  
  try {
    const riskZonesRef = collection(db, 'riskZones');
    
    for (let i = 0; i < sampleRiskZones.length; i++) {
      const zone = sampleRiskZones[i];
      
      // Add Firebase timestamp
      const zoneWithTimestamp = {
        ...zone,
        lastUpdated: serverTimestamp(),
        createdAt: serverTimestamp()
      };
      
      // Add each zone to Firestore
      const docRef = await addDoc(riskZonesRef, zoneWithTimestamp);
      
      console.log(`✅ Added risk zone ${i + 1}/${sampleRiskZones.length}: ${zone.type} (${zone.severity}) - ID: ${docRef.id}`);
    }
    
    console.log(`🎉 Successfully seeded ${sampleRiskZones.length} risk zones to Firestore!`);
    console.log('📊 Summary:');
    
    const severityCounts = sampleRiskZones.reduce((acc, zone) => {
      acc[zone.severity] = (acc[zone.severity] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const typeCounts = sampleRiskZones.reduce((acc, zone) => {
      acc[zone.type] = (acc[zone.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    console.log('By Severity:', severityCounts);
    console.log('By Type:', typeCounts);
    
  } catch (error) {
    console.error('❌ Error seeding risk zones:', error);
    process.exit(1);
  }
}

// Run the seeding function
if (require.main === module) {
  console.log('🔥 Firebase Risk Zones Seeder');
  console.log('============================');
  
  seedRiskZones()
    .then(() => {
      console.log('🏁 Seeding completed successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Seeding failed:', error);
      process.exit(1);
    });
}

export { seedRiskZones };
