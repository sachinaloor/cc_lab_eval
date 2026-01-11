// src/pages/Auth.tsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, Lock, User, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const signupSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type LoginFormValues = z.infer<typeof loginSchema>;
type SignupFormValues = z.infer<typeof signupSchema>;

export default function Auth() {
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [activeTab, setActiveTab] = useState<"login" | "signup">("login");

  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, signIn, signUp } = useAuth();

  const {
    register: registerLogin,
    handleSubmit: handleSubmitLogin,
    formState: { errors: errorsLogin },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const {
    register: registerSignup,
    handleSubmit: handleSubmitSignup,
    formState: { errors: errorsSignup },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
  });

  useEffect(() => {
    if (user) navigate("/dashboard");
  }, [user, navigate]);

  const onLoginSubmit = async (data: LoginFormValues) => {
    setIsLoading(true);
    try {
      const result = await signIn(data.email.trim(), data.password);
      if (result.error) {
        toast({ title: "Login Failed", description: result.error, variant: "destructive" });
      } else {
        toast({ title: "Login Successful", description: "Welcome back!" });
        navigate("/dashboard");
      }
    } catch (err: any) {
      toast({ title: "Login Failed", description: err?.message || "Unable to login.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const onSignupSubmit = async (data: SignupFormValues) => {
    setIsLoading(true);
    try {
      const result = await signUp(data.name.trim(), data.email.trim(), data.password);
      if (result.error) {
        toast({ title: "Signup Failed", description: result.error, variant: "destructive" });
      } else {
        toast({ title: "Account Created", description: "Welcome to ExamSeat Pro!" });
        navigate("/dashboard");
      }
    } catch (err: any) {
      toast({ title: "Signup Failed", description: err?.message || "Unable to create account.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-container min-h-screen flex items-center justify-center p-4">
      <div className="auth-card w-full max-w-2xl card-enhanced p-6">
        <div className="auth-header text-center mb-6">
          <div className="text-3xl">📚</div>
          <h1 className="text-2xl font-bold mt-2">ExamSeat Pro</h1>
          <p className="text-sm text-muted-foreground mt-1">Exam Hall Seating Management System</p>
        </div>

        <div className="flex gap-2 mb-6 justify-center">
          <button
            className={`px-4 py-2 rounded ${activeTab === "login" ? "bg-primary text-white" : "bg-muted"}`}
            onClick={() => setActiveTab("login")}
          >
            Login
          </button>
          <button
            className={`px-4 py-2 rounded ${activeTab === "signup" ? "bg-primary text-white" : "bg-muted"}`}
            onClick={() => setActiveTab("signup")}
          >
            Sign Up
          </button>
        </div>

        {activeTab === "login" ? (
          <form onSubmit={handleSubmitLogin(onLoginSubmit)} className="space-y-4">
            <div>
              <Label htmlFor="login-email">Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="login-email"
                  type="email"
                  {...registerLogin("email")}
                  className="pl-10"
                  placeholder="admin@college.edu"
                />
              </div>
              {errorsLogin.email && <div className="text-xs text-red-500 mt-1">{errorsLogin.email.message}</div>}
            </div>

            <div>
              <Label htmlFor="login-password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  {...registerLogin("password")}
                  className="pl-10 pr-10"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  className="absolute right-2 top-1/2 -translate-y-1/2"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff /> : <Eye />}
                </button>
              </div>
              {errorsLogin.password && <div className="text-xs text-red-500 mt-1">{errorsLogin.password.message}</div>}
            </div>

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? "Signing in..." : "Sign In"}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleSubmitSignup(onSignupSubmit)} className="space-y-4">
            <div>
              <Label htmlFor="signup-name">Full Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="signup-name"
                  {...registerSignup("name")}
                  className="pl-10"
                  placeholder="John Doe"
                />
              </div>
              {errorsSignup.name && <div className="text-xs text-red-500 mt-1">{errorsSignup.name.message}</div>}
            </div>

            <div>
              <Label htmlFor="signup-email">Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="signup-email"
                  type="email"
                  {...registerSignup("email")}
                  className="pl-10"
                  placeholder="you@college.edu"
                />
              </div>
              {errorsSignup.email && <div className="text-xs text-red-500 mt-1">{errorsSignup.email.message}</div>}
            </div>

            <div>
              <Label htmlFor="signup-password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="signup-password"
                  type={showPassword ? "text" : "password"}
                  {...registerSignup("password")}
                  className="pl-10 pr-10"
                  placeholder="••••••••"
                />
                <button type="button" className="absolute right-2 top-1/2 -translate-y-1/2" onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? <EyeOff /> : <Eye />}
                </button>
              </div>
              {errorsSignup.password && <div className="text-xs text-red-500 mt-1">{errorsSignup.password.message}</div>}
            </div>

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? "Creating account..." : "Create Account"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
