const express = require("express");
const router = express.Router();
const galleryController = require("../controllers/galleryController");
// const documentController = require("../controllers/documentController");

const upload = require("../middleware/upload");
const { protect } = require("../middleware/auth");

// ===============================
// GALLERY ROUTES
// ===============================

// POST → Add gallery (image upload)
router.post(
  "/gallery",
  protect,
  upload.single("photo"),
  galleryController.addGallery
);

// GET → Logged-in user gallery
router.get(
  "/gallery/my",
  protect,
  galleryController.getGalleryByUser
);


// ===============================
// DOCUMENT ROUTES
// ===============================

// POST → Upload document (PDF)
// router.post(
//   "/documents",
//   protect,
//   upload.single("pdf"),
//   galleryController.addDocument
// );

// GET → Logged-in user documents
// router.get(
//   "/documents/my",
//   protect,
//   galleryController.getDocumentsByUser
// );

module.exports = router;