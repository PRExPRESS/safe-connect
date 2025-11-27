import { Alert } from 'react-native';
import { z } from 'zod';

// Zod schemas for validation
export const signupSchema = z.object({
  fullName: z.string()
    .min(2, 'Full name must be at least 2 characters long')
    .max(50, 'Full name must be less than 50 characters')
    .regex(/^[a-zA-Z\s]+$/, 'Full name can only contain letters and spaces'),
  
  email: z.string()
    .email('Please enter a valid email address')
    .min(1, 'Email address is required'),
  
  phone: z.string()
    .optional()
    .refine((val) => {
      if (!val || val.trim() === '') return true; // Optional field
      return /^[+]?[\d\s\-\(\)]+$/.test(val) && val.replace(/\D/g, '').length >= 10;
    }, 'Please enter a valid phone number'),
  
  password: z.string()
    .min(8, 'Password must be at least 8 characters long')
    .regex(/(?=.*[a-z])/, 'Password must contain at least one lowercase letter')
    .regex(/(?=.*[A-Z])/, 'Password must contain at least one uppercase letter')
    .regex(/(?=.*\d)/, 'Password must contain at least one number')
    .regex(/(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?])/, 'Password must contain at least one special character'),
  
  confirmPassword: z.string()
    .min(1, 'Please confirm your password'),
  
  acceptTerms: z.boolean()
    .refine(val => val === true, 'You must accept the Terms of Service and Privacy Policy')
}).refine(
  (data) => data.password === data.confirmPassword,
  {
    message: 'Passwords do not match',
    path: ['confirmPassword']
  }
);

export const loginSchema = z.object({
  email: z.string()
    .email('Please enter a valid email address')
    .min(1, 'Email address is required'),
  
  password: z.string()
    .min(1, 'Password is required')
});

export const forgotPasswordSchema = z.object({
  email: z.string()
    .email('Please enter a valid email address')
    .min(1, 'Email address is required')
});

// Types
export type SignupFormData = z.infer<typeof signupSchema>;
export type LoginFormData = z.infer<typeof loginSchema>;
export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;

// Validation result type
export interface ValidationResult {
  success: boolean;
  errors?: string[];
  data?: any;
}

// Validation functions
export const validateSignupForm = (data: Partial<SignupFormData>): ValidationResult => {
  try {
    const validatedData = signupSchema.parse(data);
    return {
      success: true,
      data: validatedData
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors = error.issues.map(issue => issue.message);
      return {
        success: false,
        errors
      };
    }
    return {
      success: false,
      errors: ['An unexpected validation error occurred']
    };
  }
};

export const validateLoginForm = (data: Partial<LoginFormData>): ValidationResult => {
  try {
    const validatedData = loginSchema.parse(data);
    return {
      success: true,
      data: validatedData
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors = error.issues.map(issue => issue.message);
      return {
        success: false,
        errors
      };
    }
    return {
      success: false,
      errors: ['An unexpected validation error occurred']
    };
  }
};

export const validateForgotPasswordForm = (data: Partial<ForgotPasswordFormData>): ValidationResult => {
  try {
    const validatedData = forgotPasswordSchema.parse(data);
    return {
      success: true,
      data: validatedData
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors = error.issues.map(issue => issue.message);
      return {
        success: false,
        errors
      };
    }
    return {
      success: false,
      errors: ['An unexpected validation error occurred']
    };
  }
};

// Helper function to show validation errors as alerts
export const showValidationErrors = (errors: string[], title: string = 'Validation Error') => {
  const message = errors.join('\n• ');
  Alert.alert(title, `• ${message}`);
};

// Helper function to validate individual fields (for real-time validation)
export const validateField = (fieldName: string, value: any, schema: z.ZodSchema): string | null => {
  try {
    schema.parse(value);
    return null;
  } catch (error) {
    if (error instanceof z.ZodError) {
      return error.issues[0]?.message || 'Invalid value';
    }
    return 'Invalid value';
  }
};

// Individual field validators for real-time feedback
export const fieldValidators = {
  fullName: (value: string) => validateField('fullName', value, signupSchema.shape.fullName),
  email: (value: string) => validateField('email', value, z.string().email()),
  phone: (value: string) => validateField('phone', value, signupSchema.shape.phone),
  password: (value: string) => validateField('password', value, signupSchema.shape.password),
  confirmPassword: (value: string, password: string) => {
    if (value !== password) return 'Passwords do not match';
    return validateField('confirmPassword', value, z.string().min(1));
  }
};