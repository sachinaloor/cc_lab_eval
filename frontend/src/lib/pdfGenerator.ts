import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface RoomAllocation {
  room_number: string;
  building?: string;
  students: Array<{
    roll_number: string;
    name: string;
    department: string;
    seat_number: string;
  }>;
}

interface StudentAllocation {
  roll_number: string;
  name: string;
  department: string;
  room_number: string;
  seat_number: string;
}

interface ExamInfo {
  course_name: string;
  exam_date: string;
  exam_time: string;
}

export const generateRoomWisePDF = (rooms: RoomAllocation[], examInfo: ExamInfo) => {
  const doc = new jsPDF();
  
  doc.setFontSize(18);
  doc.text("Exam Seating Allocation - Room Wise", 14, 20);
  
  doc.setFontSize(12);
  doc.text(`Course: ${examInfo.course_name}`, 14, 30);
  doc.text(`Date: ${examInfo.exam_date} | Time: ${examInfo.exam_time}`, 14, 37);
  
  let yPos = 45;
  
  rooms.forEach((room, index) => {
    if (index > 0) {
      doc.addPage();
      yPos = 20;
    }
    
    doc.setFontSize(14);
    doc.text(`Room: ${room.room_number} ${room.building ? `(${room.building})` : ""}`, 14, yPos);
    doc.setFontSize(10);
    doc.text(`Total Students: ${room.students.length}`, 14, yPos + 7);
    
    autoTable(doc, {
      startY: yPos + 12,
      head: [["Seat No.", "Roll Number", "Name", "Department"]],
      body: room.students.map((s) => [
        s.seat_number,
        s.roll_number,
        s.name,
        s.department,
      ]),
      theme: "grid",
      headStyles: { fillColor: [99, 102, 241] },
    });
  });
  
  return doc;
};

export const generateStudentWisePDF = (students: StudentAllocation[], examInfo: ExamInfo) => {
  const doc = new jsPDF();
  
  doc.setFontSize(18);
  doc.text("Exam Seating Allocation - Student Wise", 14, 20);
  
  doc.setFontSize(12);
  doc.text(`Course: ${examInfo.course_name}`, 14, 30);
  doc.text(`Date: ${examInfo.exam_date} | Time: ${examInfo.exam_time}`, 14, 37);
  
  autoTable(doc, {
    startY: 45,
    head: [["Roll Number", "Name", "Department", "Room", "Seat No."]],
    body: students.map((s) => [
      s.roll_number,
      s.name,
      s.department,
      s.room_number,
      s.seat_number,
    ]),
    theme: "grid",
    headStyles: { fillColor: [99, 102, 241] },
  });
  
  return doc;
};
