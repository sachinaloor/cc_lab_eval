// src/pages/Students.tsx
import React, { useEffect, useState, useMemo } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Search, Upload, Users, Download } from "lucide-react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { AddStudentDialog } from "@/components/students/AddStudentDialog";
import { CSVImportDialog } from "@/components/students/CSVImportDialog";
import { getStudents } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import { Student } from "@/types";

const NORMALIZE_DEPT = (dept: string | null | undefined) =>
  (dept || "").trim().toUpperCase();

export default function Students() {
  const [students, setStudents] = useState<Student[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [selectedDept, setSelectedDept] = useState<string>("ALL");
  // const { toast } = useToast();

  const fetchStudentsData = async () => {
    setLoading(true);
    try {
      const data = await getStudents();
      setStudents(Array.isArray(data) ? data : []);
    } catch {
      toast.error("Failed to fetch students");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudentsData();
  }, []);

  // Unique departments (case-insensitive, displayed uppercased)
  const departmentOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of students) {
      const norm = NORMALIZE_DEPT(s.department);
      if (!norm) continue;
      if (!map.has(norm)) map.set(norm, norm);
    }
    return Array.from(map.values()).sort();
  }, [students]);

  const departmentCount = departmentOptions.length;

  const filteredStudents = useMemo(() => {
    const query = searchQuery.toLowerCase();

    return students.filter((student) => {
      const deptNorm = NORMALIZE_DEPT(student.department);
      const deptMatches = selectedDept === "ALL" || deptNorm === selectedDept;

      const searchText = [student.name, student.roll_number, deptNorm]
        .join(" ")
        .toLowerCase();

      return deptMatches && searchText.includes(query);
    });
  }, [students, searchQuery, selectedDept]);

  const exportToCSV = () => {
    const headers = ["Roll Number", "Name", "Department", "Semester", "Section", "Email"];
    const rows = students.map((s) => [
      s.roll_number,
      s.name,
      NORMALIZE_DEPT(s.department),
      s.semester,
      s.section || "",
      s.email || "",
    ]);
    const csv = [headers, ...rows].map((row) => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `students_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <Users className="w-7 h-7 text-primary" />
              Students
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Manage student records and information
            </p>
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setImportDialogOpen(true)}
              className="gap-2"
            >
              <Upload className="h-4 w-4" />
              Import CSV
            </Button>
            <Button
              variant="outline"
              onClick={exportToCSV}
              disabled={students.length === 0}
              className="gap-2"
            >
              <Download className="h-4 w-4" />
              Export
            </Button>
            <Button onClick={() => setAddDialogOpen(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              Add Student
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="card-enhanced p-4 text-center">
            <p className="text-2xl font-bold text-primary">{students.length}</p>
            <p className="text-sm text-muted-foreground">Total Students</p>
          </div>
          <div className="card-enhanced p-4 text-center">
            <p className="text-2xl font-bold text-accent">{departmentCount}</p>
            <p className="text-sm text-muted-foreground">Departments</p>
          </div>
          <div className="card-enhanced p-4 text-center">
            <p className="text-2xl font-bold text-success">{filteredStudents.length}</p>
            <p className="text-sm text-muted-foreground">Showing</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name, roll number, or department..."
                  className="pl-10"
                />
              </div>

              {/* Department Filter */}
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground hidden md:inline">
                  Department
                </span>
                <Select value={selectedDept} onValueChange={setSelectedDept}>
                  <SelectTrigger className="w-[150px]">
                    <SelectValue placeholder="All" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All</SelectItem>
                    {departmentOptions.map((dept) => (
                      <SelectItem key={dept} value={dept}>
                        {dept}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="text-sm text-muted-foreground whitespace-nowrap">
                {filteredStudents.length} result
                {filteredStudents.length !== 1 ? "s" : ""}
              </div>
            </div>
          </CardHeader>

          <CardContent>
            {loading ? (
              <div className="space-y-2">
                <div className="flex items-center space-x-4 mb-4">
                  <Skeleton className="h-8 w-full" />
                </div>
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center space-x-4">
                    <Skeleton className="h-12 w-full" />
                  </div>
                ))}
              </div>
            ) : filteredStudents.length === 0 ? (
              <div className="text-center py-8">
                <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                <p className="text-muted-foreground font-medium">
                  {searchQuery || selectedDept !== "ALL"
                    ? "No students found"
                    : "No students added yet"}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  {!searchQuery && selectedDept === "ALL" &&
                    "Click 'Add Student' or 'Import CSV' to get started"}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Roll Number</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Semester</TableHead>
                      <TableHead>Section</TableHead>
                      <TableHead className="text-right">Email</TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {filteredStudents.map((student) => (
                      <TableRow key={student.id}>
                        <TableCell className="font-semibold text-primary">
                          {student.roll_number}
                        </TableCell>
                        <TableCell className="font-medium">
                          {student.name}
                        </TableCell>
                        <TableCell>
                          <Badge variant="accent">
                            {NORMALIZE_DEPT(student.department) || "N/A"}
                          </Badge>
                        </TableCell>
                        <TableCell>{student.semester}</TableCell>
                        <TableCell>{student.section || "—"}</TableCell>
                        <TableCell className="text-right text-sm text-muted-foreground">
                          {student.email || "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <AddStudentDialog
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        onSuccess={fetchStudentsData}
      />
      <CSVImportDialog
        open={importDialogOpen}
        onOpenChange={setImportDialogOpen}
        onSuccess={fetchStudentsData}
      />
    </DashboardLayout>
  );
}
