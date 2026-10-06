import { describe, expect, it } from 'vitest';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema
} from '@/lib/validations/authValidation';

const validRegister = {
  firstName: 'Mark',
  lastName: 'Perez',
  email: 'Mark@Example.com',
  phone: '+639171234567',
  address: 'Sto. Tomas City',
  gender: 'male' as const,
  dob: '1995-05-15',
  password: 'Secure1!',
  confirmPassword: 'Secure1!',
  role: 'applicant' as const
};

describe('authValidation', () => {
  it('registerSchema accepts valid payload and lowercases email', () => {
    const result = registerSchema.safeParse(validRegister);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe('mark@example.com');
    }
  });

  it('registerSchema rejects weak password and mismatched confirm', () => {
    expect(
      registerSchema.safeParse({
        ...validRegister,
        password: 'short',
        confirmPassword: 'short'
      }).success
    ).toBe(false);

    const mismatch = registerSchema.safeParse({
      ...validRegister,
      confirmPassword: 'Other1!'
    });
    expect(mismatch.success).toBe(false);
  });

  it('loginSchema and forgotPasswordSchema validate email', () => {
    expect(
      loginSchema.safeParse({ email: 'a@b.com', password: 'x' }).success
    ).toBe(true);
    expect(loginSchema.safeParse({ email: 'bad', password: '' }).success).toBe(
      false
    );
    expect(
      forgotPasswordSchema.safeParse({ email: 'user@test.com' }).success
    ).toBe(true);
    expect(forgotPasswordSchema.safeParse({ email: '' }).success).toBe(false);
  });

  it('resetPasswordSchema enforces strength and match', () => {
    expect(
      resetPasswordSchema.safeParse({
        password: 'Secure1!',
        confirmPassword: 'Secure1!'
      }).success
    ).toBe(true);
    expect(
      resetPasswordSchema.safeParse({
        password: 'Secure1!',
        confirmPassword: 'Different1!'
      }).success
    ).toBe(false);
  });
});
