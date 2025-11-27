# Profile Components Architecture

## Overview
This directory contains modular components for the user profile screen, following clean code architecture principles with single responsibility and component composition.

## Components

### ProfileHeader
**Purpose:** Display user profile information and status  
**Responsibilities:**
- Render user avatar with initial
- Display name and email
- Show premium membership badge
- Provide edit profile callback

**Props:**
```typescript
interface ProfileHeaderProps {
  user: UserProfile;
  onEditProfile?: () => void;
}

interface UserProfile {
  name: string;
  email: string;
  isPremium?: boolean;
}
```

**Usage:**
```tsx
<ProfileHeader 
  user={{ name: 'John Doe', email: 'john@example.com', isPremium: true }}
  onEditProfile={handleEdit}
/>
```

---

### DeviceStatusCard
**Purpose:** Display and manage hardware device connection  
**Responsibilities:**
- Show device name and connection status
- Display battery level when connected
- Provide connection toggle switch
- Handle device unbinding

**Props:**
```typescript
interface DeviceStatusCardProps {
  device: DeviceStatus;
  onToggleConnection: (connected: boolean) => void;
  onUnbind: () => void;
}

interface DeviceStatus {
  name: string;
  isConnected: boolean;
  batteryLevel?: number;
}
```

**Usage:**
```tsx
<DeviceStatusCard 
  device={{ name: 'ESP32 Wristband', isConnected: true, batteryLevel: 84 }}
  onToggleConnection={handleToggle}
  onUnbind={handleUnbind}
/>
```

---

### SettingsItem
**Purpose:** Reusable settings row component  
**Responsibilities:**
- Display icon, label, and optional sublabel
- Support both action and switch modes
- Handle destructive styling for dangerous actions
- Provide accessibility labels

**Props:**
```typescript
interface SettingsItemProps {
  iconName: string;
  iconFamily?: 'feather' | 'material';
  label: string;
  subLabel?: string;
  onPress?: () => void;
  isDestructive?: boolean;
  showSwitch?: boolean;
  switchValue?: boolean;
  onSwitchChange?: (value: boolean) => void;
}
```

**Usage:**
```tsx
// Action Item
<SettingsItem 
  iconName="bell"
  iconFamily="feather"
  label="Notifications"
  subLabel="SOS Alerts & Updates"
  onPress={handleNotifications}
/>

// Switch Item
<SettingsItem 
  iconName="droplet"
  iconFamily="feather"
  label="Theme"
  subLabel="Dark Mode"
  showSwitch
  switchValue={isDark}
  onSwitchChange={setIsDark}
/>
```

---

### SettingsSection
**Purpose:** Group related settings items with section title  
**Responsibilities:**
- Display section title
- Wrap children in styled container
- Provide consistent spacing

**Props:**
```typescript
interface SettingsSectionProps {
  title: string;
  children: ReactNode;
}
```

**Usage:**
```tsx
<SettingsSection title="Preferences">
  <SettingsItem ... />
  <SettingsItem ... />
  <SettingsItem ... />
</SettingsSection>
```

---

### LogoutButton
**Purpose:** Prominent logout action button  
**Responsibilities:**
- Display logout button with icon
- Handle logout callback
- Provide destructive styling

**Props:**
```typescript
interface LogoutButtonProps {
  onLogout: () => void;
}
```

**Usage:**
```tsx
<LogoutButton onLogout={handleLogout} />
```

## Design Decisions

### Component Hierarchy
```
ProfileScreen
├── ProfileHeader (user info)
├── DeviceStatusCard (hardware status)
└── SettingsSection (preferences)
    ├── SettingsItem (theme)
    ├── SettingsItem (notifications)
    └── SettingsItem (privacy)
└── SettingsSection (support)
    ├── SettingsItem (help)
    └── SettingsItem (about)
└── LogoutButton
```

### Single Responsibility
Each component has one clear purpose:
- **ProfileHeader**: User identity and status
- **DeviceStatusCard**: Hardware management
- **SettingsItem**: Individual setting row
- **SettingsSection**: Settings grouping
- **LogoutButton**: Account logout

### Reusability
- **SettingsItem** supports both action and switch modes
- **SettingsSection** accepts any children for flexible grouping
- All components use TypeScript interfaces for type safety

### Styling Strategy
- Dark theme with slate color palette
- Emerald for positive actions (connected, premium)
- Rose for destructive actions (disconnect, logout)
- Consistent spacing using NativeWind utilities

### Accessibility
- All interactive elements have `accessibilityLabel`
- Proper `accessibilityRole` for buttons
- Clear visual hierarchy with appropriate contrast

## Type Safety
All components use TypeScript with:
- Strict prop interfaces from `@/types/profile`
- Shared types for UserProfile, DeviceStatus, SettingsItemProps
- Proper typing for callbacks and optional props

## Testing Considerations
Components are designed for easy testing:
- Pure functional components with clear props
- No hidden side effects or global state
- Callback handlers for all interactions
- Mockable device and user data

## Future Enhancements
- [ ] Add profile picture upload
- [ ] Multiple device support
- [ ] Settings search functionality
- [ ] Theme customization options
- [ ] Export settings configuration
- [ ] Two-factor authentication toggle
