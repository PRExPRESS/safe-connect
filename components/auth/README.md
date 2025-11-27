# Authentication Components Architecture

## Overview
This directory contains modular, reusable components for authentication screens (login, signup), following clean code architecture principles with component composition and Google SSO support.

## Components

### AuthInput
**Purpose:** Reusable text input field with icon and label  
**Responsibilities:**
- Display input label
- Render icon prefix
- Handle text input with proper keyboard types
- Support secure text entry for passwords

**Props:**
```typescript
interface AuthInputProps {
  iconName: string;
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address' | 'phone-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
}
```

**Usage:**
```tsx
<AuthInput
  iconName="mail"
  placeholder="Email Address"
  value={email}
  onChangeText={setEmail}
  keyboardType="email-address"
  autoCapitalize="none"
/>
```

---

### AuthButton
**Purpose:** Primary action button for authentication  
**Responsibilities:**
- Display button text and optional icon
- Handle loading state
- Execute callback on press

**Props:**
```typescript
interface AuthButtonProps {
  title: string;
  onPress: () => void;
  icon?: string;
  loading?: boolean;
}
```

**Usage:**
```tsx
<AuthButton
  title="Sign In"
  onPress={handleLogin}
  icon="arrow-right"
/>
```

---

### SocialAuthButton
**Purpose:** Social authentication button (Google, Apple, Facebook)  
**Responsibilities:**
- Display provider-specific branding
- Handle social auth callback
- Show loading state

**Props:**
```typescript
interface SocialAuthButtonProps {
  provider: 'google' | 'apple' | 'facebook';
  onPress: () => void;
  loading?: boolean;
}
```

**Usage:**
```tsx
<SocialAuthButton
  provider="google"
  onPress={handleGoogleLogin}
/>
```

**Provider Configurations:**
- **Google**: White background, Google icon, "Continue with Google"
- **Apple**: Dark background, Apple icon, "Continue with Apple"
- **Facebook**: Blue background, Facebook icon, "Continue with Facebook"

---

### AuthHeader
**Purpose:** Header with title, subtitle, badge, and optional back button  
**Responsibilities:**
- Display page title and subtitle
- Show optional badge (e.g., "New Account")
- Render back navigation button
- Handle back navigation callback

**Props:**
```typescript
interface AuthHeaderProps {
  title: string;
  subtitle?: string;
  badge?: string;
  showBackButton?: boolean;
  onBack?: () => void;
}
```

**Usage:**
```tsx
<AuthHeader
  badge="New Account"
  title="Join SafeConnect"
  subtitle="Create your profile to start building your safety circle."
  showBackButton={true}
  onBack={() => router.back()}
/>
```

---

### AuthFooter
**Purpose:** Footer with navigation link to alternate auth screen  
**Responsibilities:**
- Display descriptive text
- Render clickable link
- Handle navigation callback

**Props:**
```typescript
interface AuthFooterProps {
  text: string;
  linkText: string;
  onLinkPress: () => void;
}
```

**Usage:**
```tsx
<AuthFooter
  text="Don't have an account?"
  linkText="Sign Up"
  onLinkPress={() => router.push('/signup')}
/>
```

---

## Screen Structure

### Login Screen (app/login.tsx)
```tsx
<AuthHeader title="Welcome back" subtitle="..." showBackButton onBack />
<AuthInput iconName="mail" placeholder="Email" ... />
<AuthInput iconName="lock" placeholder="Password" secureTextEntry />
<AuthButton title="Sign In" onPress={handleLogin} />
<SocialAuthButton provider="google" onPress={handleGoogleLogin} />
<AuthFooter text="Don't have an account?" linkText="Sign Up" />
```

### Signup Screen (app/signup.tsx)
```tsx
<AuthHeader badge="New Account" title="Join SafeConnect" subtitle="..." />
<AuthInput iconName="user" placeholder="Full Name" ... />
<AuthInput iconName="mail" placeholder="Email" ... />
<AuthInput iconName="phone" placeholder="Phone" keyboardType="phone-pad" />
<AuthInput iconName="lock" placeholder="Password" secureTextEntry />
<AuthButton title="Create Account" icon="arrow-right" onPress={handleSignup} />
<SocialAuthButton provider="google" onPress={handleGoogleSignup} />
<AuthFooter text="Already have an account?" linkText="Sign In" />
```

### Welcome Screen (app/index.tsx)
- "Get Started" → Navigates to `/signup`
- "I already have an account" → Navigates to `/login`

---

## Navigation Flow

```
Welcome Screen (/)
├── "Get Started" → Signup (/signup)
│   ├── Form + Google SSO
│   └── "Sign In" link → Login
└── "I already have an account" → Login (/login)
    ├── Form + Google SSO
    └── "Sign Up" link → Signup
```

Both login and signup navigate to `/(tabs)` on success.

---

## Design Decisions

### Component Composition
- Each component has single responsibility
- Components are highly reusable across auth screens
- Props-based configuration for flexibility

### Styling Strategy
- Dark theme with slate color palette
- Emerald for primary actions
- Consistent spacing and sizing (h-14 for buttons/inputs)
- Icon prefixes for visual context

### Accessibility
- All inputs have proper labels
- Buttons include activity indicators for loading states
- Proper keyboard types for different input fields

### Social Authentication
- Google SSO button prominently displayed
- Configurable for multiple providers (Google, Apple, Facebook)
- Clear visual separation with divider
- Loading states handled gracefully

### Type Safety
- Full TypeScript interfaces in `@/types/auth`
- Strict prop typing for all components
- Type-safe icon names and keyboard types

## Future Enhancements
- [ ] Implement actual Google OAuth integration
- [ ] Add Apple Sign-In for iOS
- [ ] Add Facebook authentication
- [ ] Form validation with error states
- [ ] Password strength indicator
- [ ] Email verification flow
- [ ] Biometric authentication option
- [ ] Remember me functionality
