const { query } = require("../db");
const { z } = require("zod");

const studentSchema = z.object({
    roll_number: z.string().min(1, "Roll number is required"),
    name: z.string().min(1, "Name is required"),
    department: z.string().min(1, "Department is required"),
    semester: z.union([z.string(), z.number()]).transform((val) => String(val)),
    section: z.string().optional().nullable(),
    email: z.string().email("Invalid email").optional().nullable(),
});

const bulkStudentSchema = z.object({
    students: z.array(studentSchema).min(1, "Students array cannot be empty"),
});

exports.getAllStudents = async (req, res) => {
    try {
        const result = await query("SELECT * FROM students ORDER BY roll_number ASC");
        res.json(result.rows);
    } catch (err) {
        console.error("GET /api/students error:", err && err.stack ? err.stack : err);
        res.status(500).json({ error: "Error fetching students" });
    }
};

exports.createStudent = async (req, res) => {
    try {
        const validation = studentSchema.safeParse(req.body);
        if (!validation.success) {
            return res.status(400).json({ error: validation.error.errors[0].message });
        }

        const { roll_number, name, department, semester, section, email } = validation.data;

        const result = await query(
            `INSERT INTO students (roll_number, name, department, semester, section, email)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
            [roll_number, name, department, semester, section || null, email || null]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error("POST /api/students error:", err && err.stack ? err.stack : err);
        if (err && err.code === "23505")
            return res.status(409).json({ error: "Roll number exists" });
        res.status(500).json({ error: "Error creating student" });
    }
};

exports.bulkCreateStudents = async (req, res) => {
    try {
        const validation = bulkStudentSchema.safeParse(req.body);
        if (!validation.success) {
            return res.status(400).json({ error: validation.error.errors[0].message });
        }

        const { students } = validation.data;

        const chunkSize = 200;
        const insertedRows = [];

        for (let i = 0; i < students.length; i += chunkSize) {
            const chunk = students.slice(i, i + chunkSize);
            const values = [];
            const placeholders = chunk.map((s, idx) => {
                const base = idx * 6;
                values.push(
                    s.roll_number,
                    s.name,
                    s.department,
                    s.semester,
                    s.section || null,
                    s.email || null
                );
                return `($${base + 1},$${base + 2},$${base + 3},$${base + 4},$${base + 5},$${base + 6})`;
            });

            const sql = `
        INSERT INTO students (roll_number, name, department, semester, section, email)
        VALUES ${placeholders.join(",")}
        ON CONFLICT (roll_number) DO NOTHING
        RETURNING *;
      `;
            const result = await query(sql, values);
            insertedRows.push(...result.rows);
        }

        res.status(201).json({ inserted: insertedRows.length, rows: insertedRows });
    } catch (err) {
        console.error("POST /api/students/bulk error:", err && err.stack ? err.stack : err);
        res.status(500).json({ error: "Bulk insert failed", message: err.message });
    }
};

exports.deleteStudent = async (req, res) => {
    try {
        const id = req.params.id;
        const result = await query("DELETE FROM students WHERE id = $1 RETURNING id", [id]);
        if (result.rowCount === 0) return res.status(404).json({ error: "Student not found" });
        res.json({ message: "Student deleted successfully", id });
    } catch (err) {
        console.error("DELETE /api/students/:id error:", err && err.stack ? err.stack : err);
        res.status(500).json({ error: "Error deleting student" });
    }
};
