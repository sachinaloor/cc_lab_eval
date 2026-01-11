import React, { useEffect, useMemo, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, DoorOpen, Layers, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { AddRoomDialog } from "@/components/rooms/AddRoomDialog";
import { getRooms } from "@/lib/api";

interface Room {
  id: number;
  room_number: string;
  building: string | null;
  floor: string | null;
  capacity: number;
  rows: number | null;
  columns: number | null;
}

type BuildingGroup = {
  key: string;              // normalized, e.g. "CSE"
  label: string;            // original label, e.g. "cse"
  rooms: Room[];
  totalCapacity: number;
};

export default function Rooms() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [selectedBuildingKey, setSelectedBuildingKey] = useState<string | null>(null);
  // const { toast } = useToast();

  const fetchRooms = async () => {
    setLoading(true);
    try {
      const data = await getRooms();
      setRooms(Array.isArray(data) ? data : []);
    } catch {
      toast.error("Failed to fetch rooms");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  const totalCapacity = rooms.reduce((sum, r) => sum + (r.capacity || 0), 0);

  // Group rooms by building (case-insensitive)
  const buildingGroups: BuildingGroup[] = useMemo(() => {
    const map = new Map<string, BuildingGroup>();

    for (const room of rooms) {
      const raw = (room.building || "Unassigned").trim();
      const key = raw.toUpperCase() || "UNASSIGNED";
      const label = raw || "Unassigned";

      if (!map.has(key)) {
        map.set(key, { key, label, rooms: [], totalCapacity: 0 });
      }
      const group = map.get(key)!;
      group.rooms.push(room);
      group.totalCapacity += room.capacity || 0;
    }

    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [rooms]);

  const selectedGroup =
    selectedBuildingKey && buildingGroups.find((g) => g.key === selectedBuildingKey)
      ? buildingGroups.find((g) => g.key === selectedBuildingKey)!
      : null;

  // Placeholder handlers – safe to keep until backend/edit dialog is wired
  const handleEditRoom = (room: Room) => {
    // Later: open an EditRoomDialog and pass this room
    console.log("Edit room clicked:", room);
    toast("Edit room", { description: `Wire this button to your edit dialog for ${room.room_number}.` });
  };

  const handleDeleteRoom = (room: Room) => {
    // Later: call deleteRoom API, then refetch
    const ok = window.confirm(`Remove room ${room.room_number}? This cannot be undone.`);
    if (!ok) return;
    console.log("Delete room clicked:", room);
    toast("Remove room", {
      description: "Hook this button to your delete API, then call fetchRooms() on success.",
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <DoorOpen className="w-7 h-7 text-accent" />
              Rooms & Halls
            </h1>
            <p className="text-sm text-muted-foreground mt-1">Manage exam halls and seating capacity</p>
          </div>
          <Button onClick={() => setAddDialogOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Add Room
          </Button>
        </div>

        {/* Stats cards – same style as before */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card-enhanced p-4 text-center">
            <p className="text-2xl font-bold text-accent">{rooms.length}</p>
            <p className="text-xs text-muted-foreground mt-1">Total Rooms</p>
          </div>
          <div className="card-enhanced p-4 text-center">
            <p className="text-2xl font-bold text-primary">{totalCapacity}</p>
            <p className="text-xs text-muted-foreground mt-1">Total Capacity</p>
          </div>
          <div className="card-enhanced p-4 text-center">
            <p className="text-2xl font-bold text-success">
              {rooms.length > 0 ? Math.round(totalCapacity / rooms.length) : 0}
            </p>
            <p className="text-xs text-muted-foreground mt-1">Avg. Capacity</p>
          </div>
          <div className="card-enhanced p-4 text-center">
            <p className="text-2xl font-bold text-warning">
              {rooms.filter((r) => r.rows && r.columns).length}
            </p>
            <p className="text-xs text-muted-foreground mt-1">Configured</p>
          </div>
        </div>

        {/* Building selection + room list */}
        <Card>
          <CardHeader>
            <CardTitle>Select Building</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Building boxes (2–3 per row depending on screen) */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {buildingGroups.map((group) => {
                const isSelected = group.key === selectedBuildingKey;
                return (
                  <button
                    key={group.key}
                    type="button"
                    onClick={() =>
                      setSelectedBuildingKey((prev) => (prev === group.key ? null : group.key))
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
                      {group.label.toUpperCase()}
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {group.rooms.length} room{group.rooms.length !== 1 ? "s" : ""} ·{" "}
                      {group.totalCapacity} seats
                    </div>
                  </button>
                );
              })}
              {!loading && buildingGroups.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No buildings yet. Add a room to create your first building.
                </p>
              )}
            </div>

            {/* Room table – only after a building is clicked */}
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
            ) : !selectedGroup ? (
              <p className="text-sm text-muted-foreground">
                Select a building above to view and manage its rooms.
              </p>
            ) : selectedGroup.rooms.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No rooms found in {selectedGroup.label.toUpperCase()}.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-sm text-muted-foreground">
                    Rooms in {selectedGroup.label.toUpperCase()}
                  </h3>
                  <Badge variant="secondary">
                    {selectedGroup.rooms.length} room
                    {selectedGroup.rooms.length !== 1 ? "s" : ""},{" "}
                    {selectedGroup.totalCapacity} seats
                  </Badge>
                </div>

                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Room Number</TableHead>
                        <TableHead>Floor</TableHead>
                        <TableHead>Capacity</TableHead>
                        <TableHead>Layout</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {selectedGroup.rooms
                        .slice()
                        .sort((a, b) => a.room_number.localeCompare(b.room_number))
                        .map((room) => (
                          <TableRow key={room.id}>
                            <TableCell className="font-semibold text-accent">
                              {room.room_number}
                            </TableCell>
                            <TableCell>{room.floor ?? "—"}</TableCell>
                            <TableCell>
                              <Badge>{room.capacity} seats</Badge>
                            </TableCell>
                            <TableCell>
                              {room.rows && room.columns ? (
                                <div className="flex items-center gap-2">
                                  <Layers className="h-4 w-4 text-muted-foreground" />
                                  <span className="font-medium">
                                    {room.rows}×{room.columns}
                                  </span>
                                </div>
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button
                                  size="icon"
                                  variant="outline"
                                  className="h-8 w-8"
                                  onClick={() => handleEditRoom(room)}
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="outline"
                                  className="h-8 w-8"
                                  onClick={() => handleDeleteRoom(room)}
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
              </div>
            )}
          </CardContent>
        </Card>

        <AddRoomDialog open={addDialogOpen} onOpenChange={setAddDialogOpen} onSuccess={fetchRooms} />
      </div>
    </DashboardLayout>
  );
}
