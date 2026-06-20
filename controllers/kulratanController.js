const db = require("../config/db");
const crypto = require("crypto");
const razorpay = require("../config/razorpay");
exports.addKulRatna = async (req, res) => {
  try {

    const userId = req.user.userId;
    const { member_id, title, description } = req.body;

    const [trees] = await db.query(
      "SELECT id FROM family_trees WHERE user_id = ? LIMIT 1",
      [userId]
    );

    if (trees.length === 0) {
      return res.status(404).json({ message: "Tree not found" });
    }

    const tree_id = trees[0].id;

    const [result] = await db.query(
      `INSERT INTO kul_ratna (tree_id, member_id, title, description)
       VALUES (?, ?, ?, ?)`,
      [tree_id, member_id, title, description]
    );

    res.json({
      message: "Kul Ratna added",
      id: result.insertId
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to add Kul Ratna" });
  }
};

exports.getKulRatna = async (req, res) => {

  const userId = req.user.userId;

  const [trees] = await db.query(
    "SELECT id FROM family_trees WHERE user_id = ? LIMIT 1",
    [userId]
  );

  const tree_id = trees[0].id;

  const [rows] = await db.query(
    `SELECT k.*, f.full_name
     FROM kul_ratna k
     JOIN family_members f ON k.member_id = f.id
     WHERE k.tree_id = ?`,
    [tree_id]
  );

  res.json(rows);
};



exports.getAllMembers = async (req, res) => {
  try {

    const userId = req.user.userId;

    if (!userId) {
      return res.status(401).json({
        message: "User not authenticated"
      });
    }

    // 1️⃣ Get tree_id
    const [trees] = await db.query(
      "SELECT id FROM family_trees WHERE user_id = ? LIMIT 1",
      [userId]
    );

    if (trees.length === 0) {
      return res.status(404).json({
        message: "Family tree not found"
      });
    }

    const tree_id = trees[0].id;

    // 2️⃣ Get all member names
    const [members] = await db.query(
      "SELECT id, full_name FROM family_members WHERE tree_id = ?",
      [tree_id]
    );

    res.json({
      members
    });

  } catch (err) {
    console.error("GET MEMBERS ERROR:", err);
    res.status(500).json({
      message: "Failed to fetch members"
    });
  }
};


exports.createKulRatnaRequest = async (req, res) => {
  try {

    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        message: "User not authenticated"
      });
    }

    const { member_id, title, bio } = req.body || {};

    if (!member_id || !title || !bio) {
      return res.status(400).json({
        message: "member_id, title and bio are required"
      });
    }

    const amount = 999;

    const photo = req.file ? req.file.location : null;

    // 1️⃣ Get tree_id from family_trees
    const [trees] = await db.query(
      "SELECT id FROM family_trees WHERE user_id = ? LIMIT 1",
      [userId]
    );

    if (!trees.length) {
      return res.status(400).json({
        message: "Family tree not found for this user"
      });
    }

    const tree_id = trees[0].id;

    // 2️⃣ Insert request
    const [result] = await db.query(
      `INSERT INTO kul_ratna_requests
       (tree_id, member_id, title, bio, photo, amount, payment_status)
       VALUES (?, ?, ?, ?, ?, ?, 'PENDING')`,
      [tree_id, member_id, title, bio, photo, amount]
    );

    const requestId = result.insertId;

    // 3️⃣ Create Razorpay order
    const order = await razorpay.orders.create({
      amount: amount * 100,
      currency: "INR",
      receipt: `kul_ratna_${requestId}`
    });

    res.json({
      success: true,
      message: "Kul Ratna request created",
      request_id: requestId,
      order_id: order.id,
      amount: amount
    });

  } catch (error) {

    console.error("CREATE KUL RATNA ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create request",
      error: error.message
    });

  }
};

exports.verifyKulRatnaPayment = async (req, res) => {
  try {

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      request_id
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !request_id) {
      return res.status(400).json({
        message: "Missing required payment details"
      });
    }

    const body = razorpay_order_id + "|" + razorpay_payment_id;

    const expectedSignature = crypto
      .createHmac("sha256", "kTsQ1AIKSUe6pKiWkWUCBCAg")
      .update(body)
      .digest("hex");

    // Verify signature
    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: "Payment verification failed"
      });
    }

    // Update payment status in DB
    await db.query(
      `UPDATE kul_ratna_requests
       SET payment_status='PAID',
           payment_id=?,
           updated_at=NOW()
       WHERE id=?`,
      [razorpay_payment_id, request_id]
    );

    res.json({
      success: true,
      message: "Payment successful. Waiting for admin approval"
    });

  } catch (error) {

    console.error("VERIFY PAYMENT ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Payment verification failed",
      error: error.message
    });

  }
};

exports.approveKulRatna = async (req, res) => {

  const { request_id } = req.body;

  const [rows] = await db.query(
    "SELECT * FROM kul_ratna_requests WHERE id=?",
    [request_id]
  );

  const reqData = rows[0];

  await db.query(
    `INSERT INTO kul_ratna
     (tree_id, member_id, title, description)
     VALUES (?, ?, ?, ?)`,
    [
      reqData.tree_id,
      reqData.member_id,
      reqData.title,
      reqData.bio
    ]
  );

  await db.query(
    "UPDATE kul_ratna_requests SET status='APPROVED' WHERE id=?",
    [request_id]
  );

  res.json({
    message: "Kul Ratna approved"
  });

};