const request = require("supertest");
const express = require("express");
const authRoutes = require("../routes/authRoutes");
const { query } = require("../db");

// Mock the database
jest.mock("../db", () => ({
    query: jest.fn(),
}));

const app = express();
app.use(express.json());
app.use("/api/auth", authRoutes);

describe("Auth API", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it("POST /signup - should create a new user", async () => {
        query.mockResolvedValueOnce({ rows: [] }); // Check existing email
        query.mockResolvedValueOnce({
            rows: [{ id: 1, name: "Test User", email: "test@example.com" }],
        }); // Insert user

        const res = await request(app).post("/api/auth/signup").send({
            name: "Test User",
            email: "test@example.com",
            password: "password123",
        });

        expect(res.statusCode).toBe(200);
        expect(res.body).toHaveProperty("token");
        expect(res.body.user).toHaveProperty("email", "test@example.com");
    });

    it("POST /signup - should fail with invalid email", async () => {
        const res = await request(app).post("/api/auth/signup").send({
            name: "Test User",
            email: "invalid-email",
            password: "password123",
        });

        expect(res.statusCode).toBe(400);
        expect(res.body).toHaveProperty("error");
    });

    it("POST /login - should login successfully", async () => {
        const bcrypt = require("bcrypt");
        const hash = await bcrypt.hash("password123", 10);

        query.mockResolvedValueOnce({
            rows: [{ id: 1, name: "Test User", email: "test@example.com", password_hash: hash }],
        });

        const res = await request(app).post("/api/auth/login").send({
            email: "test@example.com",
            password: "password123",
        });

        expect(res.statusCode).toBe(200);
        expect(res.body).toHaveProperty("token");
    });
});
