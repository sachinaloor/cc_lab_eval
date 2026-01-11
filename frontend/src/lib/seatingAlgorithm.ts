interface Student {
  id: number;
  roll_number: string;
  name: string;
  department: string;
}

interface Room {
  id: number;
  room_number: string;
  capacity: number;
  rows: number | null;
  columns: number | null;
}

interface Allocation {
  student_id: number;
  room_id: number;
  seat_number: string;
  row_number?: number;
  column_number?: number;
}

export const generateSeatingAllocations = (
  students: Student[],
  rooms: Room[],
  randomize: boolean = true
): Allocation[] => {
  const allocations: Allocation[] = [];

  // Sort students by roll number for consistent allocation
  const sortedStudents = [...students].sort((a, b) =>
    a.roll_number.localeCompare(b.roll_number),
  );

  // Optionally shuffle for random distribution
  const studentsToAllocate = randomize
    ? sortedStudents.sort(() => Math.random() - 0.5)
    : sortedStudents;

  let studentIndex = 0;

  // Allocate students to rooms
  for (const room of rooms) {
    const capacity = room.capacity;
    const hasGrid = room.rows && room.columns;

    for (
      let seat = 0;
      seat < capacity && studentIndex < studentsToAllocate.length;
      seat++
    ) {
      const student = studentsToAllocate[studentIndex];

      const allocation: Allocation = {
        student_id: student.id,
        room_id: room.id,
        seat_number: `${room.room_number}-${String(seat + 1).padStart(2, "0")}`,
      };

      // Add grid position if room has row/column layout
      if (hasGrid && room.rows && room.columns) {
        allocation.row_number = Math.floor(seat / room.columns) + 1;
        allocation.column_number = (seat % room.columns) + 1;
      }

      allocations.push(allocation);
      studentIndex++;
    }

    if (studentIndex >= studentsToAllocate.length) break;
  }

  return allocations;
};
