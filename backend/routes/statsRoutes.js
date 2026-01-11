const express = require("express");
const router = express.Router();
const statsController = require("../controllers/statsController");

router.get("/stats", statsController.getStats);
router.get("/reports/room-wise", statsController.getRoomWiseReport);
router.get("/reports/student-wise", statsController.getStudentWiseReport);

module.exports = router;
