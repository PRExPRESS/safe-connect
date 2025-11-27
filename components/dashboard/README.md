# Dashboard Components Architecture

## Overview
The Dashboard screen has been refactored following Clean Code Architecture and React best practices.

## Component Structure

```
components/dashboard/
├── DashboardMap.tsx          # Map display component
├── SearchBar.tsx             # Search and navigation bar
├── SOSButton.tsx             # Emergency SOS button
├── SafetyStatusCard.tsx      # Safety status display
├── BottomActionPanel.tsx     # Combines SOS button and status card
└── index.ts                  # Barrel exports

constants/
└── mapStyles.ts              # Map style configurations

hooks/
└── useLocation.ts            # Custom hook for location management

app/(tabs)/
└── index.tsx                 # Main Dashboard screen (refactored)
```

## Design Principles Applied

### 1. **Single Responsibility Principle (SRP)**
- Each component has one clear purpose
- `DashboardMap`: Handles map rendering
- `SearchBar`: Manages search input and navigation
- `SOSButton`: Controls emergency alert trigger
- `SafetyStatusCard`: Displays safety status
- `BottomActionPanel`: Composition of SOS button and status card

### 2. **Component Composition**
- Small, focused components that can be composed together
- `BottomActionPanel` combines `SOSButton` and `SafetyStatusCard`
- Easy to test and maintain

### 3. **Props Interface**
- Clear TypeScript interfaces for all component props
- Makes components predictable and type-safe
- Enables better IDE autocomplete

### 4. **Separation of Concerns**
- Business logic separated from UI
- Constants moved to separate files
- Custom hooks for state management
- Presentational components are pure

### 5. **Reusability**
- All components can be reused in other screens
- Configurable through props
- No hard-coded values where flexibility is needed

### 6. **Maintainability**
- Easy to locate specific functionality
- Changes to one component don't affect others
- Clear file structure and naming conventions

## Component Details

### DashboardMap
**Responsibility**: Render the map with custom styling
**Props**:
- `region`: Map region (latitude, longitude, deltas)
- `customMapStyle`: Array of style configurations

### SearchBar
**Responsibility**: Search input and navigation button
**Props**:
- `onSearch`: Callback when search text changes
- `onNavigate`: Callback when navigation button pressed
- `placeholder`: Optional search placeholder text

### SOSButton
**Responsibility**: Emergency alert trigger button
**Props**:
- `onTrigger`: Callback when SOS is confirmed
- `holdDuration`: Long press duration (default: 3000ms)
**Features**:
- Confirmation dialog before sending alert
- Haptic feedback (future)

### SafetyStatusCard
**Responsibility**: Display current safety monitoring status
**Props**:
- `status`: 'active' | 'inactive' | 'warning'
- `title`: Card title
- `description`: Status description
**Features**:
- Dynamic color based on status
- Configurable content

### BottomActionPanel
**Responsibility**: Compose SOS button and status card
**Props**:
- `onSOSTrigger`: SOS trigger callback
- `safetyStatus`: Current safety status

## Custom Hooks

### useLocation
**Purpose**: Manage map location and region state
**Returns**:
- `region`: Current map region
- `setRegion`: Function to update region
- `isLoading`: Loading state
- `error`: Error state
**Future Enhancements**:
- Real location tracking
- Permission handling
- Location updates

## Usage Example

```tsx
import { DashboardMap, SearchBar, BottomActionPanel } from '@/components/dashboard';

function MyScreen() {
  return (
    <View>
      <DashboardMap region={myRegion} />
      <SearchBar onSearch={handleSearch} />
      <BottomActionPanel 
        onSOSTrigger={sendAlert}
        safetyStatus="active"
      />
    </View>
  );
}
```

## Benefits of This Architecture

✅ **Testability**: Each component can be tested independently
✅ **Reusability**: Components can be used across the app
✅ **Maintainability**: Easy to find and fix issues
✅ **Scalability**: Easy to add new features
✅ **Readability**: Clear, self-documenting code
✅ **Type Safety**: Full TypeScript support
✅ **Performance**: Components can be memoized if needed

## Future Enhancements

- [ ] Add unit tests for each component
- [ ] Implement real location tracking in useLocation
- [ ] Add animation to SOS button
- [ ] Implement search functionality
- [ ] Add map markers for emergency contacts
- [ ] Implement route navigation
- [ ] Add offline map support
