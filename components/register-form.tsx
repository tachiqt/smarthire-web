'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
import { toast } from 'sonner';
import { GoogleContinueButton } from '@/components/google-continue-button';
import { getDashboardPath } from '@/lib/auth-routing';
import { markWelcomePending } from '@/lib/welcome-onboarding';
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  AlertCircle
} from 'lucide-react';
import {
  registerSchema,
  type RegisterFormData
} from '@/lib/validations/authValidation';

export function RegisterForm() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [pendingGoogleCredential, setPendingGoogleCredential] = useState<
    string | null
  >(null);
  const [linkPassword, setLinkPassword] = useState('');
  const [linkEmail, setLinkEmail] = useState('');

  const {
    register,
    handleSubmit: handleFormSubmit,
    formState: { errors }
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      address: '',
      gender: '',
      dob: '',
      password: '',
      confirmPassword: '',
      role: 'applicant'
    },
    mode: 'onChange'
  });

  const finishGoogleAuth = (response: {
    user?: { role?: string };
    message?: string;
    isNewUser?: boolean;
  }) => {
    if (response.isNewUser) {
      markWelcomePending();
    }
    const role = response.user?.role || 'applicant';
    toast.success(
      response.isNewUser
        ? 'Account created with Google!'
        : response.message || 'Signed in with Google'
    );
    router.push(getDashboardPath(role));
  };

  const onGoogleCredential = async (credential: string) => {
    setIsLoading(true);
    try {
      const response = await authAPI.googleLogin(credential);
      setPendingGoogleCredential(null);
      setLinkPassword('');
      finishGoogleAuth(response);
    } catch (error: any) {
      if (error.response?.status === 409 && error.response?.data?.requiresLink) {
        setPendingGoogleCredential(credential);
        setLinkEmail(error.response.data.email || '');
        toast.error(
          error.response.data.message ||
            'Enter your existing password to link Google'
        );
      } else if (error.response?.data?.code === 'GOOGLE_ADMIN_LINK_FORBIDDEN') {
        toast.error(
          error.response.data.message || 'Google sign-up not allowed for admins'
        );
      } else {
        toast.error(
          error.response?.data?.message || 'Google sign-up failed'
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  const onLinkGoogleWithPassword = async () => {
    if (!pendingGoogleCredential || !linkPassword) return;
    setIsLoading(true);
    try {
      const response = await authAPI.googleLogin(
        pendingGoogleCredential,
        linkPassword
      );
      setPendingGoogleCredential(null);
      setLinkPassword('');
      finishGoogleAuth(response);
    } catch (error: any) {
      toast.error(
        error.response?.data?.message || 'Could not link Google account'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const onSubmit = async (data: RegisterFormData) => {
    setIsLoading(true);

    try {
      const registrationData = {
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        email: data.email.trim(),
        password: data.password,
        phone: data.phone.trim(),
        address: data.address?.trim() || '',
        gender: data.gender || '',
        dob: data.dob || '',
        role: 'applicant' as const
      };

      const response = await authAPI.register(registrationData);
      markWelcomePending();

      if (response.requiresVerification) {
        const inbox = response.user?.email || data.email;
        if (response.emailSent === false) {
          toast.error('Account created — verification email not sent', {
            description:
              response.emailError ||
              `We could not email ${inbox}. Use Resend verification on the login page.`,
            duration: 10000
          });
        } else if (response.resent) {
          toast.success('Verification email re-sent', {
            description: `Check inbox and spam for ${inbox}.`,
            duration: 8000
          });
        } else {
          toast.success('Account created successfully!', {
            description: `📧 Please check your email (${inbox}) to verify your account before logging in.`,
            duration: 8000
          });
        }

        setTimeout(() => {
          router.push(
            `/login?email=${encodeURIComponent(inbox)}&verified=pending`
          );
        }, 3000);
      } else {
        toast.success('Account created successfully!');
        router.push('/dashboard/applicant');
      }
    } catch (error: any) {
      console.error('Registration error:', error);
      const errData = error.response?.data;
      if (error.response?.status === 503 && errData?.requiresVerification) {
        markWelcomePending();
        toast.success('Account created!', {
          description: `Please check your email (${errData.user?.email || ''}) or use Resend verification on the login page.`,
          duration: 8000
        });
        setTimeout(() => {
          router.push(
            `/login?email=${encodeURIComponent(errData.user?.email || '')}&verified=pending`
          );
        }, 3000);
        return;
      }
      toast.error(errData?.message || 'Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative">
      <div className="relative overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm surface">
        <Card className="border-0 bg-transparent shadow-none">
          <CardHeader className="px-6 pb-5 pt-8 text-center sm:px-10 sm:pb-6 sm:pt-10">
            <p className="brand-mark mb-2">SmartHire Hub</p>
            <CardTitle className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Create account
            </CardTitle>
            <CardDescription className="mt-1 text-sm text-muted-foreground sm:text-base">
              Register as a job seeker — or continue with Google to sign up
              instantly
            </CardDescription>
          </CardHeader>

          <CardContent className="px-6 pb-6 sm:px-10 sm:pb-8">
            <div className="mb-6 space-y-4">
              <GoogleContinueButton
                onCredential={onGoogleCredential}
                disabled={isLoading}
                text="signup_with"
              />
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
                      }}>
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
              <div className="relative py-1">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border/60" />
                </div>
                <div className="relative flex justify-center text-xs uppercase tracking-wide">
                  <span className="bg-card px-3 text-muted-foreground">
                    or register with email
                  </span>
                </div>
              </div>
            </div>

            <form onSubmit={handleFormSubmit(onSubmit)} className="space-y-6">
              <input type="hidden" {...register('role')} value="applicant" />

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label
                    htmlFor="firstName"
                    className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                    <User className="h-4 w-4 text-primary" />
                    First Name
                  </Label>
                  <Input
                    id="firstName"
                    type="text"
                    placeholder="John"
                    {...register('firstName')}
                    onKeyPress={e => {
                      if (!/^[a-zA-Z\s'\-]$/.test(e.key)) {
                        e.preventDefault();
                      }
                    }}
                    className={`h-12 rounded-xl input-readable backdrop-blur-sm transition-all duration-300 focus:border-primary focus:bg-white focus:ring-primary/20 ${
                      errors.firstName
                        ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                        : ''
                    }`}
                  />
                  {errors.firstName && (
                    <p className="flex items-center gap-1 text-sm text-red-600">
                      <AlertCircle className="h-3 w-3" />
                      {errors.firstName.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="lastName"
                    className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                    <User className="h-4 w-4 text-primary" />
                    Last Name
                  </Label>
                  <Input
                    id="lastName"
                    type="text"
                    placeholder="Doe"
                    {...register('lastName')}
                    onKeyPress={e => {
                      if (!/^[a-zA-Z\s'\-]$/.test(e.key)) {
                        e.preventDefault();
                      }
                    }}
                    className={`h-12 rounded-xl input-readable backdrop-blur-sm transition-all duration-300 focus:border-primary focus:bg-white focus:ring-primary/20 ${
                      errors.lastName
                        ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                        : ''
                    }`}
                  />
                  {errors.lastName && (
                    <p className="flex items-center gap-1 text-sm text-red-600">
                      <AlertCircle className="h-3 w-3" />
                      {errors.lastName.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="email"
                  className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                  <Mail className="h-4 w-4 text-primary" />
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  {...register('email')}
                  className={`h-12 rounded-xl input-readable backdrop-blur-sm transition-all duration-300 focus:border-primary focus:bg-white focus:ring-primary/20 ${
                    errors.email
                      ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                      : ''
                  }`}
                />
                {errors.email && (
                  <p className="flex items-center gap-1 text-sm text-red-600">
                    <AlertCircle className="h-3 w-3" />
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="phone"
                  className="text-sm font-semibold text-gray-700">
                  Phone
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="09XXXXXXXXX"
                  {...register('phone')}
                  className={`h-12 rounded-xl input-readable backdrop-blur-sm transition-all duration-300 focus:border-primary focus:bg-white focus:ring-primary/20 ${
                    errors.phone
                      ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                      : ''
                  }`}
                />
                {errors.phone && (
                  <p className="flex items-center gap-1 text-sm text-red-600">
                    <AlertCircle className="h-3 w-3" />
                    {errors.phone.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="address"
                  className="text-sm font-semibold text-gray-700">
                  Address
                </Label>
                <Input
                  id="address"
                  type="text"
                  placeholder="City, Province"
                  {...register('address')}
                  className="h-12 rounded-xl input-readable backdrop-blur-sm transition-all duration-300 focus:border-primary focus:bg-white focus:ring-primary/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label
                    htmlFor="gender"
                    className="text-sm font-semibold text-gray-700">
                    Gender
                  </Label>
                  <select
                    id="gender"
                    {...register('gender')}
                    className={`h-12 w-full rounded-xl border border-input bg-background px-3 text-sm input-readable backdrop-blur-sm transition-all duration-300 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20 ${
                      errors.gender
                        ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                        : ''
                    }`}>
                    <option value="" disabled>
                      Select gender
                    </option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                    <option value="prefer_not_to_say">Prefer not to say</option>
                  </select>
                  {errors.gender && (
                    <p className="flex items-center gap-1 text-sm text-red-600">
                      <AlertCircle className="h-3 w-3" />
                      {errors.gender.message}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label
                    htmlFor="dob"
                    className="text-sm font-semibold text-gray-700">
                    Date of birth
                  </Label>
                  <Input
                    id="dob"
                    type="date"
                    {...register('dob')}
                    className="h-12 rounded-xl input-readable backdrop-blur-sm transition-all duration-300 focus:border-primary focus:bg-white focus:ring-primary/20"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="password"
                  className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                  <Lock className="h-4 w-4 text-primary" />
                  Password
                </Label>
                <div className="group relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    {...register('password')}
                    className={`h-12 rounded-xl pr-12 input-readable backdrop-blur-sm transition-all duration-300 focus:border-primary focus:bg-white focus:ring-primary/20 ${
                      errors.password
                        ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                        : ''
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors duration-200 hover:text-gray-600">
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
                <div className="mt-1 text-xs text-gray-500">
                  Password must be at least 8 characters with uppercase,
                  lowercase, number, and special character
                </div>
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="confirmPassword"
                  className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                  <Lock className="h-4 w-4 text-primary" />
                  Confirm Password
                </Label>
                <div className="group relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    {...register('confirmPassword')}
                    className={`h-12 rounded-xl pr-12 input-readable backdrop-blur-sm transition-all duration-300 focus:border-primary focus:bg-white focus:ring-primary/20 ${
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
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors duration-200 hover:text-gray-600">
                    {showConfirmPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="flex items-center gap-1 text-sm text-red-600">
                    <AlertCircle className="h-3 w-3" />
                    {errors.confirmPassword.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                className="group h-12 w-full rounded-lg font-semibold cta-primary"
                disabled={isLoading}>
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating Account...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    Create Account
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </div>
                )}
              </Button>
            </form>
          </CardContent>

          <CardFooter className="relative z-20 flex justify-center border-t border-border/50 px-6 py-6 sm:px-10">
            <p className="text-sm text-muted-foreground">
              Already have an account?{' '}
              <Link
                href="/login"
                className="relative z-30 cursor-pointer font-semibold text-primary transition-colors duration-200 hover:underline">
                Sign In
              </Link>
            </p>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
