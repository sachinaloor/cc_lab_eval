const express = require("express");
const router = express.Router();
const studentController = require("../controllers/studentController");

const auth = require("../middleware/authMiddleware");
const admin = require("../middleware/adminMiddleware");

router.get("/", auth, studentController.getAllStudents);
router.post("/", auth, admin, studentController.createStudent);
router.post("/bulk", auth, admin, studentController.bulkCreateStudents);
router.delete("/:id", auth, admin, studentController.deleteStudent);

module.exports = router;
