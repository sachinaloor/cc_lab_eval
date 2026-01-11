const express = require("express");
const router = express.Router();
const examController = require("../controllers/examController");

const auth = require("../middleware/authMiddleware");
const admin = require("../middleware/adminMiddleware");

router.get("/", auth, examController.getAllExams);
router.get("/:id", auth, examController.getExamById);
router.post("/", auth, admin, examController.createExam);
router.delete("/:id", auth, admin, examController.deleteExam);

module.exports = router;
