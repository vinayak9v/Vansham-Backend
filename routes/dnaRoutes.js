const express = require("express");
const router = express.Router();

const dnaController = require("../controllers/dnaController");

const { protect } = require("../middleware/auth");


// create order
router.post("/dna-test/order", protect, dnaController.createDnaTestOrder);

// verify payment
router.post("/dna-test/verify", protect, dnaController.verifyPayment);

// get my tests
router.get("/dna-test/my", protect, dnaController.getMyDnaTests);

module.exports = router;