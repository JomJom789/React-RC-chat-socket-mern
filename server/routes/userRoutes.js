const express = require("express");

const {
  registerUser,
  authUser,
  allUsers,
} = require("../controllers/userControllers");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// it needs to process protect middlewere before allUser to verify if you are authenticated
router.route("/").get(protect, allUsers);
router.route("/").post(registerUser);

router.post("/login", authUser);

module.exports = router;
