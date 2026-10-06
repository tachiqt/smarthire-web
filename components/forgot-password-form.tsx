'use client';

import type React from 'react';
import { useState } from 'react';
import Link from 'next/link';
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
import { Mail, ArrowLeft, Loader2 } from 'lucide-react';

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errors, setErrors] = useState<{ email?: string }>({});

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    if (!email.trim()) {
      setErrors({ email: 'Email is required' });
      return;
    }

    if (!validateEmail(email)) {
      setErrors({ email: 'Please enter a valid email address' });
      return;
    }

    setIsLoading(true);

    try {
      await authAPI.forgotPassword(email);
      setIsSubmitted(true);
      toast.success('Password reset email sent successfully!');
    } catch (error: any) {
      console.error('Forgot password error:', error);
      toast.error(
        error.response?.data?.message ||
          'Failed to send reset email. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const shell = (children: React.ReactNode) => (
    <div className="relative">
      <div className="relative overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm surface">
        <Card className="border-0 bg-transparent shadow-none">{children}</Card>
      </div>
    </div>
  );

  if (isSubmitted) {
    return shell(
      <>
        <CardHeader className="px-6 pb-5 pt-8 text-center sm:px-10 sm:pb-6 sm:pt-10">
          <CardTitle className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Check your email
          </CardTitle>
          <CardDescription className="mt-1 text-muted-foreground sm:text-base">
            We&apos;ve sent password reset instructions to{' '}
            <strong className="text-foreground">{email}</strong>
          </CardDescription>
        </CardHeader>

        <CardContent className="px-6 pb-6 text-center sm:px-10 sm:pb-8">
          <div className="mx-auto max-w-md space-y-4 sm:max-w-none">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="text-sm text-emerald-800">
                Please check your email inbox and follow the instructions to
                reset your password.
              </p>
            </div>
            <div className="rounded-xl border border-border/60 bg-muted/40 p-4">
              <p className="text-sm text-muted-foreground">
                <strong className="text-foreground">
                  Didn&apos;t receive the email?
                </strong>{' '}
                Check your spam folder or try again in a few minutes.
              </p>
            </div>
          </div>
        </CardContent>

        <CardFooter className="relative z-20 flex justify-center border-t border-border/50 px-6 py-6 sm:px-10">
          <div className="flex w-full flex-col gap-3">
            <Button
              onClick={() => setIsSubmitted(false)}
              variant="outline"
              className="h-12 w-full cursor-pointer rounded-xl">
              <Mail className="mr-2 h-4 w-4" />
              Send Another Email
            </Button>
            <Link href="/login" className="w-full">
              <Button variant="ghost" className="h-11 w-full cursor-pointer rounded-xl">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Login
              </Button>
            </Link>
          </div>
        </CardFooter>
      </>
    );
  }

  return shell(
    <>
      <CardHeader className="px-6 pb-5 pt-8 text-center sm:px-10 sm:pb-6 sm:pt-10">
        <p className="brand-mark mb-2">SmartHire Hub</p>
        <CardTitle className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Forgot password?
        </CardTitle>
        <CardDescription className="mt-1 text-muted-foreground sm:text-base">
          Enter your email and we&apos;ll send a link to reset your password.
        </CardDescription>
      </CardHeader>

      <CardContent className="px-6 pb-6 sm:px-10 sm:pb-8">
        <form
          onSubmit={handleSubmit}
          className="mx-auto max-w-md space-y-6 sm:max-w-none">
          <div className="space-y-2">
            <Label
              htmlFor="email"
              className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Mail className="h-4 w-4 text-primary" />
              Email Address
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="your@email.com"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              className={`h-12 rounded-xl text-base input-readable ${
                errors.email
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                  : ''
              }`}
            />
            {errors.email && (
              <p className="flex items-center gap-1 text-sm text-red-600">
                {errors.email}
              </p>
            )}
          </div>

          <Button
            type="submit"
            className="group h-12 w-full rounded-xl text-base font-semibold cta-primary"
            disabled={isLoading}>
            {isLoading ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Sending Reset Email...
              </div>
            ) : (
              <div className="flex items-center gap-2">
                Send Reset Email
                <Mail className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </div>
            )}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="relative z-20 flex justify-center border-t border-border/50 px-6 py-6 sm:px-10">
        <div className="flex w-full flex-col gap-3">
          <p className="text-center text-sm text-muted-foreground">
            Remember your password?{' '}
            <Link
              href="/login"
              className="relative z-30 cursor-pointer font-semibold text-primary hover:underline">
              Sign In
            </Link>
          </p>
          <Link href="/register" className="w-full">
            <Button variant="ghost" className="h-11 w-full cursor-pointer rounded-xl">
              Don&apos;t have an account? Create one
            </Button>
          </Link>
        </div>
      </CardFooter>
    </>
  );
}
