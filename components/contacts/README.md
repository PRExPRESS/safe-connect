# Contacts Components Architecture

## Overview
This directory contains modular components for the emergency contacts management screen, following clean code architecture principles with single responsibility and high reusability.

## Components

### ContactsHeader
**Purpose:** Displays page title and add contact action  
**Responsibilities:**
- Show section title and subtitle
- Provide add contact button
- Handle add contact callback

**Props:**
```typescript
interface ContactsHeaderProps {
  onAddContact: () => void;
  title?: string;
  subtitle?: string;
}
```

**Usage:**
```tsx
<ContactsHeader 
  onAddContact={handleAddContact}
  title="Safety Circle"
  subtitle="Emergency Network"
/>
```

---

### ContactCard
**Purpose:** Individual contact item display  
**Responsibilities:**
- Render contact information (name, phone, relation)
- Display avatar with initial
- Provide call and delete actions

**Props:**
```typescript
interface ContactCardProps {
  contact: Contact;
  onCall: () => void;
  onDelete: () => void;
}
```

**Usage:**
```tsx
<ContactCard
  contact={contact}
  onCall={() => handleCall(contact.phone)}
  onDelete={() => handleDelete(contact.id)}
/>
```

---

### ContactSearchBar
**Purpose:** Filter contacts by name or phone  
**Responsibilities:**
- Controlled text input
- Search icon display
- Emit search query changes

**Props:**
```typescript
interface ContactSearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
}
```

**Usage:**
```tsx
<ContactSearchBar 
  value={searchQuery}
  onChangeText={setSearchQuery}
  placeholder="Search contacts..."
/>
```

---

### InfoBanner
**Purpose:** Display contextual information or warnings  
**Responsibilities:**
- Show informational messages
- Support different types (info, warning, success)
- Provide appropriate styling and icons

**Props:**
```typescript
interface InfoBannerProps {
  message: string;
  type?: 'info' | 'warning' | 'success';
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
}
```

**Usage:**
```tsx
<InfoBanner 
  type="warning"
  icon="shield-check"
  message="These contacts will receive your location during SOS."
/>
```

---

### EmptyState
**Purpose:** Display when no contacts match criteria  
**Responsibilities:**
- Show empty state icon
- Display helpful message
- Support customizable text

**Props:**
```typescript
interface EmptyStateProps {
  icon?: keyof typeof Feather.glyphMap;
  title: string;
  subtitle?: string;
}
```

**Usage:**
```tsx
<EmptyState
  icon="users"
  title="No contacts found"
  subtitle="Try a different search term"
/>
```

## Design Decisions

### Component Composition
Each component has a single, well-defined responsibility:
- **ContactsHeader**: Page identity and primary action
- **ContactCard**: Individual item presentation and actions
- **ContactSearchBar**: Filtering user input
- **InfoBanner**: Contextual messaging
- **EmptyState**: Feedback for no results

### Styling Strategy
- Uses NativeWind (TailwindCSS) for consistent design system
- Dark theme with slate base colors
- Emerald for positive actions, rose for destructive
- All spacing and colors follow theme constants

### Accessibility
- All interactive elements have `accessibilityLabel` props
- Semantic color coding (green = action, red = danger)
- Clear visual hierarchy with proper contrast ratios

### Type Safety
- Full TypeScript interfaces for all props
- Imports from shared `@/types/contact` module
- Strict null checking for optional properties

## Testing Considerations
Components are designed for easy unit testing:
- Pure functional components
- Props-based configuration
- Callback handlers for all actions
- No hidden side effects

## Future Enhancements
- [ ] Add contact form modal/screen
- [ ] Contact grouping by relation type
- [ ] Swipe actions for delete
- [ ] Contact import from device
- [ ] Multiple phone numbers per contact
- [ ] Profile pictures/avatars
