# Firebase Setup Guide for SafeConnect

## Prerequisites
- Firebase CLI installed (`npm install -g firebase-tools`)
- Firebase project created in Firebase Console
- Admin access to Firebase project

## 1. Firebase Project Configuration

### 1.1 Enable Required Services
In Firebase Console, enable:
- **Authentication** (Email/Password, Google Sign-in)
- **Firestore Database** (Start in test mode, then apply security rules)
- **Realtime Database** (if using for real-time features)
- **Firebase Storage** (for profile photos, incident reports)

### 1.2 Web App Configuration
1. Go to Project Settings → General
2. Add a Web App
3. Copy the configuration object
4. Update `services/firebaseConfig.ts` with your config

```typescript
// services/firebaseConfig.ts
const firebaseConfig = {
  apiKey: "your-api-key",
  authDomain: "your-project.firebaseapp.com",
  databaseURL: "https://your-project-default-rtdb.firebaseio.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "your-app-id"
};
```

## 2. Firestore Database Setup

### 2.1 Create Collections
Initialize these collections in Firestore:

```
/routeFeedbacks
  - Stores user feedback for routes
  - Structure: { userId, routeId, rating, safetyRating, tags, comment, timestamp }

/riskZones  
  - Stores automatically generated risk zones from negative feedback
  - Structure: { coordinates, severity, type, reportCount, lastUpdated }

/users
  - User profiles and settings
  - Structure: { email, displayName, emergencyContacts[], settings }

/sosAlerts
  - Emergency alerts and tracking
  - Structure: { userId, location, timestamp, status, emergencyContacts[] }
```

### 2.2 Apply Security Rules
1. Copy contents of `firebase/firestore.rules`
2. Go to Firestore → Rules in Firebase Console
3. Replace default rules with the copied rules
4. Publish the rules

### 2.3 Create Composite Indexes (Optional)
For better query performance, create indexes for:
- `routeFeedbacks`: `routeId` + `timestamp` (descending)
- `routeFeedbacks`: `safetyRating` + `timestamp` (descending) 
- `riskZones`: `severity` + `lastUpdated` (descending)

## 3. Authentication Setup

### 3.1 Enable Sign-in Methods
In Authentication → Sign-in method, enable:
- **Email/Password** (required)
- **Google** (recommended for better UX)

### 3.2 Authorized Domains
Add your app domains to authorized domains:
- `localhost` (for development)
- Your production domain
- Expo development URLs if using Expo

## 4. Environment Configuration

### 4.1 Development Environment
For local development, ensure:
```bash
# Install dependencies
npm install firebase

# Login to Firebase (if using Firebase CLI)
firebase login

# Initialize Firebase in project (optional)
firebase init
```

### 4.2 Production Environment
For production builds:
1. Update `firebaseConfig.ts` with production Firebase project
2. Ensure all API keys are properly secured
3. Test authentication flow in production environment

## 5. Testing the Setup

### 5.1 Test Authentication
```typescript
// Test in your app
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from './services/firebaseConfig';

const testAuth = async () => {
  try {
    await signInWithEmailAndPassword(auth, 'test@example.com', 'password');
    console.log('Auth working!');
  } catch (error) {
    console.error('Auth error:', error);
  }
};
```

### 5.2 Test Firestore
```typescript
// Test in your app
import { collection, addDoc } from 'firebase/firestore';
import { db } from './services/firebaseConfig';

const testFirestore = async () => {
  try {
    await addDoc(collection(db, 'test'), { message: 'Hello Firebase!' });
    console.log('Firestore working!');
  } catch (error) {
    console.error('Firestore error:', error);
  }
};
```

## 6. Monitoring and Analytics

### 6.1 Enable Analytics
In Firebase Console:
1. Go to Analytics → Dashboard
2. Enable Google Analytics for your project
3. Configure events for user actions

### 6.2 Performance Monitoring
```bash
# Install Performance Monitoring
npm install firebase/performance

# Add to your app
import { getPerformance } from 'firebase/performance';
const perf = getPerformance(app);
```

## 7. Security Best Practices

### 7.1 API Key Security
- **Never** commit API keys to version control
- Use environment variables for sensitive data
- Restrict API keys to specific platforms/domains

### 7.2 Firestore Security
- Always use security rules (never leave in test mode)
- Validate data on both client and server side
- Implement proper user authentication checks
- Regular security rule audits

### 7.3 User Data Privacy
- Implement data deletion for user accounts
- Ensure GDPR compliance for user data
- Use proper data encryption for sensitive information

## 8. Troubleshooting

### Common Issues:

#### Network Request Failed
- **Solution**: Ensure Firebase config is correct and services are enabled

#### Permission Denied
- **Solution**: Check Firestore security rules and user authentication

#### Invalid API Key
- **Solution**: Verify API key in Firebase Console and update config

#### CORS Errors (Web)
- **Solution**: Add domain to authorized domains in Authentication settings

### Debug Commands:
```bash
# Check Firebase CLI version
firebase --version

# List Firebase projects
firebase projects:list

# Check current project
firebase use
```

## 9. Deployment Checklist

Before deploying to production:
- [ ] Firebase project configured for production
- [ ] Security rules applied and tested
- [ ] Authentication methods enabled and tested
- [ ] API keys properly secured
- [ ] Performance monitoring enabled
- [ ] Analytics configured
- [ ] Backup strategy in place
- [ ] Error logging configured

## Support Resources

- [Firebase Documentation](https://firebase.google.com/docs)
- [Firestore Security Rules Guide](https://firebase.google.com/docs/firestore/security/get-started)
- [Firebase React Native Setup](https://rnfirebase.io/)
- [Authentication Troubleshooting](https://firebase.google.com/docs/auth/troubleshooting)