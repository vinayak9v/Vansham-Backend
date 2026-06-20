// config/s3.js
const { S3Client } = require("@aws-sdk/client-s3");

const s3 = new S3Client({
  region: "",
  credentials: {
    accessKeyId:"",       // ✅ FIX
    secretAccessKey:"", // ✅ FIX
  },
});

module.exports = s3;