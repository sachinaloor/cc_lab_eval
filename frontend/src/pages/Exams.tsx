import React, { useEffect, useMemo, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Calendar as CalendarIcon, Clock, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { AddExamDialog } from "@/components/exams/AddExamDialog";
import { getExams } from "@/lib/api";

interface Exam {
  id: number;
  course_code: string;
  course_name: string;
  exam_date: string;
  exam_time: string;
  department: string;
  semester: number;
  duration_minutes: number;
}

type DeptGroup = {
  key: string;   // normalized, e.g. "CSE"
  label: string; // original, e.g. "cse"
  exams: Exam[];
};

export default function Exams() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [selectedDeptKey, setSelectedDeptKey] = useState<string | null>(null);
  // const { toast } = useToast();

  const fetchExams = async () => {
    setLoading(true);
    try {
      const data = await getExams();
      setExams(Array.isArray(data) ? data : []);
    } catch {
      toast.error("Failed to load exams");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExams();
  }, []);

  const now = new Date();
  const upcomingExams = exams.filter((e) => new Date(e.exam_date) >= now);
  const pastExams = exams.length - upcomingExams.length;

  // Group by department (case-insensitive)
  const deptGroups: DeptGroup[] = useMemo(() => {
    const map = new Map<string, DeptGroup>();

    for (const exam of exams) {
      const raw = (exam.department || "Unassigned").trim();
      const key = raw.toUpperCase() || "UNASSIGNED";
      const label = raw || "Unassigned";

      if (!map.has(key)) {
        map.set(key, { key, label, exams: [] });
      }
      map.get(key)!.exams.push(exam);
    }

    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [exams]);

  const selectedGroup =
    selectedDeptKey && deptGroups.find((g) => g.key === selectedDeptKey)
      ? deptGroups.find((g) => g.key === selectedDeptKey)!
      : null;

  const visibleExams = selectedGroup ? selectedGroup.exams : exams;

  // Placeholder edit/remove – so UI works without breaking anything
  const handleEditExam = (exam: Exam) => {
    console.log("Edit exam clicked:", exam);
    toast("Edit exam", {
      description: `Wire this button to an edit dialog for ${exam.course_code}.`,
    });
  };

  const handleDeleteExam = (exam: Exam) => {
    const ok = window.confirm(`Remove exam ${exam.course_code}? This cannot be undone.`);
    if (!ok) return;
    console.log("Delete exam clicked:", exam);
    toast("Remove exam", {
      description: "Hook this button to your delete API, then call fetchExams() on success.",
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <CalendarIcon className="w-7 h-7 text-primary" />
              Exams & Timetable
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Schedule and manage examination sessions
            </p>
          </div>
          <Button onClick={() => setAddDialogOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Add Exam
          </Button>
        </div>

        {/* Stats cards – same feel as before */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card-enhanced p-4 text-center">
            <p className="text-2xl font-bold text-primary">{exams.length}</p>
            <p className="text-xs text-muted-foreground mt-1">Total Exams</p>
          </div>
          <div className="card-enhanced p-4 text-center">
            <p className="text-2xl font-bold text-success">{upcomingExams.length}</p>
            <p className="text-xs text-muted-foreground mt-1">Upcoming</p>
          </div>
          <div className="card-enhanced p-4 text-center">
            <p className="text-2xl font-bold text-warning">{pastExams}</p>
            <p className="text-xs text-muted-foreground mt-1">Past</p>
          </div>
          <div className="card-enhanced p-4 text-center">
            <p className="text-2xl font-bold text-accent">
              {new Set(exams.map((e) => (e.department || "").trim().toUpperCase())).size}
            </p>
            <p className="text-xs text-muted-foreground mt-1">Departments</p>
          </div>
        </div>

        {/* Exams list with department filter */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between mb-2">
              <CardTitle>Scheduled Exams</CardTitle>
              <Badge variant="secondary">{exams.length} Total</Badge>
            </div>
            {deptGroups.length > 1 && (
              <p className="text-xs text-muted-foreground">
                Click a department card to filter. &nbsp;
                <span className="italic">cse</span> and <span className="italic">CSE</span> are treated the same.
              </p>
            )}
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Department cards */}
            {deptGroups.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {deptGroups.map((dept) => {
                  const isSelected = dept.key === selectedDeptKey;
                  return (
                    <button
                      key={dept.key}
                      type="button"
                      onClick={() =>
                        setSelectedDeptKey((prev) => (prev === dept.key ? null : dept.key))
                      }
                      className={[
                        "card-enhanced text-left p-5 rounded-2xl border transition-all",
                        "focus:outline-none focus:ring-2 focus:ring-primary/60 focus:ring-offset-2",
                        isSelected
                          ? "border-primary/60 bg-primary/5 shadow-md"
                          : "hover:border-primary/40 hover:bg-primary/5/40",
                      ].join(" ")}
                    >
                      <div className="text-lg font-semibold text-foreground tracking-wide">
                        {dept.label.toUpperCase()}
                      </div>
                      <div className="mt-1 text-xs text-muted-foreground">
                        {dept.exams.length} exam{dept.exams.length !== 1 ? "s" : ""}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Table */}
            {loading ? (
              <div className="space-y-2">
                <div className="flex items-center space-x-4 mb-4">
                  <Skeleton className="h-8 w-full" />
                </div>
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="flex items-center space-x-4">
                    <Skeleton className="h-12 w-full" />
                  </div>
                ))}
              </div>
            ) : visibleExams.length === 0 ? (
              <div className="text-center py-8">
                <CalendarIcon className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                <p className="text-muted-foreground font-medium">
                  {selectedGroup
                    ? `No exams scheduled for ${selectedGroup.label.toUpperCase()}`
                    : "No exams scheduled yet"}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Click &quot;Add Exam&quot; to create your first exam schedule.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Course Code</TableHead>
                      <TableHead>Course Name</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Time</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Duration</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visibleExams.map((exam) => (
                      <TableRow key={exam.id}>
                        <TableCell className="font-semibold text-primary">
                          {exam.course_code}
                        </TableCell>
                        <TableCell className="font-medium">{exam.course_name}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                            <span>{format(new Date(exam.exam_date), "MMM dd, yyyy")}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-muted-foreground" />
                            <span>{exam.exam_time}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {(exam.department || "").trim().toUpperCase() || "UNASSIGNED"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge>{exam.duration_minutes} min</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              size="icon"
                              variant="outline"
                              className="h-8 w-8"
                              onClick={() => handleEditExam(exam)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="outline"
                              className="h-8 w-8"
                              onClick={() => handleDeleteExam(exam)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <AddExamDialog open={addDialogOpen} onOpenChange={setAddDialogOpen} onSuccess={fetchExams} />
      </div>
    </DashboardLayout>
  );
}
