const express = require("express");
const router = express.Router();
const seatingController = require("../controllers/seatingController");

const auth = require("../middleware/authMiddleware");
const admin = require("../middleware/adminMiddleware");

router.post("/generate", auth, admin, seatingController.generateSeating);
router.get("/", auth, seatingController.getSeatingAllocations);
router.post("/", auth, admin, seatingController.createSeatingAllocations);
router.delete("/", auth, admin, seatingController.deleteSeatingAllocations);

module.exports = router;
