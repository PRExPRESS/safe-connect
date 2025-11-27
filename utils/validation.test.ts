// Test file for Zod validation - can be removed after testing
import { validateLoginForm, validateSignupForm } from './validation';

// Test signup validation
console.log('Testing signup validation...');

// Valid data
const validSignupData = {
  fullName: 'John Doe',
  email: 'john@example.com',
  phone: '+1234567890',
  password: 'SecurePass123!',
  confirmPassword: 'SecurePass123!',
  acceptTerms: true
};

const validResult = validateSignupForm(validSignupData);
console.log('Valid signup result:', validResult);

// Invalid data
const invalidSignupData = {
  fullName: '',
  email: 'invalid-email',
  phone: '123',
  password: 'weak',
  confirmPassword: 'different',
  acceptTerms: false
};

const invalidResult = validateSignupForm(invalidSignupData);
console.log('Invalid signup result:', invalidResult);

// Test login validation
console.log('Testing login validation...');

const validLoginData = {
  email: 'test@example.com',
  password: 'password123'
};

const loginResult = validateLoginForm(validLoginData);
console.log('Valid login result:', loginResult);

export { }; // Make this a module
