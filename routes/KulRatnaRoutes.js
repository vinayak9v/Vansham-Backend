const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/auth");
const familyController = require("../controllers/kulratanController");
const upload = require("../middleware/upload");

router.post("/kul-ratna", protect, familyController.addKulRatna);
router.get("/kul-ratna/my", protect, familyController.getKulRatna);

router.post(
  "/kul-ratna-request",
  protect,
  upload.single("photo"),
  familyController.createKulRatnaRequest
);


router.post(
  "/verify-kul-ratna-payment",
  protect,
  familyController.verifyKulRatnaPayment
);

router.get("/members", protect, familyController.getAllMembers);




module.exports = router;