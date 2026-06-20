const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/auth");
const familyController = require("../controllers/familyController");

router.post("/treee", protect, familyController.createTree);
router.post("/member/root", protect, familyController.addRootMember);
router.post("/member/child", protect, familyController.addChildMember);
router.post("/member/spouse", protect, familyController.addSpouse);

router.get("/trees", protect, familyController.getTreesByUser);
router.get("/tree", protect, familyController.getFullTree);

module.exports = router;