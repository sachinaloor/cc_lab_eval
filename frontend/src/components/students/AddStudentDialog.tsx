import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { postStudent } from "@/lib/api";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

const studentSchema = z.object({
  roll_number: z.string().min(1, "Roll number is required"),
  name: z.string().min(2, "Name must be at least 2 characters"),
  department: z.string().min(1, "Department is required"),
  semester: z.string().refine((val) => !isNaN(Number(val)) && Number(val) >= 1 && Number(val) <= 10, {
    message: "Semester must be between 1 and 10",
  }),
  section: z.string().optional(),
  email: z.string().email("Invalid email address").optional().or(z.literal("")),
});

type StudentFormValues = z.infer<typeof studentSchema>;

interface AddStudentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export const AddStudentDialog: React.FC<AddStudentDialogProps> = ({ open, onOpenChange, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<StudentFormValues>({
    resolver: zodResolver(studentSchema),
    defaultValues: {
      roll_number: "",
      name: "",
      department: "",
      semester: "",
      section: "",
      email: "",
    },
  });

  const onSubmit = async (data: StudentFormValues) => {
    setLoading(true);
    try {
      await postStudent({
        ...data,
        semester: parseInt(data.semester),
        section: data.section || null,
        email: data.email || null,
      });

      toast({ title: "Success", description: "Student added successfully" });
      onSuccess();
      onOpenChange(false);
      reset();
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "Failed to add student", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New Student</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="roll_number">Roll Number *</Label>
            <Input id="roll_number" {...register("roll_number")} placeholder="e.g., CS2021001" />
            {errors.roll_number && <p className="text-xs text-red-500 mt-1">{errors.roll_number.message}</p>}
          </div>
          <div>
            <Label htmlFor="name">Full Name *</Label>
            <Input id="name" {...register("name")} placeholder="Student name" />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>}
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
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="section">Section</Label>
              <Input id="section" {...register("section")} placeholder="e.g., A" />
              {errors.section && <p className="text-xs text-red-500 mt-1">{errors.section.message}</p>}
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" {...register("email")} placeholder="student@college.edu" />
              {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email.message}</p>}
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Adding..." : "Add Student"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
