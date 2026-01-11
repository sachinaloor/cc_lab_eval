import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { postRoom } from "@/lib/api";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

const roomSchema = z.object({
  room_number: z.string().min(1, "Room number is required"),
  building: z.string().optional(),
  floor: z.string().optional(),
  capacity: z.string().refine((val) => !isNaN(Number(val)) && Number(val) > 0, {
    message: "Capacity must be a positive number",
  }),
  rows: z.string().optional().refine((val) => !val || (!isNaN(Number(val)) && Number(val) > 0), {
    message: "Rows must be a positive number",
  }),
  columns: z.string().optional().refine((val) => !val || (!isNaN(Number(val)) && Number(val) > 0), {
    message: "Columns must be a positive number",
  }),
});

type RoomFormValues = z.infer<typeof roomSchema>;

interface AddRoomDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export const AddRoomDialog: React.FC<AddRoomDialogProps> = ({ open, onOpenChange, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RoomFormValues>({
    resolver: zodResolver(roomSchema),
    defaultValues: {
      room_number: "",
      building: "",
      floor: "",
      capacity: "",
      rows: "",
      columns: "",
    },
  });

  const onSubmit = async (data: RoomFormValues) => {
    setLoading(true);
    try {
      await postRoom({
        room_number: data.room_number,
        building: data.building || null,
        floor: data.floor || null,
        capacity: parseInt(data.capacity),
        rows: data.rows ? parseInt(data.rows) : null,
        columns: data.columns ? parseInt(data.columns) : null,
      });

      toast({ title: "Success", description: "Room added successfully" });
      onSuccess();
      onOpenChange(false);
      reset();
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "Failed to add room", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New Room</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="room_number">Room Number *</Label>
            <Input id="room_number" {...register("room_number")} placeholder="e.g., 101, A-Block-201" />
            {errors.room_number && <p className="text-xs text-red-500 mt-1">{errors.room_number.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="building">Building</Label>
              <Input id="building" {...register("building")} placeholder="e.g., Main Building" />
              {errors.building && <p className="text-xs text-red-500 mt-1">{errors.building.message}</p>}
            </div>
            <div>
              <Label htmlFor="floor">Floor</Label>
              <Input id="floor" {...register("floor")} placeholder="e.g., Ground, 1st" />
              {errors.floor && <p className="text-xs text-red-500 mt-1">{errors.floor.message}</p>}
            </div>
          </div>
          <div>
            <Label htmlFor="capacity">Capacity *</Label>
            <Input id="capacity" type="number" {...register("capacity")} placeholder="Number of seats" />
            {errors.capacity && <p className="text-xs text-red-500 mt-1">{errors.capacity.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="rows">Rows (optional)</Label>
              <Input id="rows" type="number" {...register("rows")} placeholder="Grid rows" />
              {errors.rows && <p className="text-xs text-red-500 mt-1">{errors.rows.message}</p>}
            </div>
            <div>
              <Label htmlFor="columns">Columns (optional)</Label>
              <Input id="columns" type="number" {...register("columns")} placeholder="Grid columns" />
              {errors.columns && <p className="text-xs text-red-500 mt-1">{errors.columns.message}</p>}
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Adding..." : "Add Room"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
