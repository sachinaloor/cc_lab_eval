const { query } = require("../db");
const { z } = require("zod");

const roomSchema = z.object({
    room_number: z.string().min(1, "Room number is required"),
    building: z.string().optional().nullable(),
    floor: z.string().optional().nullable(),
    capacity: z.number().int().positive("Capacity must be a positive integer"),
    rows: z.number().int().positive().optional().nullable(),
    columns: z.number().int().positive().optional().nullable(),
});

exports.getAllRooms = async (req, res) => {
    try {
        const result = await query("SELECT * FROM rooms ORDER BY room_number ASC");
        res.json(result.rows);
    } catch (err) {
        console.error("GET /api/rooms error:", err && err.stack ? err.stack : err);
        res.status(500).json({ error: "Error fetching rooms" });
    }
};

exports.createRoom = async (req, res) => {
    try {
        const validation = roomSchema.safeParse(req.body);
        if (!validation.success) {
            return res.status(400).json({ error: validation.error.errors[0].message });
        }

        const { room_number, building, floor, capacity, rows, columns } = validation.data;

        const result = await query(
            `INSERT INTO rooms (room_number, building, floor, capacity, rows, columns)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
            [room_number, building || null, floor || null, capacity, rows || null, columns || null]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error("POST /api/rooms error:", err && err.stack ? err.stack : err);
        if (err && err.code === "23505")
            return res.status(409).json({ error: "Room number exists" });
        res.status(500).json({ error: "Error creating room" });
    }
};

exports.deleteRoom = async (req, res) => {
    try {
        const id = req.params.id;
        const result = await query("DELETE FROM rooms WHERE id = $1 RETURNING id", [id]);
        if (result.rowCount === 0) return res.status(404).json({ error: "Room not found" });
        res.json({ message: "Room deleted successfully", id });
    } catch (err) {
        console.error("DELETE /api/rooms/:id error:", err && err.stack ? err.stack : err);
        res.status(500).json({ error: "Error deleting room" });
    }
};
