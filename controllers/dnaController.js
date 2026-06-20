const db = require("../config/db");
const razorpay = require("../config/razorpay");
const crypto = require("crypto");


// ===========================
// CREATE DNA TEST ORDER
// ===========================

exports.createDnaTestOrder = async (req, res) => {
  try {

    const userId = req.user.userId;

    const { full_name, phone, address } = req.body;

    const amount = 4999;

    const [result] = await db.query(
      `INSERT INTO dna_tests 
       (user_id, full_name, phone, address, amount)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, full_name, phone, address, amount]
    );

    const order = await razorpay.orders.create({
      amount: amount * 100,
      currency: "INR",
      receipt: "dna_test_" + result.insertId
    });

    res.json({
      order_id: order.id,
      amount: order.amount,
      test_id: result.insertId
    });

  } catch (error) {
    console.error("CREATE ORDER ERROR:", error);
    res.status(500).json({ message: "Failed to create DNA test order" });
  }
};


// ===========================
// VERIFY PAYMENT
// ===========================

exports.verifyPayment = async (req, res) => {
  try {

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      test_id
    } = req.body;

    const body = razorpay_order_id + "|" + razorpay_payment_id;

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({
        message: "Payment verification failed"
      });
    }

    await db.query(
      `UPDATE dna_tests
       SET payment_status='PAID',
           payment_id=?,
           test_status='CONFIRMED'
       WHERE id=?`,
      [razorpay_payment_id, test_id]
    );

    res.json({
      message: "DNA Test Payment Successful"
    });

  } catch (error) {
    console.error("VERIFY PAYMENT ERROR:", error);
    res.status(500).json({ message: "Payment verification failed" });
  }
};


// ===========================
// GET MY DNA TESTS
// ===========================

exports.getMyDnaTests = async (req, res) => {
  try {

    const userId = req.user.userId;

    const [rows] = await db.query(
      `SELECT * FROM dna_tests 
       WHERE user_id=?
       ORDER BY id DESC`,
      [userId]
    );

    res.json({
      total: rows.length,
      data: rows
    });

  } catch (error) {
    console.error("FETCH DNA TEST ERROR:", error);
    res.status(500).json({
      message: "Failed to fetch tests"
    });
  }
};