const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth");
const { sendOtp,verifyOtpAndRegister,login,addReferralNumber,getAllOtps,getUserByToken,updateUserByToken } = require("../controllers/authController");

router.post("/send-otp-new", sendOtp);
// router.post("/register", verifyOtpAndRegister);

router.post("/register", verifyOtpAndRegister);

router.post("/login", login);

router.post(
  "/add-referral",
  protect,
  addReferralNumber   // ✅ correct function
);


router.get('/checkOtp-otp', getAllOtps);



router.get("/me", protect, getUserByToken);


router.put("/update/profile", protect, updateUserByToken);


module.exports = router;
