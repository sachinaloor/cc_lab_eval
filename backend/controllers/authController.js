const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { z } = require("zod");
const { query } = require("../db");
const config = require("../config");

const signupSchema = z.object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Invalid email format"),
    password: z.string().min(6, "Password must be at least 6 characters"),
});

const loginSchema = z.object({
    email: z.string().email("Invalid email format"),
    password: z.string().min(1, "Password is required"),
});

exports.signup = async (req, res) => {
    try {
        const validation = signupSchema.safeParse(req.body);
        if (!validation.success) {
            return res.status(400).json({ error: validation.error.errors[0].message });
        }

        const { name, email, password } = validation.data;

        const existing = await query("SELECT id FROM users WHERE email = $1", [email.toLowerCase()]);
        if (existing.rows.length > 0) return res.status(409).json({ error: "Email already registered" });

        const password_hash = await bcrypt.hash(password, 10);
        const result = await query(
            `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'user') RETURNING id, name, email, role`,
            [name, email.toLowerCase(), password_hash]
        );

        const user = result.rows[0];
        const token = jwt.sign({ userId: user.id, role: user.role }, config.JWT_SECRET, { expiresIn: "7d" });
        res.json({ token, user });
    } catch (err) {
        console.error("Signup error:", err && err.stack ? err.stack : err);
        res.status(500).json({ error: "Server error" });
    }
};

exports.login = async (req, res) => {
    try {
        const validation = loginSchema.safeParse(req.body);
        if (!validation.success) {
            return res.status(400).json({ error: validation.error.errors[0].message });
        }

        const { email, password } = validation.data;

        const result = await query("SELECT * FROM users WHERE email = $1", [email.toLowerCase()]);
        const user = result.rows[0];
        if (!user) return res.status(401).json({ error: "Invalid credentials" });

        const ok = await bcrypt.compare(password, user.password_hash);
        if (!ok) return res.status(401).json({ error: "Invalid credentials" });

        const token = jwt.sign({ userId: user.id, role: user.role }, config.JWT_SECRET, { expiresIn: "7d" });
        res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    } catch (err) {
        console.error("Login error:", err && err.stack ? err.stack : err);
        res.status(500).json({ error: "Server error" });
    }
};

exports.validate = async (req, res) => {
    try {
        const auth = req.headers.authorization;
        if (!auth) return res.status(401).json({ valid: false });

        const token = auth.split(" ")[1];
        let payload;
        try {
            payload = jwt.verify(token, config.JWT_SECRET);
        } catch (e) {
            return res.status(401).json({ valid: false });
        }

        const userRes = await query("SELECT id, name, email, role FROM users WHERE id = $1", [payload.userId]);
        if (userRes.rows.length === 0) return res.status(401).json({ valid: false });

        res.json({ valid: true, user: userRes.rows[0] });
    } catch (err) {
        console.error("Validate error:", err && err.stack ? err.stack : err);
        res.status(500).json({ valid: false });
    }
};
