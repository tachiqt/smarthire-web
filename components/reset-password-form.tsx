'use client';

import type React from 'react';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { authAPI } from '@/lib/api-service';
import { toast } from 'sonner';
import {
  Lock,
  Eye,
  EyeOff,
  CheckCircle,
  ArrowLeft,
  Shield
} from 'lucide-react';

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    password: '',
    confirmPassword: ''
  });
  const [errors, setErrors] = useState<{
    password?: string;
    confirmPassword?: string;
  }>({});

  useEffect(() => {
    const tokenParam = searchParams.get('token');
    if (tokenParam) {
      setToken(tokenParam);
    } else {
      toast.error('Invalid or missing reset token');
      router.push('/forgot-password');
    }
  }, [searchParams, router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [id]: value
    }));

    // Clear error when user starts typing
    if (errors[id as keyof typeof errors]) {
      setErrors(prev => ({
        ...prev,
        [id]: undefined
      }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: typeof errors = {};

    // Password validation
    if (!formData.password.trim()) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    // Confirm password validation
    if (!formData.confirmPassword.trim()) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm() || !token) {
      return;
    }

    setIsLoading(true);

    try {
      await authAPI.resetPassword(token, formData.password);
      setIsSuccess(true);
      toast.success('Password reset successfully!');
    } catch (error: any) {
      console.error('Reset password error:', error);
      toast.error(
        error.response?.data?.message ||
          'Failed to reset password. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="relative">
        <div className="relative overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm surface">
          <Card className="border-0 bg-transparent shadow-none">
              <CardHeader className="px-6 pb-5 pt-8 text-center sm:px-10 sm:pb-6 sm:pt-10">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-800">
                  <CheckCircle className="h-4 w-4" />
                  Password Reset Successful
                </div>
                <CardTitle className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  Password Updated
                </CardTitle>
                <CardDescription className="mt-1 text-muted-foreground sm:text-base">
                  Your password has been successfully reset. You can now log in
                  with your new password.
                </CardDescription>
              </CardHeader>

              <CardContent className="px-6 pb-6 text-center sm:px-10 sm:pb-8">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                  <p className="text-sm text-emerald-800">
                    Your password has been successfully updated. Please use your
                    new password to log in to your account.
                  </p>
                </div>
              </CardContent>

              <CardFooter className="relative z-20 flex justify-center border-t border-border/50 px-6 py-6 sm:px-10">
                <Link href="/login" className="w-full">
                  <Button className="h-12 w-full cursor-pointer rounded-xl">
                    <Shield className="mr-2 h-4 w-4" />
                    Go to Login
                  </Button>
                </Link>
              </CardFooter>
            </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="relative overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm surface">
          <Card className="border-0 bg-transparent shadow-none">
            <CardHeader className="px-6 pb-5 pt-8 text-center sm:px-10 sm:pb-6 sm:pt-10">
              <p className="brand-mark mb-2">SmartHire Hub</p>
              <CardTitle className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Create New Password
              </CardTitle>
              <CardDescription className="mt-1 text-muted-foreground sm:text-base">
                Enter your new password below
              </CardDescription>
            </CardHeader>

            <CardContent className="px-6 pb-6 sm:px-10 sm:pb-8">
              <form
                onSubmit={handleSubmit}
                className="mx-auto max-w-md space-y-6 sm:max-w-none">
                <div className="space-y-2">
                  <Label
                    htmlFor="password"
                    className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Lock className="h-4 w-4 text-primary" />
                    New Password
                  </Label>
                  <div className="relative group">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter new password"
                      required
                      value={formData.password}
                      onChange={handleChange}
                      className={`h-12 rounded-xl pr-12 text-base input-readable ${
                        errors.password
                          ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                          : ''
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                      {showPassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="text-sm text-red-600">{errors.password}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="confirmPassword"
                    className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Lock className="h-4 w-4 text-primary" />
                    Confirm New Password
                  </Label>
                  <div className="relative group">
                    <Input
                      id="confirmPassword"
                      type={showConfirmPassword ? 'text' : 'password'}
                      placeholder="Confirm new password"
                      required
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      className={`h-12 rounded-xl pr-12 text-base input-readable ${
                        errors.confirmPassword
                          ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                          : ''
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                      {showConfirmPassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                  {errors.confirmPassword && (
                    <p className="text-sm text-red-600">
                      {errors.confirmPassword}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  className="h-12 w-full rounded-xl text-base font-semibold cta-primary"
                  disabled={isLoading}>
                  {isLoading ? 'Resetting Password...' : 'Reset Password'}
                </Button>
              </form>
            </CardContent>

            <CardFooter className="relative z-20 flex justify-center border-t border-border/50 px-6 py-6 sm:px-10">
              <Link href="/login" className="w-full">
                <Button variant="ghost" className="h-11 w-full cursor-pointer rounded-xl">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Login
                </Button>
              </Link>
            </CardFooter>
          </Card>
      </div>
    </div>
  );
}

