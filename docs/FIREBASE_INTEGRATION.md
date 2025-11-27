# Firebase Integration Guide

## Risk Zones Database Setup

The SafeConnect app now uses Firebase Firestore to store and manage risk zones dynamically based on user feedback. This replaces all hardcoded data with a real-time database system.

### Database Collections

#### 1. `riskZones` Collection
Stores all risk zone data with the following structure:

```typescript
interface RiskZone {
  id: string;                    // Auto-generated document ID
  coordinates: {
    latitude: number;
    longitude: number;
  };
  radius: number;                // Risk zone radius in meters
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  type: 'POOR_LIGHTING' | 'HIGH_CRIME' | 'HARASSMENT_REPORTS' | 
        'CONSTRUCTION' | 'ISOLATED_AREA' | 'UNSAFE_INFRASTRUCTURE';
  description: string;           // Human-readable description
  reportCount: number;           // Number of user reports
  lastUpdated: string;           // ISO timestamp
  isActive: boolean;             // Whether zone affects routing
}
```

#### 2. `routeFeedbacks` Collection
Stores user feedback on routes to create/update risk zones:

```typescript
interface RouteFeedback {
  id: string;
  routeId: string;
  userId?: string;
  location: { latitude: number; longitude: number };
  safetyRating: number;          // 1-5 stars
  tags: string[];                // e.g., ['FELT_UNSAFE', 'POORLY_LIT']
  comment?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

### Setting Up Initial Data

1. **Create Required Indexes**: Firebase requires composite indexes for our queries.
   
   **Quick Fix**: Click the index creation URL from error logs, or manually create in Firebase Console:
   - Collection: `riskZones`  
   - Fields: `isActive` (Ascending), `reportCount` (Descending)

2. **Seed Risk Zones**: Run the seeding script to populate initial risk zones:
   ```bash
   npm run seed:data
   ```

3. **Deploy Firebase Rules**: Apply security rules:
   ```bash
   npm run setup:firebase
   ```

2. **Firestore Rules**: Update your Firebase security rules to the simplified version:
   ```javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /{document=**} {
         // Allow read/write for everyone until December 2025
         allow read, write: if request.time < timestamp.date(2025, 12, 31);
       }
     }
   }
   ```

### How the Feedback Loop Works

1. **User Journey**: User navigates using safe routes
2. **Destination Reached**: Journey service detects arrival
3. **Feedback Modal**: User provides safety rating and tags
4. **Data Processing**: 
   - Feedback saved to `routeFeedbacks` collection
   - System checks for nearby existing risk zones
   - If found: Increases report count, may escalate severity
   - If not found: Creates new risk zone based on feedback
5. **Real-time Updates**: Risk zones immediately affect future route calculations

### Severity Escalation Rules

Risk zones automatically escalate based on report counts:
- **1 report**: Initial severity from feedback
- **10+ reports**: LOW → MEDIUM
- **15+ reports**: MEDIUM → HIGH  
- **20+ reports**: HIGH → CRITICAL

### Cache Strategy

- **Client-side cache**: 5-minute cache to reduce Firebase calls
- **Fallback handling**: Uses cached data if Firebase is unavailable
- **Error recovery**: Graceful degradation with safety warnings

### Environment Variables

Ensure these are set in your `.env` file:
```bash
EXPO_PUBLIC_FIREBASE_API_KEY=your_api_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
EXPO_PUBLIC_FIREBASE_APP_ID=your_app_id
```

### Monitoring & Analytics

The system provides comprehensive logging:
- Risk zone creation/updates
- Route safety score calculations  
- Cache hit/miss rates
- Firebase operation success/failure

Monitor these logs to understand user patterns and system performance.

### Development vs Production

- **Development**: Use the seeding script to create test data
- **Production**: Risk zones will be created organically through user feedback
- **Testing**: Clear collections between tests to ensure clean state

### Backup & Recovery

- Enable automatic backups in Firebase Console
- Consider exporting risk zone data periodically
- Test restoration procedures for business continuity