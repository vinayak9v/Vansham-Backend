const db = require("../config/db");
const s3 = require("../config/s3");
const { PutObjectCommand } = require("@aws-sdk/client-s3");
const crypto = require("crypto");
// const { v4: uuidv4 } = require("uuid");
const BUCKET_NAME = "carapprent";
const AWS_REGION = "ap-south-1";

// ===============================
// ADD GALLERY (POST)
// ===============================



exports.addGallery = async (req, res) => {
  try {

    const userId = req.user?.userId;
    const { title, description, purpose } = req.body;

    console.log("BODY:", req.body);
    console.log("FILE:", req.file);

    if (!userId) {
      return res.status(401).json({ message: "User not authenticated" });
    }

    if (!req.file) {
      return res.status(400).json({ message: "Image is required" });
    }

    const [users] = await db.query(
      "SELECT id FROM users WHERE id = ?",
      [userId]
    );

    if (!users.length) {
      return res.status(400).json({ message: "Invalid user" });
    }

    // Generate file name
    const fileExt = req.file.originalname.split(".").pop();
    const fileName = `gallery/${crypto.randomUUID()}.${fileExt}`;

    // Upload to S3
    await s3.send(
      new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: fileName,
        Body: req.file.buffer,
        ContentType: req.file.mimetype,
      })
    );

    const imageUrl = `https://${BUCKET_NAME}.s3.${AWS_REGION}.amazonaws.com/${fileName}`;

    // Save to DB
    await db.query(
      `INSERT INTO gallery (user_id, title, description, photo, purpose)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, title, description, imageUrl, purpose]
    );

    res.json({
      message: "Gallery added successfully",
      imageUrl,
    });

  } catch (error) {
    console.error("ADD GALLERY ERROR:", error);

    res.status(500).json({
      message: "Failed to add gallery",
      error: error.message
    });
  }
};

// ===============================
// GET ALL GALLERY
// ===============================
// GET gallery by logged-in user
exports.getGalleryByUser = async (req, res) => {
  try {
    const userId = req.user.userId;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const [rows] = await db.query(
      `SELECT 
        g.id,
        g.title,
        g.description,
        g.photo,
        g.purpose,
        g.created_at
       FROM gallery g
       WHERE g.user_id = ?
       ORDER BY g.id DESC`,
      [userId]
    );

    res.json({
      total: rows.length,
      data: rows,
    });
  } catch (error) {
    console.error("GET USER GALLERY ERROR:", error);
    res.status(500).json({ message: "Failed to fetch user gallery" });
  }
};


// ===============================
// ADD DOCUMENT (PDF)
// ===============================
exports.addDocument = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { title, description } = req.body;

    if (!userId) {
      return res.status(401).json({ message: "User not authenticated" });
    }

    if (!req.file) {
      return res.status(400).json({ message: "PDF file is required" });
    }

    // Allow only PDF
    if (req.file.mimetype !== "application/pdf") {
      return res.status(400).json({ message: "Only PDF files allowed" });
    }

    const [users] = await db.query(
      "SELECT id FROM users WHERE id = ?",
      [userId]
    );

    if (users.length === 0) {
      return res.status(400).json({
        message: "Invalid user. Please login again."
      });
    }

    const fileName = `documents/${crypto.randomUUID()}.pdf`;

    await s3.send(
      new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: fileName,
        Body: req.file.buffer,
        ContentType: req.file.mimetype,
      })
    );

    const fileUrl = `https://${BUCKET_NAME}.s3.${AWS_REGION}.amazonaws.com/${fileName}`;

    await db.query(
      `INSERT INTO documents (user_id, title, description, file_url)
       VALUES (?, ?, ?, ?)`,
      [userId, title, description, fileUrl]
    );

    res.json({
      message: "Document uploaded successfully",
      fileUrl,
    });

  } catch (error) {
    console.error("ADD DOCUMENT ERROR:", error);
    res.status(500).json({ message: "Failed to upload document" });
  }
};

// ===============================
// GET DOCUMENTS BY USER
// ===============================
exports.getDocumentsByUser = async (req, res) => {
  try {
    const userId = req.user.userId;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const [rows] = await db.query(
      `SELECT 
        id,
        title,
        description,
        file_url,
        created_at
       FROM documents
       WHERE user_id = ?
       ORDER BY id DESC`,
      [userId]
    );

    res.json({
      total: rows.length,
      data: rows
    });

  } catch (error) {
    console.error("GET DOCUMENT ERROR:", error);
    res.status(500).json({ message: "Failed to fetch documents" });
  }
};