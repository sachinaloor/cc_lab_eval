import React, { useEffect, useMemo, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { MapPin, Download, Printer, AlertCircle, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { generateRoomWisePDF, generateStudentWisePDF } from "@/lib/pdfGenerator";
import { format } from "date-fns";
import {
  getExams,
  getSeatingAllocations,
  deleteSeatingAllocations,
  generateSeating,
} from "@/lib/api";

interface Exam {
  id: number;
  course_code: string;
  course_name: string;
  exam_date: string;
  exam_time: string;
  department: string;
  semester: number;
}

const normalizeDept = (d: string | null | undefined) =>
  (d || "").trim().toLowerCase();

export default function Seating() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [selectedExamId, setSelectedExamId] = useState<string>("");
  const [selectedDepartment, setSelectedDepartment] = useState<string>("");
  const [generating, setGenerating] = useState(false);
  const [hasAllocations, setHasAllocations] = useState(false);

  // New Algorithm Options
  const [isRandomized, setIsRandomized] = useState(false);
  const [isSparse, setIsSparse] = useState(false);

  const fetchExams = async () => {
    try {
      const data = await getExams();
      setExams(Array.isArray(data) ? data : []);
    } catch {
      toast.error("Failed to load exams");
      setExams([]);
    }
  };

  useEffect(() => {
    fetchExams();
  }, []);

  const checkExistingAllocations = async (examId: string) => {
    if (!examId) return false;
    try {
      const data = await getSeatingAllocations(
        `exam_id=${encodeURIComponent(examId)}&limit=1`,
      );
      return Array.isArray(data) && data.length > 0;
    } catch {
      return false;
    }
  };

  // Build department options from exams, case-insensitive
  const departmentOptions = useMemo(
    () => {
      const map = new Map<string, string>(); // normalized -> display
      exams.forEach((e) => {
        if (e.department) {
          const norm = normalizeDept(e.department);
          if (!map.has(norm)) {
            map.set(norm, e.department.toUpperCase());
          }
        }
      });
      return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
    },
    [exams],
  );

  const handleExamChange = (value: string) => {
    setSelectedExamId(value);
    const exam = exams.find((e) => String(e.id) === value);
    if (exam?.department) {
      setSelectedDepartment(normalizeDept(exam.department));
    }
  };

  const handleGenerateSeating = async () => {
    if (!selectedExamId) {
      toast.error("Please select an exam");
      return;
    }

    setGenerating(true);
    try {
      const exists = await checkExistingAllocations(selectedExamId);
      if (exists) {
        const confirmed = window.confirm(
          "Seating allocations already exist for this exam. This will regenerate and overwrite them. Continue?",
        );
        if (!confirmed) {
          setGenerating(false);
          return;
        }
        // Backend handles deletion, but we can double check or just let backend do it
      }

      // Call Server-Side Generation
      const response = await generateSeating({
        examId: selectedExamId,
        strategy: isRandomized ? "random" : "sequential",
        sparse: isSparse,
      });

      toast.success(response.message || "Seating generated successfully!");
      setHasAllocations(true);
    } catch (err: any) {
      toast.error(err?.message || "Failed to generate seating");
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadRoomWise = async () => {
    if (!selectedExamId) return;
    try {
      const exam = await getExams().then((arr) =>
        arr.find((e: any) => String(e.id) === selectedExamId),
      );
      const allocations = await getSeatingAllocations(
        `exam_id=${encodeURIComponent(selectedExamId)}&include=students,rooms`,
      );

      if (!Array.isArray(allocations) || allocations.length === 0) {
        toast.error("No seating data available");
        return;
      }

      const roomGroups = allocations.reduce((acc: any, alloc: any) => {
        const roomKey =
          alloc.rooms?.room_number || alloc.room_id || "Unknown";
        if (!acc[roomKey]) {
          acc[roomKey] = {
            room_number: alloc.rooms?.room_number || alloc.room_id,
            building: alloc.rooms?.building || "",
            students: [],
          };
        }
        acc[roomKey].students.push({
          roll_number: alloc.students?.roll_number || alloc.student_id,
          name: alloc.students?.name || "",
          department: alloc.students?.department || "",
          seat_number: alloc.seat_number,
        });
        return acc;
      }, {});

      const pdf = generateRoomWisePDF(Object.values(roomGroups), {
        course_name: exam?.course_name || "Exam",
        exam_date: format(
          new Date(exam?.exam_date || Date.now()),
          "MMM dd, yyyy",
        ),
        exam_time: exam?.exam_time || "",
      });

      pdf.save(
        `room-wise-seating-${exam?.course_code || selectedExamId}.pdf`,
      );
      toast.success("Room-wise PDF downloaded");
    } catch (err: any) {
      toast.error(err?.message || "Failed to generate PDF");
    }
  };

  const handleDownloadStudentWise = async () => {
    if (!selectedExamId) return;
    try {
      const exam = await getExams().then((arr) =>
        arr.find((e: any) => String(e.id) === selectedExamId),
      );
      const allocations = await getSeatingAllocations(
        `exam_id=${encodeURIComponent(
          selectedExamId,
        )}&include=students,rooms&order=students.roll_number`,
      );

      if (!Array.isArray(allocations) || allocations.length === 0) {
        toast.error("No seating data available");
        return;
      }

      const studentAllocations = allocations.map((alloc: any) => ({
        roll_number: alloc.students?.roll_number || alloc.student_id,
        name: alloc.students?.name || "",
        department: alloc.students?.department || "",
        room_number: alloc.rooms?.room_number || alloc.room_id,
        seat_number: alloc.seat_number,
      }));

      const pdf = generateStudentWisePDF(studentAllocations, {
        course_name: exam?.course_name || "Exam",
        exam_date: format(
          new Date(exam?.exam_date || Date.now()),
          "MMM dd, yyyy",
        ),
        exam_time: exam?.exam_time || "",
      });

      pdf.save(
        `student-wise-seating-${exam?.course_code || selectedExamId}.pdf`,
      );
      toast.success("Student-wise PDF downloaded");
    } catch (err: any) {
      toast.error(err?.message || "Failed to generate PDF");
    }
  };

  useEffect(() => {
    if (!selectedExamId) {
      setHasAllocations(false);
      return;
    }
    checkExistingAllocations(selectedExamId).then(setHasAllocations);
  }, [selectedExamId]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <MapPin className="w-7 h-7 text-primary" /> Seating Allocation
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Generate and manage exam hall seating arrangements
          </p>
        </div>

        <Card className="bg-gradient-to-br from-primary/5 to-accent/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-warning" /> Generate Seating
              Allocation
            </CardTitle>
          </CardHeader>

          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="exam-select">Select Exam</Label>
                <Select
                  value={selectedExamId}
                  onValueChange={handleExamChange}
                >
                  <SelectTrigger id="exam-select">
                    <SelectValue placeholder="Choose an exam to allocate seating" />
                  </SelectTrigger>
                  <SelectContent>
                    {exams.length === 0 ? (
                      <SelectItem value="no-exams">
                        No exams available
                      </SelectItem>
                    ) : (
                      exams.map((exam) => (
                        <SelectItem
                          key={exam.id}
                          value={String(exam.id)}
                        >
                          {exam.course_code} - {exam.course_name} (
                          {format(new Date(exam.exam_date), "MMM dd")})
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="dept-select">Select Department</Label>
                <Select
                  value={selectedDepartment}
                  onValueChange={setSelectedDepartment}
                >
                  <SelectTrigger id="dept-select">
                    <SelectValue placeholder="Choose department for this exam" />
                  </SelectTrigger>
                  <SelectContent>
                    {departmentOptions.length === 0 ? (
                      <SelectItem value="no-dept">
                        No departments found
                      </SelectItem>
                    ) : (
                      departmentOptions.map((opt) => (
                        <SelectItem
                          key={opt.value}
                          value={opt.value}
                        >
                          {opt.label}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Advanced Options */}
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="flex items-center space-x-2 border p-3 rounded-md bg-background/50">
                <Checkbox
                  id="randomize"
                  checked={isRandomized}
                  onCheckedChange={(c) => setIsRandomized(!!c)}
                />
                <div className="grid gap-1.5 leading-none">
                  <Label htmlFor="randomize" className="font-medium cursor-pointer">
                    Randomized Seating
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Shuffle students to prevent friends sitting together.
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2 border p-3 rounded-md bg-background/50">
                <Checkbox
                  id="sparse"
                  checked={isSparse}
                  onCheckedChange={(c) => setIsSparse(!!c)}
                />
                <div className="grid gap-1.5 leading-none">
                  <Label htmlFor="sparse" className="font-medium cursor-pointer">
                    Sparse Filling
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Leave empty seats between students (e.g., Seat 1, 3, 5).
                  </p>
                </div>
              </div>
            </div>

            <Button
              onClick={handleGenerateSeating}
              disabled={!selectedExamId || !selectedDepartment || generating}
              className="w-full gap-2 mt-6"
            >
              <MapPin className="h-5 w-5" />
              {generating
                ? "Generating Seating..."
                : "Generate Seating Allocation"}
            </Button>

            {hasAllocations && (
              <div className="mt-3 p-3 bg-success/10 border border-success/20 rounded-lg flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-success" />
                <div>
                  <p className="font-semibold text-success">
                    Allocations Ready
                  </p>
                  <p className="text-sm text-success/80">
                    Seating has been successfully generated. You can now download the reports below.
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Room-wise Reports</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Download seating charts organized by exam hall with all
                student seat assignments.
              </p>
              <div className="flex gap-2 mt-3">
                <Button
                  variant="outline"
                  onClick={handleDownloadRoomWise}
                  disabled={!hasAllocations || !selectedExamId}
                  className="flex-1"
                >
                  <Download className="h-4 w-4" />{" "}
                  <span className="hidden sm:inline">Download PDF</span>
                </Button>
                <Button
                  variant="outline"
                  onClick={handleDownloadRoomWise}
                  disabled={!hasAllocations || !selectedExamId}
                  className="flex-1"
                >
                  <Printer className="h-4 w-4" />{" "}
                  <span className="hidden sm:inline">Print</span>
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Student-wise Reports</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Download individual seat allocations sorted by student
                roll numbers for distribution.
              </p>
              <div className="flex gap-2 mt-3">
                <Button
                  variant="outline"
                  onClick={handleDownloadStudentWise}
                  disabled={!hasAllocations || !selectedExamId}
                  className="flex-1"
                >
                  <Download className="h-4 w-4" />{" "}
                  <span className="hidden sm:inline">Download PDF</span>
                </Button>
                <Button
                  variant="outline"
                  onClick={handleDownloadStudentWise}
                  disabled={!hasAllocations || !selectedExamId}
                  className="flex-1"
                >
                  <Printer className="h-4 w-4" />{" "}
                  <span className="hidden sm:inline">Print List</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {!selectedExamId && (
          <div className="p-4 bg-warning/10 border border-warning/20 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-warning" />
            <div>
              <p className="font-semibold text-warning">
                No exam selected
              </p>
              <p className="text-sm text-warning/80">
                Please select an exam and department above to generate
                seating allocations
              </p>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
