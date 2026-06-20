// routes/adminRoutes.js

const express = require("express");
const router = express.Router();
const adminController = require("../../controllers/admin/adminController");

router.post("/login/admin", adminController.adminLogin);

module.exports = router;