import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { postExam } from "@/lib/api";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

const examSchema = z.object({
  course_code: z.string().min(1, "Course code is required"),
  course_name: z.string().min(1, "Course name is required"),
  exam_date: z.string().min(1, "Exam date is required"),
  exam_time: z.string().min(1, "Exam time is required"),
  department: z.string().min(1, "Department is required"),
  semester: z.string().refine((val) => !isNaN(Number(val)) && Number(val) >= 1 && Number(val) <= 10, {
    message: "Semester must be between 1 and 10",
  }),
  duration_minutes: z.string().refine((val) => !isNaN(Number(val)) && Number(val) > 0, {
    message: "Duration must be a positive number",
  }),
});

type ExamFormValues = z.infer<typeof examSchema>;

interface AddExamDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export const AddExamDialog: React.FC<AddExamDialogProps> = ({ open, onOpenChange, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ExamFormValues>({
    resolver: zodResolver(examSchema),
    defaultValues: {
      course_code: "",
      course_name: "",
      exam_date: "",
      exam_time: "",
      department: "",
      semester: "",
      duration_minutes: "",
    },
  });

  const onSubmit = async (data: ExamFormValues) => {
    setLoading(true);
    try {
      await postExam({
        ...data,
        semester: parseInt(data.semester),
        duration_minutes: parseInt(data.duration_minutes),
      });

      toast({ title: "Success", description: "Exam added successfully" });
      onSuccess();
      onOpenChange(false);
      reset();
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "Failed to add exam", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New Exam</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="course_code">Course Code *</Label>
              <Input id="course_code" {...register("course_code")} placeholder="e.g., CS101" />
              {errors.course_code && <p className="text-xs text-red-500 mt-1">{errors.course_code.message}</p>}
            </div>
            <div>
              <Label htmlFor="course_name">Course Name *</Label>
              <Input id="course_name" {...register("course_name")} placeholder="e.g., Data Structures" />
              {errors.course_name && <p className="text-xs text-red-500 mt-1">{errors.course_name.message}</p>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="exam_date">Exam Date *</Label>
              <Input id="exam_date" type="date" {...register("exam_date")} />
              {errors.exam_date && <p className="text-xs text-red-500 mt-1">{errors.exam_date.message}</p>}
            </div>
            <div>
              <Label htmlFor="exam_time">Exam Time *</Label>
              <Input id="exam_time" type="time" {...register("exam_time")} />
              {errors.exam_time && <p className="text-xs text-red-500 mt-1">{errors.exam_time.message}</p>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="department">Department *</Label>
              <Input id="department" {...register("department")} placeholder="e.g., Computer Science" />
              {errors.department && <p className="text-xs text-red-500 mt-1">{errors.department.message}</p>}
            </div>
            <div>
              <Label htmlFor="semester">Semester *</Label>
              <Input id="semester" type="number" {...register("semester")} placeholder="1-10" />
              {errors.semester && <p className="text-xs text-red-500 mt-1">{errors.semester.message}</p>}
            </div>
          </div>
          <div>
            <Label htmlFor="duration_minutes">Duration (minutes) *</Label>
            <Input id="duration_minutes" type="number" {...register("duration_minutes")} placeholder="e.g., 180" />
            {errors.duration_minutes && <p className="text-xs text-red-500 mt-1">{errors.duration_minutes.message}</p>}
          </div>
          <div className="flex gap-2 justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Adding..." : "Add Exam"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
