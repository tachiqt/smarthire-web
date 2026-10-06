'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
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
import {
  getDashboardPath,
  getSafeRedirect
} from '@/lib/auth-routing';
import { GoogleContinueButton } from '@/components/google-continue-button';
import { markWelcomePending } from '@/lib/welcome-onboarding';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import {
  loginSchema,
  type LoginFormData
} from '@/lib/validations/authValidation';

type FormAlert = {
  type: 'error' | 'success';
  message: string;
  detail?: string;
  emailForResend?: string;
};

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [alert, setAlert] = useState<FormAlert | null>(null);
  const [resending, setResending] = useState(false);
  const [pendingGoogleCredential, setPendingGoogleCredential] = useState<
    string | null
  >(null);
  const [linkPassword, setLinkPassword] = useState('');
  const [linkEmail, setLinkEmail] = useState('');

  const {
    register,
    handleSubmit: handleFormSubmit,
    formState: { errors }
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: ''
    },
    mode: 'onChange'
  });

  const handleResendVerification = async (email: string) => {
    setResending(true);
    try {
      await authAPI.resendVerification(email);
      setAlert({
        type: 'success',
        message: 'Verification email requested',
        detail:
          'If your account is unverified, check your inbox and spam folder in a few minutes.'
      });
    } catch (error: any) {
      const status = error.response?.status;
      const message = error.response?.data?.message;
      if (status === 404) {
        setAlert({
          type: 'error',
          message: 'No account found for that email',
          detail: 'Register first, or check the email address you used.'
        });
      } else if (status === 400 && message?.includes('already verified')) {
        setAlert({
          type: 'success',
          message: 'Email already verified',
          detail: 'You can sign in with your password.'
        });
      } else if (status === 403) {
        setAlert({
          type: 'error',
          message: 'Request blocked',
          detail:
            'The server rejected this request (CORS). Confirm backend CORS_ORIGINS matches your frontend URL.'
        });
      } else {
        setAlert({
          type: 'error',
          message: message || 'Failed to resend verification email',
          detail: 'Please try again in a few minutes.'
        });
      }
    } finally {
      setResending(false);
    }
  };

  const finishAuth = (response: {
    user?: { role?: string };
    message?: string;
    isNewUser?: boolean;
  }) => {
    if (response.isNewUser) {
      markWelcomePending();
    }

    setAlert({
      type: 'success',
      message: response.message || 'Signed in successfully',
      detail: response.isNewUser
        ? 'Account ready — opening your dashboard…'
        : 'Redirecting to your dashboard…'
    });

    const role = response.user?.role;
    if (!role || !['applicant', 'employer', 'admin'].includes(role)) {
      setAlert({
        type: 'error',
        message: 'Unable to determine user role',
        detail: 'Please contact support for help.'
      });
      return;
    }

    const redirect = getSafeRedirect(searchParams?.get('redirect'));
    router.push(redirect || getDashboardPath(role));
  };

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true);
    setAlert(null);

    try {
      const response = await authAPI.login({
        email: data.email,
        password: data.password
      });
      finishAuth(response);
    } catch (error: any) {
      if (error.response?.data?.requiresVerification) {
        setAlert({
          type: 'error',
          message:
            error.response.data.message || 'Email verification required',
          detail: 'Please check your inbox for the verification link.',
          emailForResend: error.response.data.email || data.email
        });
      } else {
        setAlert({
          type: 'error',
          message:
            error.response?.data?.message || 'Invalid credentials',
          detail: 'Please check your email and password, then try again.'
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const onGoogleCredential = async (credential: string) => {
    setIsLoading(true);
    setAlert(null);
    try {
      const response = await authAPI.googleLogin(credential);
      setPendingGoogleCredential(null);
      setLinkPassword('');
      finishAuth(response);
    } catch (error: any) {
      if (error.response?.status === 409 && error.response?.data?.requiresLink) {
        setPendingGoogleCredential(credential);
        setLinkEmail(error.response.data.email || '');
        setAlert({
          type: 'error',
          message: error.response.data.message || 'Link Google to your account',
          detail:
            'Enter the password for your existing SmartHire Hub account to continue.'
        });
      } else if (error.response?.data?.code === 'GOOGLE_ADMIN_LINK_FORBIDDEN') {
        setPendingGoogleCredential(null);
        setAlert({
          type: 'error',
          message: error.response.data.message || 'Google sign-in not allowed',
          detail: 'Admin accounts must use email and password.'
        });
      } else {
        setAlert({
          type: 'error',
          message:
            error.response?.data?.message || 'Google sign-in failed',
          detail: 'Please try again, or sign in with email and password.'
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const onLinkGoogleWithPassword = async () => {
    if (!pendingGoogleCredential || !linkPassword) return;
    setIsLoading(true);
    setAlert(null);
    try {
      const response = await authAPI.googleLogin(
        pendingGoogleCredential,
        linkPassword
      );
      setPendingGoogleCredential(null);
      setLinkPassword('');
      finishAuth(response);
    } catch (error: any) {
      setAlert({
        type: 'error',
        message:
          error.response?.data?.message || 'Could not link Google account',
        detail: 'Check your password and try again.'
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative">
      <div className="relative overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm surface">
        <div className="relative z-10">
          <Card className="border-0 bg-transparent shadow-none">
            <CardHeader className="px-6 pb-5 pt-8 text-center sm:px-10 sm:pb-6 sm:pt-10">
              <p className="brand-mark mb-2">SmartHire Hub</p>
              <CardTitle className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Sign in
              </CardTitle>
              <CardDescription className="mt-1 text-sm text-muted-foreground sm:text-base">
                Access your SmartHire Hub account
              </CardDescription>
            </CardHeader>

            <CardContent className="px-6 pb-6 sm:px-10 sm:pb-8">
              <form
                onSubmit={handleFormSubmit(onSubmit)}
                className="mx-auto max-w-md space-y-5 sm:max-w-none sm:space-y-6">
                {alert && (
                  <div
                    role="alert"
                    className={`rounded-xl border px-4 py-3 text-left ${
                      alert.type === 'error'
                        ? 'border-red-200 bg-red-50 text-red-800'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    }`}>
                    <div className="flex items-start gap-2.5">
                      {alert.type === 'error' ? (
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      ) : (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">{alert.message}</p>
                        {alert.detail && (
                          <p className="mt-0.5 text-sm opacity-90">
                            {alert.detail}
                          </p>
                        )}
                        {alert.emailForResend && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={resending}
                            className="mt-3 h-8 rounded-lg border-red-200 bg-white text-red-800 hover:bg-red-50"
                            onClick={() =>
                              handleResendVerification(alert.emailForResend!)
                            }>
                            {resending ? (
                              <>
                                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                Sending…
                              </>
                            ) : (
                              'Resend verification email'
                            )}
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label
                    htmlFor="email"
                    className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Mail className="h-4 w-4 text-primary" />
                    Email Address
                  </Label>
                  <div className="relative group">
                    <Input
                      id="email"
                      type="email"
                      placeholder="your@email.com"
                      {...register('email', {
                        onChange: () => {
                          if (alert?.type === 'error') setAlert(null);
                        }
                      })}
                      className={`h-12 rounded-xl text-base input-readable ${
                        errors.email
                          ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                          : ''
                      }`}
                    />
                  </div>
                  {errors.email && (
                    <p className="flex items-center gap-1 text-sm text-red-600">
                      <AlertCircle className="h-3 w-3" />
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label
                      htmlFor="password"
                      className="flex items-center gap-2 text-sm font-semibold text-foreground">
                      <Lock className="h-4 w-4 text-primary" />
                      Password
                    </Label>
                    <Link
                      href="/forgot-password"
                      className="relative z-30 cursor-pointer text-sm font-medium text-primary transition-colors duration-200 hover:underline">
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative group">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      {...register('password', {
                        onChange: () => {
                          if (alert?.type === 'error') setAlert(null);
                        }
                      })}
                      className={`h-12 rounded-xl pr-12 text-base input-readable ${
                        errors.password
                          ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                          : ''
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors duration-200 hover:text-foreground">
                      {showPassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="flex items-center gap-1 text-sm text-red-600">
                      <AlertCircle className="h-3 w-3" />
                      {errors.password.message}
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
                      Logging in...
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      Sign In
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </div>
                  )}
                </Button>

                <div className="relative py-1">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-border/60" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase tracking-wide">
                    <span className="bg-card px-3 text-muted-foreground">
                      or
                    </span>
                  </div>
                </div>

                <GoogleContinueButton
                  onCredential={onGoogleCredential}
                  disabled={isLoading}
                  text="continue_with"
                />

                <p className="text-center text-xs text-muted-foreground">
                  No account yet? Continue with Google to create one
                  automatically, or{' '}
                  <Link
                    href="/register"
                    className="font-medium text-primary hover:underline">
                    register with email
                  </Link>
                  .
                </p>

                {pendingGoogleCredential && (
                  <div className="space-y-3 rounded-xl border border-border/60 bg-muted/30 p-4">
                    <p className="text-sm font-semibold text-foreground">
                      Link Google to your account
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {linkEmail
                        ? `Confirm the password for ${linkEmail}.`
                        : 'Confirm your existing account password to finish linking.'}
                    </p>
                    <Input
                      type="password"
                      placeholder="Account password"
                      value={linkPassword}
                      onChange={e => setLinkPassword(e.target.value)}
                      className="h-11 rounded-xl"
                      disabled={isLoading}
                    />
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        className="h-10 flex-1 rounded-xl cta-primary"
                        disabled={isLoading || !linkPassword}
                        onClick={onLinkGoogleWithPassword}>
                        {isLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          'Link and continue'
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="h-10 rounded-xl"
                        disabled={isLoading}
                        onClick={() => {
                          setPendingGoogleCredential(null);
                          setLinkPassword('');
                          setAlert(null);
                        }}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </form>
            </CardContent>

            <CardFooter className="relative z-20 flex justify-center border-t border-border/50 px-6 py-6 sm:px-10">
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  Don&apos;t have an account?{' '}
                  <Link
                    href="/register"
                    className="relative z-30 cursor-pointer font-semibold text-primary transition-colors duration-200 hover:underline">
                    Create Account
                  </Link>
                </p>
              </div>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}
