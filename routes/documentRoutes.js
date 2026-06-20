const express = require("express");
const router = express.Router();
const galleryController = require("../controllers/galleryController");
// const documentController = require("../controllers/documentController");

const upload = require("../middleware/upload");
const { protect } = require("../middleware/auth");


router.post(
  "/document",
  protect,
  upload.single("file"),
  galleryController.addDocument
);

// GET → Logged-in user documents
router.get(
  "/documents/my",
  protect,
  galleryController.getDocumentsByUser
);

module.exports = router;