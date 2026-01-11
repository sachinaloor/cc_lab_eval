// src/pages/Dashboard.tsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Users, School, CalendarDays, CheckCircle, TrendingUp, Zap, ArrowRight, Armchair, FileSpreadsheet } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { getStats } from "@/lib/api";

interface Stats {
  students: number;
  rooms: number;
  exams: number;
  allocations: number;
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats>({ students: 0, rooms: 0, exams: 0, allocations: 0 });
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await getStats();
        if (!mounted) return;
        setStats({
          students: Number(data.totalStudents || 0),
          rooms: Number(data.totalRooms || 0),
          exams: Number(data.totalExams || 0),
          allocations: Number(data.totalAllocations || 0),
        });
      } catch (err) {
        console.error("Failed to fetch stats", err);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const statCards = [
    { title: "Total Students", value: stats.students, icon: Users, bgClass: "bg-primary/10", trend: "+12% from last month" },
    { title: "Exam Halls", value: stats.rooms, icon: School, bgClass: "bg-accent/10", trend: "Halls configured" },
    { title: "Scheduled Exams", value: stats.exams, icon: CalendarDays, bgClass: "bg-success/10", trend: "Upcoming schedule" },
    { title: "Seat Allocations", value: stats.allocations, icon: CheckCircle, bgClass: "bg-warning/10", trend: stats.allocations > 0 ? "Active" : "Ready to allocate" },
  ];

  const quickActions = [
    { title: "Manage Students", description: "Add, import or view student records", icon: Users, url: "/students" },
    { title: "Configure Rooms", description: "Set up exam halls and capacity", icon: School, url: "/rooms" },
    { title: "Schedule Exams", description: "Create and manage exam timetable", icon: CalendarDays, url: "/exams" },
    { title: "Generate Seating", description: "Auto-allocate student seats", icon: Armchair, url: "/seating" },
  ];

  return (
    <DashboardLayout>
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-4xl font-bold tracking-tight">
                Welcome back, <span className="text-primary">{user?.name || "Admin"}</span>!
              </h1>
              <p className="text-muted-foreground mt-2">Here's your exam management overview</p>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-success/10 rounded-lg w-fit">
              <div className="w-2 h-2 bg-success rounded-full animate-pulse"></div>
              <span className="text-sm font-medium text-success">System Online</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map((card, i) => {
            const Icon = card.icon;
            return (
              <div key={i} className="group card-enhanced p-6 hover:border-primary/50 cursor-pointer transition-all duration-300">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-2">{card.title}</p>
                    <div className="mb-2">
                      {loading ? <div className="skeleton h-8 w-16" /> : <p className="text-3xl font-bold text-foreground">{card.value.toLocaleString()}</p>}
                    </div>
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <TrendingUp size={14} />
                      {card.trend}
                    </p>
                  </div>
                  <div className={`${card.bgClass} p-3 rounded-lg group-hover:scale-110 transition-transform`}>
                    <Icon strokeWidth={1.5} className="w-6 h-6 text-foreground" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mb-8">
          <div className="mb-6">
            <h2 className="text-2xl font-bold tracking-tight mb-2">Quick Actions</h2>
            <p className="text-muted-foreground">Get started with the system</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <button key={action.url} onClick={() => navigate(action.url)} className="group card-enhanced p-6 text-left hover:border-primary/50 hover:shadow-lg transition-all duration-300 active:scale-95">
                  <div className="flex items-start justify-between mb-4">
                    <div className="p-3 bg-primary/5 rounded-xl group-hover:bg-primary/10 transition-colors">
                      <Icon strokeWidth={1.5} className="w-8 h-8 text-primary" />
                    </div>
                    <ArrowRight className="w-5 h-5 text-primary opacity-0 group-hover:opacity-100 transform group-hover:translate-x-2 transition-all" />
                  </div>
                  <h3 className="font-semibold text-foreground mb-1">{action.title}</h3>
                  <p className="text-sm text-muted-foreground">{action.description}</p>
                </button>
              )
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="card-enhanced p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground">System Status</h3>
              <div className="status-online" />
            </div>
            <p className="text-sm text-muted-foreground mb-4">All systems operational</p>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2 text-success">
                <span className="w-1.5 h-1.5 bg-success rounded-full" />
                Database connected
              </li>
              <li className="flex items-center gap-2 text-success">
                <span className="w-1.5 h-1.5 bg-success rounded-full" />
                API responsive
              </li>
              <li className="flex items-center gap-2 text-success">
                <span className="w-1.5 h-1.5 bg-success rounded-full" />
                Last backup: Today
              </li>
            </ul>
          </div>

          <div className="card-enhanced p-6">
            <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <Zap className="w-5 h-5 text-warning" />
              Getting Started
            </h3>
            <ol className="space-y-3 text-sm">
              {[
                "Add students to the system",
                "Configure exam halls",
                "Create exam schedule",
                "Generate seating arrangement",
              ].map((step, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary/10 text-primary text-xs font-semibold flex items-center justify-center">{i + 1}</span>
                  <span className="text-muted-foreground">{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="card-enhanced p-6">
            <h3 className="font-semibold text-foreground mb-4">Tips & Best Practices</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-start gap-2"><span className="text-primary font-bold">•</span>Import students via CSV for faster setup</li>
              <li className="flex items-start gap-2"><span className="text-primary font-bold">•</span>Set proper room capacities</li>
              <li className="flex items-start gap-2"><span className="text-primary font-bold">•</span>Review allocations before finalizing</li>
              <li className="flex items-start gap-2"><span className="text-primary font-bold">•</span>Download reports for printing</li>
            </ul>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
