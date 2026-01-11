const jwt = require("jsonwebtoken");
const config = require("../config");
const { query } = require("../db");

module.exports = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
        return res.status(401).json({ error: "No token provided" });
    }

    const token = authHeader.split(" ")[1];
    try {
        const decoded = jwt.verify(token, config.JWT_SECRET);
        req.userId = decoded.userId;

        // Fetch latest role from DB to handle immediate role changes
        const result = await query("SELECT role FROM users WHERE id = $1", [decoded.userId]);
        if (result.rows.length === 0) {
            return res.status(401).json({ error: "User not found" });
        }

        req.userRole = result.rows[0].role;
        next();
    } catch (err) {
        console.error("Auth middleware error:", err);
        return res.status(401).json({ error: "Invalid token" });
    }
};
