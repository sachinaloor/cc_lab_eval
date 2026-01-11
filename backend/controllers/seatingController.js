const { query } = require("../db");
const AppError = require("../utils/AppError");
const logger = require("../utils/logger");

function safeParseInt(v, fallback = null) {
    const n = Number(v);
    return Number.isInteger(n) ? n : fallback;
}

exports.generateSeating = async (req, res, next) => {
    try {
        const { examId, strategy, sparse } = req.body;
        if (!examId) return next(new AppError("examId is required", 400));

        const examRes = await query("SELECT * FROM exams WHERE id = $1", [examId]);
        if (examRes.rowCount === 0) return next(new AppError("Exam not found", 404));
        const exam = examRes.rows[0];

        const studentsRes = await query(
            `SELECT * FROM students WHERE department = $1 AND semester = $2 ORDER BY roll_number ASC`,
            [exam.department, exam.semester]
        );
        let students = studentsRes.rows;
        if (students.length === 0)
            return next(new AppError("No students found for this exam", 400));

        // 1. Randomized Seating Strategy
        if (strategy === 'random') {
            for (let i = students.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [students[i], students[j]] = [students[j], students[i]];
            }
        }

        const roomsRes = await query("SELECT * FROM rooms ORDER BY room_number ASC");
        const rooms = roomsRes.rows;
        if (rooms.length === 0) return next(new AppError("No rooms configured", 400));

        // delete existing allocations for exam
        await query("DELETE FROM seat_allocations WHERE exam_id = $1", [examId]);

        const allocations = [];
        let studentIndex = 0;
        const step = sparse ? 2 : 1; // 2. Sparse Filling Logic

        for (const room of rooms) {
            if (studentIndex >= students.length) break;
            const capacity = Number(room.capacity) || 0;
            const cols = Number(room.columns) || capacity || 1;

            for (let seat = 1; seat <= capacity && studentIndex < students.length; seat += step) {
                const student = students[studentIndex];
                const seatIndex = seat - 1;
                const seatRow = Math.floor(seatIndex / cols) + 1;
                const seatCol = (seatIndex % cols) + 1;

                allocations.push({
                    exam_id: examId,
                    student_id: student.id,
                    room_id: room.id,
                    seat_number: seat,
                    seat_row: seatRow,
                    seat_col: seatCol,
                });

                studentIndex++;
            }
        }

        if (studentIndex < students.length) {
            return res.status(400).json({
                status: 'fail',
                error: "Not enough room capacity",
                allocated: studentIndex,
                total: students.length
            });
        }

        // batch insertion to avoid massive single query
        if (allocations.length > 0) {
            const chunkSize = 500; // adjust as needed
            for (let i = 0; i < allocations.length; i += chunkSize) {
                const chunk = allocations.slice(i, i + chunkSize);
                const values = [];
                const placeholders = chunk.map((a, idx) => {
                    const base = idx * 6;
                    values.push(a.exam_id, a.student_id, a.room_id, a.seat_number, a.seat_row, a.seat_col);
                    return `($${base + 1},$${base + 2},$${base + 3},$${base + 4},$${base + 5},$${base + 6})`;
                });
                const sql = `INSERT INTO seat_allocations (exam_id, student_id, room_id, seat_number, seat_row, seat_col) VALUES ${placeholders.join(
                    ","
                )}`;
                await query(sql, values);
            }
        }

        res.json({ status: 'success', message: "Seating generated", totalAllocated: allocations.length });
    } catch (err) {
        next(err);
    }
};

exports.getSeatingAllocations = async (req, res, next) => {
    try {
        const { exam_id, limit, include, order } = req.query;
        const includes = String(include || "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);

        let select = `sa.*`;
        let joins = ``;

        if (includes.includes("students")) {
            select += `, json_build_object('id', s.id, 'roll_number', s.roll_number, 'name', s.name, 'department', s.department) as students`;
            joins += ` LEFT JOIN students s ON s.id = sa.student_id`;
        }
        if (includes.includes("rooms")) {
            select += `, json_build_object('id', r.id, 'room_number', r.room_number, 'building', r.building, 'capacity', r.capacity, 'rows', r.rows, 'columns', r.columns) as rooms`;
            joins += ` LEFT JOIN rooms r ON r.id = sa.room_id`;
        }

        let sql = `SELECT ${select} FROM seat_allocations sa ${joins}`;
        const params = [];
        if (exam_id) {
            params.push(exam_id);
            sql += ` WHERE sa.exam_id = $${params.length}`;
        }

        const allowedOrderCols = new Set(["sa.room_id", "sa.seat_number", "s.roll_number", "r.room_number"]);
        if (order && allowedOrderCols.has(String(order))) {
            sql += ` ORDER BY ${String(order)}`;
        } else {
            sql += ` ORDER BY sa.room_id, sa.seat_number`;
        }

        if (limit) {
            const n = safeParseInt(limit);
            if (!n || n <= 0) return next(new AppError("invalid limit", 400));
            sql += ` LIMIT ${n}`;
        }

        logger.debug(`Executing SQL: ${sql} params: ${params}`);
        const result = await query(sql, params);

        const rows = result.rows.map((r) => {
            const out = { ...r };
            if (out.students && typeof out.students === "string") {
                try {
                    out.students = JSON.parse(out.students);
                } catch (e) { }
            }
            if (out.rooms && typeof out.rooms === "string") {
                try {
                    out.rooms = JSON.parse(out.rooms);
                } catch (e) { }
            }
            return out;
        });

        res.json(rows);
    } catch (err) {
        next(err);
    }
};

exports.createSeatingAllocations = async (req, res, next) => {
    try {
        const { allocations } = req.body;
        if (!Array.isArray(allocations) || allocations.length === 0)
            return next(new AppError("allocations array required", 400));

        const chunkSize = 500;
        const inserted = [];

        for (let i = 0; i < allocations.length; i += chunkSize) {
            const chunk = allocations.slice(i, i + chunkSize);
            const values = [];
            const placeholders = chunk.map((a, idx) => {
                const base = idx * 6;
                if (
                    typeof a.exam_id === "undefined" ||
                    typeof a.student_id === "undefined" ||
                    typeof a.room_id === "undefined" ||
                    typeof a.seat_number === "undefined"
                ) {
                    throw new Error("each allocation must include exam_id, student_id, room_id, seat_number");
                }
                values.push(a.exam_id, a.student_id, a.room_id, a.seat_number, a.seat_row ?? null, a.seat_col ?? null);
                return `($${base + 1},$${base + 2},$${base + 3},$${base + 4},$${base + 5},$${base + 6})`;
            });

            const sql = `INSERT INTO seat_allocations (exam_id, student_id, room_id, seat_number, seat_row, seat_col) VALUES ${placeholders.join(
                ","
            )} RETURNING *`;
            logger.debug(`Executing INSERT chunk, rows: ${chunk.length}`);
            const result = await query(sql, values);
            inserted.push(...result.rows);
        }

        res.status(201).json({ inserted: inserted.length, rows: inserted });
    } catch (err) {
        next(err);
    }
};

exports.deleteSeatingAllocations = async (req, res, next) => {
    try {
        const { exam_id } = req.query;
        if (!exam_id) return next(new AppError("exam_id query required", 400));
        const result = await query("DELETE FROM seat_allocations WHERE exam_id = $1", [exam_id]);
        res.json({ deleted: result.rowCount });
    } catch (err) {
        next(err);
    }
};
