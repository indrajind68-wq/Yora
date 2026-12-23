const router = require("express").Router();
const {
  createOrder,
  verifyPayment,
} = require("../controllers/walletController");
const { protect } = require("../middleware/auth");

router.post("/create-order", protect, createOrder);
router.post("/verify", protect, verifyPayment);

module.exports = router;
