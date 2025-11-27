#!/bin/bash

# Firebase Setup Script for SafeConnect
# This script deploys Firestore rules and indexes

echo "🔥 Firebase SafeConnect Setup"
echo "============================="

# Check if Firebase CLI is installed
if ! command -v firebase &> /dev/null; then
    echo "❌ Firebase CLI not found. Installing..."
    npm install -g firebase-tools
fi

# Check if user is logged in to Firebase
echo "📋 Checking Firebase authentication..."
if ! firebase projects:list &> /dev/null; then
    echo "🔑 Please log in to Firebase:"
    firebase login
fi

# Get current project
PROJECT_ID=$(firebase use --current 2>/dev/null | grep -o 'Project: .*' | cut -d' ' -f2)

if [ -z "$PROJECT_ID" ]; then
    echo "⚠️  No Firebase project selected."
    echo "📋 Available projects:"
    firebase projects:list
    echo ""
    read -p "Enter your Firebase project ID: " PROJECT_ID
    firebase use "$PROJECT_ID"
fi

echo "🎯 Using Firebase project: $PROJECT_ID"

# Deploy Firestore rules (simplified - no authentication required)
echo "📝 Deploying Firestore security rules (simplified)..."
echo "💡 Rules allow read/write for everyone until December 2025"
if firebase deploy --only firestore:rules; then
    echo "✅ Firestore rules deployed successfully!"
    echo "🔓 No authentication required - perfect for development!"
else
    echo "❌ Failed to deploy Firestore rules"
    echo "💡 Please manually copy these rules to your Firebase Console:"
    echo ""
    echo "rules_version = '2';"
    echo "service cloud.firestore {"
    echo "  match /databases/{database}/documents {"
    echo "    match /{document=**} {"
    echo "      allow read, write: if request.time < timestamp.date(2025, 12, 31);"
    echo "    }"
    echo "  }"
    echo "}"
fi

# Deploy Firestore indexes  
echo "🗂️  Deploying Firestore indexes..."
if firebase deploy --only firestore:indexes; then
    echo "✅ Firestore indexes deployed successfully!"
else
    echo "❌ Failed to deploy Firestore indexes"
    echo "💡 You may need to create indexes manually using the Firebase Console"
    echo "📖 Check the logs for index creation URLs"
fi

echo ""
echo "🎉 Firebase setup completed!"
echo ""
echo "📋 Next steps:"
echo "1. Seed initial data: npm run seed:data"
echo "2. Start the app: npx expo start"
echo ""
echo "🔗 Firebase Console: https://console.firebase.google.com/project/$PROJECT_ID"