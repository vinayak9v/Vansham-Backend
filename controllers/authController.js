



const db = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config({ path: "../.env" }); // if .env is in parent folder
// 🔹 Generate referral code like VAN578995
const generateReferralCode = async () => {
  let code, exists = true;

  while (exists) {
    const random = Math.floor(100000 + Math.random() * 900000);
    code = `VAN${random}`;

    const [rows] = await db.query(
      "SELECT id FROM users WHERE my_referral_code = ?",
      [code]
    );

    exists = rows.length > 0;
  }

  return code;
};

// ============================
// 1️⃣ SEND OTP
// ============================
exports.sendOtp = async (req, res) => {
  try {
    const { mobile_number } = req.body;

    if (!mobile_number) {
      return res.status(400).json({ message: "Mobile number required" });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await db.query(
      "INSERT INTO otps (mobile_number, otp, expires_at) VALUES (?, ?, ?)",
      [mobile_number, otp, expiresAt]
    );

    console.log("OTP (DEV):", otp); // integrate SMS later

    return res.json({ message: "OTP sent successfully" });
  } catch (err) {
    console.error("SEND OTP ERROR:", err);
    return res.status(500).json({ message: "OTP send failed" });
  }
};

// ============================
// 2️⃣ VERIFY OTP + REGISTER
// ============================
exports.verifyOtpAndRegister = async (req, res) => {
  try {
    const { name, mobile_number, otp, password } = req.body;

    if (!name || !mobile_number || !otp || !password) {
      return res.status(400).json({
        message: "All fields are required"
      });
    }

    // 🔎 verify OTP
    const [otpRows] = await db.query(
      `SELECT id FROM otps
       WHERE mobile_number = ?
         AND otp = ?
         AND expires_at > NOW()
       ORDER BY id DESC LIMIT 1`,
      [mobile_number, otp]
    );

    if (otpRows.length === 0) {
      return res.status(400).json({
        message: "Invalid or expired OTP"
      });
    }

    // 🔎 check user exists
    const [exist] = await db.query(
      "SELECT id FROM users WHERE mobile_number = ?",
      [mobile_number]
    );

    if (exist.length > 0) {
      return res.status(400).json({
        message: "User already registered"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // 🔑 generate my referral code
    const myReferralCode = await generateReferralCode();

    // 🧾 register user
    const [result] = await db.query(
      `INSERT INTO users 
       (name, mobile_number, password, my_referral_code, referral_status, payment)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        name,
        mobile_number,
        hashedPassword,
        myReferralCode,
        0, // referral_status false
        0
      ]
    );

    // 🗑️ optional: delete OTPs
    await db.query(
      "DELETE FROM otps WHERE mobile_number = ?",
      [mobile_number]
    );

    const token = jwt.sign(
      { userId: result.insertId },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.status(201).json({
      message: "Registration successful",
      token,
      user: {
        id: result.insertId,
        name,
        mobile_number,
        my_referral_code: myReferralCode,
        referral_status: false,
        payment: false
      }
    });

  } catch (err) {
    console.error("VERIFY REGISTER ERROR:", err);
    return res.status(500).json({
      message: "Registration failed"
    });
  }
};


exports.login = async (req, res) => {
  try {
    const { mobile_number, password } = req.body;

    // 1️⃣ Validate
    if (!mobile_number || !password) {
      return res.status(400).json({
        message: "Mobile number and password are required"
      });
    }

    // 2️⃣ Find user
    const [users] = await db.query(
      "SELECT * FROM users WHERE mobile_number = ?",
      [mobile_number]
    );

    if (users.length === 0) {
      return res.status(400).json({
        message: "User not found"
      });
    }

    const user = users[0];

    // 3️⃣ Compare password
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({
        message: "Invalid password"
      });
    }

    // 4️⃣ Generate token
    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    // 5️⃣ Send response
    return res.json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        mobile_number: user.mobile_number,
        my_referral_code: user.my_referral_code,
        referral_status: Boolean(user.referral_status),
        payment: Boolean(user.payment)
      }
    });

  } catch (error) {
    console.error("LOGIN ERROR:", error);
    return res.status(500).json({
      message: "Login failed"
    });
  }
};

exports.getAllOtps = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT 
        id,
        mobile_number,
        otp,
        expires_at,
        created_at
       FROM otps
       ORDER BY id DESC`
    );

    return res.json({
      status: true,
      total: rows.length,
      data: rows
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({
      status: false,
      message: 'Internal server error'
    });
  }
};



// ============================
// ADD REFERRAL NUMBER (POST LOGIN)
// ============================
exports.addReferralNumber = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { referral_number } = req.body;

    if (!referral_number) {
      return res.status(400).json({
        message: "Referral number is required"
      });
    }

    // 1️⃣ Get current user
    const [currentUserRows] = await db.query(
      "SELECT my_referral_code, referral_status FROM users WHERE id = ?",
      [userId]
    );

    if (currentUserRows.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    const currentUser = currentUserRows[0];

    // 2️⃣ Referral already added
    if (currentUser.referral_status === 1) {
      return res.status(400).json({
        message: "Referral already added"
      });
    }

    // 3️⃣ Cannot use own referral code
    if (currentUser.my_referral_code === referral_number) {
      return res.status(400).json({
        message: "You cannot use your own referral code"
      });
    }

    // 4️⃣ Check referral exists
    const [refUser] = await db.query(
      "SELECT id FROM users WHERE my_referral_code = ?",
      [referral_number]
    );

    if (refUser.length === 0) {
      return res.status(400).json({
        message: "Invalid referral code"
      });
    }

    // 5️⃣ Update referral
    await db.query(
      `UPDATE users
       SET referral_number = ?, referral_status = 1
       WHERE id = ?`,
      [referral_number, userId]
    );

    return res.json({
      message: "Referral added successfully",
      referral_status: true
    });

  } catch (error) {
    console.error("ADD REFERRAL ERROR:", error);
    return res.status(500).json({
      message: "Failed to add referral"
    });
  }
};



exports.getUserByToken = async (req, res) => {
  try {
    const userId = req.user.userId; // coming from protect middleware

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: Invalid token",
      });
    }

    const [rows] = await db.query(
      `SELECT 
        id,
        name,
        mobile_number,
        referral_number,
        referral_status,
        my_referral_code,
        payment,
        created_at,
        updated_at
       FROM users
       WHERE id = ?`,
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    console.error("GET USER BY TOKEN ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch user details",
    });
  }
};


exports.updateUserByToken = async (req, res) => {
  try {
    const userId = req.user.userId; // from protect middleware

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: Invalid token",
      });
    }

    const {
      name,
      referral_number,
      referral_status,
    } = req.body || {};

    // 🔒 At least one field required
    if (
      name === undefined &&
      referral_number === undefined &&
      referral_status === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "No fields provided to update",
      });
    }

    // 🔥 Dynamic update fields
    const fields = [];
    const values = [];

    if (name !== undefined) {
      fields.push("name = ?");
      values.push(name);
    }

    if (referral_number !== undefined) {
      fields.push("referral_number = ?");
      values.push(referral_number);
    }

    if (referral_status !== undefined) {
      fields.push("referral_status = ?");
      values.push(referral_status);
    }

    values.push(userId);

    const query = `
      UPDATE users 
      SET ${fields.join(", ")}
      WHERE id = ?
    `;

    await db.query(query, values);

    res.json({
      success: true,
      message: "User updated successfully",
    });
  } catch (error) {
    console.error("UPDATE USER ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update user",
    });
  }
};

