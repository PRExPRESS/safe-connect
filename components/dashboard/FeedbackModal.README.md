# FeedbackModal Component

A comprehensive feedback collection modal for route safety evaluation in the SafeConnect app.

## Overview

The FeedbackModal allows users to provide detailed feedback about their route experience, contributing to the collective safety knowledge base for other women users.

## Features

### 🌟 **Star Rating System**
- **Overall Experience**: General satisfaction with the route
- **Safety Level**: How safe the user felt during the journey
- **Route Efficiency**: Speed and navigation quality  
- **Lighting Quality**: Street lighting and visibility conditions

### 🏷️ **Tag-Based Feedback**
Organized into three categories:

#### Safety Tags
- ✅ **Felt Safe** / ❌ **Felt Unsafe**
- ⚠️ **Harassment Incident** 
- 👮 **Police Presence** / 🚫 **No Security**

#### Lighting & Visibility
- 💡 **Well Lit** / 🌑 **Poorly Lit**
- 👁️ **Good Visibility** / 🚫 **Poor Visibility**

#### Environment
- 👥 **Crowded** / 🏜️ **Isolated**
- 🏗️ **Good Infrastructure** / 🕳️ **Poor Roads**
- 🚧 **Construction**

### 💬 **Additional Comments**
Optional text input for detailed feedback and specific incidents.

## Props

```typescript
interface FeedbackModalProps {
  isVisible: boolean;                    // Controls modal visibility
  route: SafeRoute | null;              // Route being evaluated
  onClose: () => void;                   // Close handler
  onSubmit: (feedback: Omit<RouteFeedback, 'id' | 'timestamp' | 'location'>) => void;
}
```

## Usage

```typescript
import { FeedbackModal } from '@/components/dashboard';

const MyComponent = () => {
  const [showFeedback, setShowFeedback] = useState(false);
  const [currentRoute, setCurrentRoute] = useState<SafeRoute | null>(null);

  const handleFeedbackSubmit = (feedback) => {
    console.log('Feedback received:', feedback);
    // Send to backend API
  };

  return (
    <>
      {/* Your other components */}
      
      <FeedbackModal
        isVisible={showFeedback}
        route={currentRoute}
        onClose={() => setShowFeedback(false)}
        onSubmit={handleFeedbackSubmit}
      />
    </>
  );
};
```

## Data Structure

The feedback submission creates a `RouteFeedback` object:

```typescript
interface RouteFeedback {
  routeId: string;                      // ID of the rated route
  userId: string;                       // Current user ID
  rating: 1 | 2 | 3 | 4 | 5;          // Overall rating
  safetyRating: 1 | 2 | 3 | 4 | 5;    // Safety-specific rating
  speedRating: 1 | 2 | 3 | 4 | 5;     // Efficiency rating
  lightingRating: 1 | 2 | 3 | 4 | 5;  // Lighting quality rating
  tags: FeedbackTag[];                  // Selected experience tags
  comment?: string;                     // Optional detailed feedback
}
```

## Integration Points

### 🗺️ **Route Selection**
- Triggered when users select a route polyline on the map
- Offers choice between "Start Navigation" and "Give Feedback"

### 📊 **Data Processing**
- Feedback contributes to route safety algorithm
- Multiple negative reports can create new risk zones
- Positive feedback reinforces safe route recommendations

### 🔒 **Privacy**
- User data is anonymized before processing
- Location data is generalized to protect user privacy
- Feedback aggregation prevents individual tracking

## Visual Design

- **Dark theme**: Consistent with app design
- **Color-coded tags**: Intuitive visual feedback
- **Star ratings**: Familiar interaction pattern
- **Responsive layout**: Optimized for mobile screens
- **Accessibility**: High contrast and readable fonts

## Backend Integration

The feedback system supports:

1. **Real-time risk zone creation** from negative feedback
2. **Route scoring updates** based on user experiences  
3. **Safety algorithm improvements** through machine learning
4. **Community safety insights** for better route recommendations

## Validation

- ✅ **Required tags**: At least one tag must be selected
- ✅ **Star ratings**: Default to 5 stars, can be adjusted
- ✅ **Form reset**: Clears data when modal closes
- ✅ **Error handling**: Validates before submission

This component is essential for the collaborative safety aspect of SafeConnect, turning individual experiences into collective safety intelligence.