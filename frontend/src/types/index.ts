export interface User {
    id: number;
    username: string;
    role: 'admin' | 'user';
}

export interface Student {
    id: number;
    roll_number: string;
    name: string;
    department: string;
    semester: number;
    section?: string | null;
    email?: string | null;
    created_at?: string;
}

export interface Room {
    id: number;
    room_number: string;
    capacity: number;
    rows: number;
    columns: number;
    building?: string | null;
    created_at?: string;
}

export interface Exam {
    id: number;
    name: string;
    date: string;
    time: string;
    department: string;
    semester: number;
    created_at?: string;
}

export interface Allocation {
    id?: number;
    exam_id: number;
    student_id: number;
    room_id: number;
    seat_number: number;
    seat_row: number;
    seat_col: number;
    students?: Student;
    rooms?: Room;
}

export interface ApiResponse<T> {
    status: 'success' | 'fail' | 'error';
    data?: T;
    message?: string;
    error?: any;
}
