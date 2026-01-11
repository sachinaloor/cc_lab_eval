import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  LayoutGrid,
  Users,
  School,
  CalendarDays,
  Armchair,
  LogOut,
  GraduationCap
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

import { ModeToggle } from "@/components/mode-toggle";

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { signOut } = useAuth();

  const navItems = [
    { icon: LayoutGrid, label: "Dashboard", path: "/dashboard" },
    { icon: Users, label: "Students", path: "/students" },
    { icon: School, label: "Rooms", path: "/rooms" },
    { icon: CalendarDays, label: "Exams", path: "/exams" },
    { icon: Armchair, label: "Seating", path: "/seating" },
  ];

  const handleLogout = () => {
    signOut();
    navigate("/");
  };

  // Generate breadcrumbs based on current path
  const getBreadcrumbs = () => {
    const path = location.pathname;
    if (path === "/dashboard") return "Dashboard";
    return path.substring(1).charAt(0).toUpperCase() + path.slice(2);
  };

  return (
    <div className="min-h-screen bg-background font-sans antialiased relative overflow-hidden">
      {/* Background Mesh Gradient */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary/5 blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-primary/10 blur-[100px]" />
      </div>

      {/* Floating Sidebar */}
      <aside className="fixed left-4 top-4 bottom-4 w-64 glass rounded-2xl border border-white/20 dark:border-white/10 shadow-2xl z-50 flex flex-col transition-all duration-300">
        <div className="p-6 border-b border-white/10 dark:border-white/5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-primary/10 rounded-xl shadow-inner ring-1 ring-primary/20">
              <GraduationCap className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-foreground tracking-tight">ExamSeat Pro</h1>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Admin Panel</p>
            </div>
          </div>
        </div>

        <nav className="p-4 space-y-2 flex-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-300 group relative overflow-hidden ${isActive
                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25"
                    : "text-muted-foreground hover:bg-white/50 dark:hover:bg-white/5 hover:text-foreground"
                  }`}
              >
                <Icon strokeWidth={isActive ? 2 : 1.5} className={`h-5 w-5 transition-transform duration-300 ${isActive ? "scale-110" : "group-hover:scale-110"}`} />
                <span className={`font-medium transition-all duration-300 ${isActive ? "translate-x-1" : ""}`}>{item.label}</span>
                {isActive && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)] animate-pulse" />}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 dark:border-white/5 bg-white/5 dark:bg-black/20">
          <Button
            variant="ghost"
            className="w-full gap-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all duration-300"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="ml-[18rem] min-h-screen flex flex-col relative z-10 p-4">
        {/* Top Bar */}
        <header className="h-16 glass rounded-2xl mb-6 px-6 flex items-center justify-between transition-all duration-300">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="hover:text-primary transition-colors cursor-pointer font-medium" onClick={() => navigate("/dashboard")}>Home</span>
            <span className="text-muted-foreground/40">/</span>
            <span className="font-semibold text-foreground">{getBreadcrumbs()}</span>
          </div>

          <div className="flex items-center gap-4">
            <ModeToggle />
            <div className="h-9 w-9 rounded-full bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-lg shadow-primary/20 ring-2 ring-white/20">
              <span className="text-xs font-bold text-white">A</span>
            </div>
          </div>
        </header>

        <div className="flex-1 animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out">
          {children}
        </div>
      </main>
    </div>
  );
};
