const express = require("express");
const router = express.Router();
const roomController = require("../controllers/roomController");

const auth = require("../middleware/authMiddleware");
const admin = require("../middleware/adminMiddleware");

router.get("/", auth, roomController.getAllRooms);
router.post("/", auth, admin, roomController.createRoom);
router.delete("/:id", auth, admin, roomController.deleteRoom);

module.exports = router;
