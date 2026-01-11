const { query } = require("../db");
const AppError = require("../utils/AppError");
const logger = require("../utils/logger");

exports.getStats = async (req, res, next) => {
    try {
        const [students, rooms, exams, allocations] = await Promise.all([
            query("SELECT COUNT(*) FROM students"),
            query("SELECT COUNT(*) FROM rooms"),
            query("SELECT COUNT(*) FROM exams"),
            query("SELECT COUNT(*) FROM seat_allocations"),
        ]);

        res.set('Cache-Control', 'no-store');
        res.json({
            totalStudents: Number(students.rows[0].count || 0),
            totalRooms: Number(rooms.rows[0].count || 0),
            totalExams: Number(exams.rows[0].count || 0),
            totalAllocations: Number(allocations.rows[0].count || 0),
        });
    } catch (err) {
        next(err);
    }
};

exports.getRoomWiseReport = async (req, res, next) => {
    const examId = req.query.examId;
    if (!examId) return next(new AppError("examId required", 400));
    try {
        const result = await query(
            `SELECT r.room_number, sa.seat_number, sa.seat_row, sa.seat_col, s.roll_number, s.name
       FROM seat_allocations sa
       JOIN rooms r ON sa.room_id = r.id
       JOIN students s ON sa.student_id = s.id
       WHERE sa.exam_id = $1
       ORDER BY r.room_number, sa.seat_number`,
            [examId]
        );
        res.json(result.rows);
    } catch (err) {
        next(err);
    }
};

exports.getStudentWiseReport = async (req, res, next) => {
    const examId = req.query.examId;
    if (!examId) return next(new AppError("examId required", 400));
    try {
        const result = await query(
            `SELECT s.roll_number, s.name, r.room_number, sa.seat_number, sa.seat_row, sa.seat_col
       FROM seat_allocations sa
       JOIN students s ON sa.student_id = s.id
       JOIN rooms r ON sa.room_id = r.id
       WHERE sa.exam_id = $1
       ORDER BY s.roll_number`,
            [examId]
        );
        res.json(result.rows);
    } catch (err) {
        next(err);
    }
};
