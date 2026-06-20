const express = require("express");
const router = express.Router();
const paymentController = require("../controllers/paymentController");
const { protect } = require("../middleware/auth");

router.post("/create-order", protect, paymentController.createOrder);
router.post("/verify-payment", protect, paymentController.verifyPayment);



// dna



// Create DNA booking
router.post(
 "/dna/create-order",
 protect,
 paymentController.createDNAOrder
);


// Verify payment
router.post(
 "/dna/payment/verify",
 protect,
 paymentController.verifyPaymentdna
);


router.post("/dna/admin/upload-report", paymentController.uploadReport);
module.exports = router;
