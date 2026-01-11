const request = require("supertest");
const express = require("express");
const studentRoutes = require("../routes/studentRoutes");
const { query } = require("../db");

jest.mock("../db", () => ({
    query: jest.fn(),
}));

const app = express();
app.use(express.json());
app.use("/api/students", studentRoutes);

describe("Student API", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it("GET / - should return all students", async () => {
        const mockStudents = [
            { id: 1, name: "Student 1", roll_number: "101" },
            { id: 2, name: "Student 2", roll_number: "102" },
        ];
        query.mockResolvedValueOnce({ rows: mockStudents });

        const res = await request(app).get("/api/students");

        expect(res.statusCode).toBe(200);
        expect(res.body).toEqual(mockStudents);
    });

    it("POST / - should create a student", async () => {
        const newStudent = {
            roll_number: "103",
            name: "Student 3",
            department: "CSE",
            semester: 4,
        };
        query.mockResolvedValueOnce({ rows: [{ id: 3, ...newStudent }] });

        const res = await request(app).post("/api/students").send(newStudent);

        expect(res.statusCode).toBe(201);
        expect(res.body).toHaveProperty("id");
        expect(res.body.roll_number).toBe("103");
    });
});
