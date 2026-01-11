const { query } = require("../db");
const { z } = require("zod");

const examSchema = z.object({
    course_code: z.string().min(1, "Course code is required"),
    course_name: z.string().min(1, "Course name is required"),
    exam_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (YYYY-MM-DD)"),
    exam_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, "Invalid time format (HH:MM)"),
    department: z.string().min(1, "Department is required"),
    semester: z.string().or(z.number()).transform(v => String(v)), // Accept number or string, convert to string
    duration_minutes: z.number().int().positive("Duration must be a positive integer"),
});

exports.getAllExams = async (req, res) => {
    try {
        const result = await query("SELECT * FROM exams ORDER BY exam_date ASC, exam_time ASC");
        res.json(result.rows);
    } catch (err) {
        console.error("GET /api/exams error:", err && err.stack ? err.stack : err);
        res.status(500).json({ error: "Error fetching exams" });
    }
};

exports.getExamById = async (req, res) => {
    try {
        const id = req.params.id;
        const result = await query("SELECT * FROM exams WHERE id = $1", [id]);
        if (result.rowCount === 0) return res.status(404).json({ error: "Exam not found" });
        res.json(result.rows[0]);
    } catch (err) {
        console.error("GET /api/exams/:id error:", err && err.stack ? err.stack : err);
        res.status(500).json({ error: "Error fetching exam" });
    }
};

exports.createExam = async (req, res) => {
    try {
        const validation = examSchema.safeParse(req.body);
        if (!validation.success) {
            return res.status(400).json({ error: validation.error.errors[0].message });
        }

        const { course_code, course_name, exam_date, exam_time, department, semester, duration_minutes } =
            validation.data;

        const result = await query(
            `INSERT INTO exams (course_code, course_name, exam_date, exam_time, department, semester, duration_minutes)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
            [course_code, course_name, exam_date, exam_time, department, semester, duration_minutes]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error("POST /api/exams error:", err && err.stack ? err.stack : err);
        res.status(500).json({ error: "Error creating exam" });
    }
};

exports.deleteExam = async (req, res) => {
    try {
        const id = req.params.id;
        const result = await query("DELETE FROM exams WHERE id = $1 RETURNING id", [id]);
        if (result.rowCount === 0) return res.status(404).json({ error: "Exam not found" });
        res.json({ message: "Exam deleted successfully", id });
    } catch (err) {
        console.error("DELETE /api/exams/:id error:", err && err.stack ? err.stack : err);
        res.status(500).json({ error: "Error deleting exam" });
    }
};
