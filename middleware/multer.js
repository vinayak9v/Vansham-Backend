const multer = require("multer");

const storage = multer.memoryStorage(); // <– important for Cloudinary
const upload = multer({ storage });

module.exports = upload;
