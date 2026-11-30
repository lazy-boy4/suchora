"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import {
  loginSchema,
  signupSchema,
  type LoginFormData,
  type SignupFormData,
} from "@/lib/validations";

function safeRedirectTarget(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/";
  return raw;
}

function AuthPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, signup, isAuthenticated, isAdmin } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("login");
  const [showPassword, setShowPassword] = useState(false);

  const from = safeRedirectTarget(searchParams.get("from"));

  useEffect(() => {
    if (isAuthenticated) {
      router.replace(isAdmin() ? "/admin" : from);
    }
  }, [from, isAdmin, isAuthenticated, router]);

  const loginForm = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", remember: false },
  });

  const signupForm = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      confirmPassword: "",
      newsletter: true,
      terms: undefined as unknown as true,
    },
  });

  const onLogin = async (data: LoginFormData) => {
    const result = await login(
      data.email,
      data.password,
      Boolean(data.remember)
    );
    if (result.success && result.user) {
      toast({
        title: "Welcome back",
        description: "You have been signed in successfully.",
      });
      const isAdminRole = ["owner", "manager", "staff"].includes(
        result.user.role
      );
      router.replace(isAdminRole ? "/admin" : from);
    } else {
      toast({
        title: "Sign in failed",
        description: result.error || "Invalid credentials",
        variant: "destructive",
      });
    }
  };

  const onSignup = async (data: SignupFormData) => {
    const result = await signup({
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      password: data.password,
      newsletter: data.newsletter,
    });

    if (result.success) {
      toast({ title: "Account created", description: "Welcome to Suchora!" });
      router.replace(from);
    } else {
      toast({
        title: "Registration failed",
        description: result.error || "Could not create account",
        variant: "destructive",
      });
    }
  };

  const handleForgotPassword = async () => {
    const email = loginForm.getValues("email");
    if (!email) {
      toast({
        title: "Enter your email first",
        description:
          "Provide your email address in the Sign In field, then click Forgot password.",
      });
      return;
    }
    await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    toast({
      title: "Reset requested",
      description:
        "If an account exists for that email, a reset link has been sent.",
    });
  };

  return (
    <div className="min-h-screen dark">
      <Header />
      <main className="pt-20">
        <section className="py-16 lg:py-24 bg-background">
          <div className="container mx-auto px-4 lg:px-8 max-w-md">
            <div className="text-center mb-12 animate-reveal">
              <p className="font-sans-luxury text-xs uppercase tracking-[0.35em] text-bronze mb-4">
                L&apos;Atelier Privé
              </p>
              <h1 className="text-5xl md:text-6xl mb-4">
                <span className="italic">Bienvenue</span>
              </h1>
              <p className="text-muted-foreground font-sans-luxury">
                Sign in to your account, or begin a new chapter.
              </p>
            </div>

            <div className="relative bg-midnight-surface/60 border border-bronze/25 p-8 md:p-10">
              <span
                aria-hidden
                className="absolute -top-px -left-px w-8 h-px bg-bronze"
              />
              <span
                aria-hidden
                className="absolute -top-px -left-px h-8 w-px bg-bronze"
              />
              <span
                aria-hidden
                className="absolute -bottom-px -right-px w-8 h-px bg-bronze"
              />
              <span
                aria-hidden
                className="absolute -bottom-px -right-px h-8 w-px bg-bronze"
              />

              <Tabs
                value={activeTab}
                onValueChange={setActiveTab}
                className="w-full"
              >
                <TabsList className="grid w-full grid-cols-2 mb-8">
                  <TabsTrigger
                    value="login"
                    className="uppercase tracking-[0.25em] text-xs font-sans-luxury data-[state=active]:text-bronze"
                  >
                    Sign In
                  </TabsTrigger>
                  <TabsTrigger
                    value="signup"
                    className="uppercase tracking-[0.25em] text-xs font-sans-luxury data-[state=active]:text-bronze"
                  >
                    Create Account
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="login">
                  <form
                    onSubmit={loginForm.handleSubmit(onLogin)}
                    className="space-y-6"
                  >
                    <div className="space-y-2">
                      <Label htmlFor="login-email">Email Address</Label>
                      <Input
                        id="login-email"
                        type="email"
                        placeholder="your@email.com"
                        aria-invalid={Boolean(loginForm.formState.errors.email)}
                        aria-describedby={
                          loginForm.formState.errors.email
                            ? "login-email-error"
                            : undefined
                        }
                        {...loginForm.register("email")}
                        className="bg-card border-border"
                        autoComplete="email"
                      />
                      {loginForm.formState.errors.email && (
                        <p
                          id="login-email-error"
                          className="text-sm text-destructive"
                        >
                          {loginForm.formState.errors.email.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="login-password">Password</Label>
                        <button
                          type="button"
                          onClick={handleForgotPassword}
                          className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                        >
                          Forgot password?
                        </button>
                      </div>
                      <div className="relative">
                        <Input
                          id="login-password"
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••••"
                          aria-invalid={Boolean(
                            loginForm.formState.errors.password
                          )}
                          aria-describedby={
                            loginForm.formState.errors.password
                              ? "login-password-error"
                              : undefined
                          }
                          {...loginForm.register("password")}
                          className="bg-card border-border pr-12"
                          autoComplete="current-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
                          aria-pressed={showPassword}
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                      {loginForm.formState.errors.password && (
                        <p
                          id="login-password-error"
                          className="text-sm text-destructive"
                        >
                          {loginForm.formState.errors.password.message}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <Checkbox
                        id="remember"
                        checked={loginForm.watch("remember")}
                        onCheckedChange={(checked) =>
                          loginForm.setValue("remember", !!checked)
                        }
                      />
                      <Label
                        htmlFor="remember"
                        className="text-sm font-normal cursor-pointer"
                      >
                        Remember me
                      </Label>
                    </div>

                    <Button
                      type="submit"
                      variant="luxury"
                      size="xl"
                      className="w-full"
                      disabled={loginForm.formState.isSubmitting}
                    >
                      {loginForm.formState.isSubmitting
                        ? "Signing In..."
                        : "Sign In"}
                    </Button>
                  </form>
                </TabsContent>

                <TabsContent value="signup">
                  <form
                    onSubmit={signupForm.handleSubmit(onSignup)}
                    className="space-y-6"
                  >
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="firstName">First Name</Label>
                        <Input
                          id="firstName"
                          type="text"
                          placeholder="First"
                          aria-invalid={Boolean(
                            signupForm.formState.errors.firstName
                          )}
                          aria-describedby={
                            signupForm.formState.errors.firstName
                              ? "firstName-error"
                              : undefined
                          }
                          {...signupForm.register("firstName")}
                          className="bg-card border-border"
                          autoComplete="given-name"
                        />
                        {signupForm.formState.errors.firstName && (
                          <p
                            id="firstName-error"
                            className="text-sm text-destructive"
                          >
                            {signupForm.formState.errors.firstName.message}
                          </p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="lastName">Last Name</Label>
                        <Input
                          id="lastName"
                          type="text"
                          placeholder="Last"
                          aria-invalid={Boolean(
                            signupForm.formState.errors.lastName
                          )}
                          aria-describedby={
                            signupForm.formState.errors.lastName
                              ? "lastName-error"
                              : undefined
                          }
                          {...signupForm.register("lastName")}
                          className="bg-card border-border"
                          autoComplete="family-name"
                        />
                        {signupForm.formState.errors.lastName && (
                          <p
                            id="lastName-error"
                            className="text-sm text-destructive"
                          >
                            {signupForm.formState.errors.lastName.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="signup-email">Email Address</Label>
                      <Input
                        id="signup-email"
                        type="email"
                        placeholder="your@email.com"
                        aria-invalid={Boolean(
                          signupForm.formState.errors.email
                        )}
                        aria-describedby={
                          signupForm.formState.errors.email
                            ? "signup-email-error"
                            : undefined
                        }
                        {...signupForm.register("email")}
                        className="bg-card border-border"
                        autoComplete="email"
                      />
                      {signupForm.formState.errors.email && (
                        <p
                          id="signup-email-error"
                          className="text-sm text-destructive"
                        >
                          {signupForm.formState.errors.email.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="signup-password">Password</Label>
                      <div className="relative">
                        <Input
                          id="signup-password"
                          type={showPassword ? "text" : "password"}
                          placeholder="Minimum 8 characters"
                          aria-invalid={Boolean(
                            signupForm.formState.errors.password
                          )}
                          aria-describedby={
                            signupForm.formState.errors.password
                              ? "signup-password-error signup-password-hint"
                              : "signup-password-hint"
                          }
                          {...signupForm.register("password")}
                          className="bg-card border-border pr-12"
                          autoComplete="new-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
                          aria-pressed={showPassword}
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                      {signupForm.formState.errors.password && (
                        <p
                          id="signup-password-error"
                          className="text-sm text-destructive"
                        >
                          {signupForm.formState.errors.password.message}
                        </p>
                      )}
                      <p
                        id="signup-password-hint"
                        className="text-xs text-muted-foreground"
                      >
                        Must contain uppercase, lowercase, and a number
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="confirmPassword">Confirm Password</Label>
                      <Input
                        id="confirmPassword"
                        type="password"
                        placeholder="••••••••"
                        aria-invalid={Boolean(
                          signupForm.formState.errors.confirmPassword
                        )}
                        aria-describedby={
                          signupForm.formState.errors.confirmPassword
                            ? "confirmPassword-error"
                            : undefined
                        }
                        {...signupForm.register("confirmPassword")}
                        className="bg-card border-border"
                        autoComplete="new-password"
                      />
                      {signupForm.formState.errors.confirmPassword && (
                        <p
                          id="confirmPassword-error"
                          className="text-sm text-destructive"
                        >
                          {signupForm.formState.errors.confirmPassword.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-center gap-2">
                        <Checkbox
                          id="newsletter"
                          checked={signupForm.watch("newsletter")}
                          onCheckedChange={(checked) =>
                            signupForm.setValue("newsletter", !!checked)
                          }
                        />
                        <Label
                          htmlFor="newsletter"
                          className="text-sm font-normal cursor-pointer"
                        >
                          Subscribe to our newsletter for exclusive offers
                        </Label>
                      </div>
                      <div className="flex items-start gap-2">
                        <Checkbox
                          id="terms"
                          aria-invalid={Boolean(
                            signupForm.formState.errors.terms
                          )}
                          aria-describedby={
                            signupForm.formState.errors.terms
                              ? "terms-error"
                              : undefined
                          }
                          checked={signupForm.watch("terms")}
                          onCheckedChange={(checked) =>
                            signupForm.setValue("terms", !!checked as true)
                          }
                        />
                        <div>
                          <Label
                            htmlFor="terms"
                            className="text-sm font-normal cursor-pointer"
                          >
                            I agree to the{" "}
                            <Link
                              href="/terms"
                              className="underline hover:text-foreground"
                            >
                              Terms of Service
                            </Link>{" "}
                            and{" "}
                            <Link
                              href="/privacy"
                              className="underline hover:text-foreground"
                            >
                              Privacy Policy
                            </Link>
                          </Label>
                          {signupForm.formState.errors.terms && (
                            <p
                              id="terms-error"
                              className="text-sm text-destructive mt-1"
                            >
                              {signupForm.formState.errors.terms.message}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    <Button
                      type="submit"
                      variant="luxury"
                      size="xl"
                      className="w-full"
                      disabled={signupForm.formState.isSubmitting}
                    >
                      {signupForm.formState.isSubmitting
                        ? "Creating Account..."
                        : "Create Account"}
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="min-h-screen dark bg-background" />}>
      <AuthPageContent />
    </Suspense>
  );
}
