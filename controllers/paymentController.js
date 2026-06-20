const Razorpay = require("razorpay");
const crypto = require("crypto");
const db = require("../config/db");
require("dotenv").config({ path: "../.env" }); // if .env is in parent folder
const razorpay = new Razorpay({
  key_id:"rzp_test_SP9jN7EU7xYk0r",
  key_secret:"kTsQ1AIKSUe6pKiWkWUCBCAg"
});

// ============================
// CREATE ORDER
// ============================
exports.createOrder = async (req, res) => {
  try {
    const { amount } = req.body; // amount from frontend

    if (!amount || amount <= 0) {
      return res.status(400).json({
        message: "Valid amount is required"
      });
    }

    const order = await razorpay.orders.create({
      amount: amount * 100, // convert ₹ to paise
      currency: "INR",
      receipt: `receipt_${Date.now()}`
    });

    return res.json(order);
  } catch (error) {
    console.error("CREATE ORDER ERROR:", error);
    return res.status(500).json({
      message: "Order creation failed",
      error: error.error?.description || error.message
    });
  }
};
// ============================
// VERIFY PAYMENT & UPDATE USER
// ============================
exports.verifyPayment = async (req, res) => {
  try {
    const userId = req.user.userId;
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    } = req.body;

    const body = razorpay_order_id + "|" + razorpay_payment_id;

    const expectedSignature = crypto
      .createHmac("sha256", "uJO8pEBS6zv0xPeO5TYBcsOB")
      .update(body)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ message: "Invalid payment signature" });
    }

    // ✅ PAYMENT SUCCESS → UPDATE USER
    await db.query(
      "UPDATE users SET payment = 1 WHERE id = ?",
      [userId]
    );

    res.json({
      message: "Payment successful",
      payment: true
    });
  } catch (error) {
    console.error("VERIFY PAYMENT ERROR:", error);
    res.status(500).json({ message: "Payment verification failed" });
  }
};




// dna?
 
exports.createDNAOrder = async (req, res) => {
 try {

  const user_id = req.user?.id || null;

  let {
   name,
   mobile,
   email,
   address,
   city,
   zip,
   dna_level,
   collection_method
  } = req.body;

  name = name || null;
  mobile = mobile || null;
  email = email || null;
  address = address || null;
  city = city || null;
  zip = zip || null;
  dna_level = dna_level || null;
  collection_method = collection_method || "home";

  let amount = 0;

  if (dna_level === "basic") amount = 2999;
  else if (dna_level === "advanced") amount = 4999;
  else if (dna_level === "complete") amount = 7999;

  const razorpayOrder = await razorpay.orders.create({
   amount: amount * 100,
   currency: "INR",
   receipt: "dna_" + Date.now()
  });

  const [result] = await db.execute(
   `INSERT INTO dna_orders
   (user_id,name,mobile,email,address,city,zip,dna_level,collection_method,razorpay_order_id,payment_status)
   VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
   [
    user_id,
    name,
    mobile,
    email,
    address,
    city,
    zip,
    dna_level,
    collection_method,
    razorpayOrder.id,
    "pending"
   ]
  );

  res.json({
   success: true,
   order_id: result.insertId,
   razorpay_order_id: razorpayOrder.id
  });

 } catch (error) {

  console.error(error);

  res.status(500).json({
   success:false,
   error: error.message
  });

 }
};

exports.verifyPaymentdna = async (req, res) => {
 try {

  const {
   razorpay_order_id,
   razorpay_payment_id,
   razorpay_signature
  } = req.body;

  // check required fields
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
   return res.status(400).json({
    success: false,
    message: "Missing payment parameters"
   });
  }

  const body = razorpay_order_id + "|" + razorpay_payment_id;

  const expectedSignature = crypto
   .createHmac("sha256","kTsQ1AIKSUe6pKiWkWUCBCAg")
   .update(body)
   .digest("hex");

  if (expectedSignature !== razorpay_signature) {
   return res.status(400).json({
    success: false,
    message: "Invalid signature"
   });
  }

  // check order exists
  const [order] = await db.execute(
   "SELECT id FROM dna_orders WHERE razorpay_order_id=?",
   [razorpay_order_id]
  );

  if (order.length === 0) {
   return res.status(404).json({
    success:false,
    message:"Order not found"
   });
  }

  await db.execute(
   `UPDATE dna_orders 
    SET payment_status='paid',
        order_status='payment_done',
        razorpay_payment_id=?
    WHERE razorpay_order_id=?`,
   [razorpay_payment_id, razorpay_order_id]
  );

  res.json({
   success: true,
   message: "Payment verified successfully"
  });

 } catch (error) {

  console.error(error);

  res.status(500).json({
   success:false,
   error: error.message
  });

 }
};



// admin side 



exports.uploadReport = async (req,res)=>{

 const { order_id } = req.body;

 const pdf = req.file.path;

 await db.execute(
  "UPDATE dna_orders SET report_pdf=?,order_status='report_ready' WHERE id=?",
  [pdf,order_id]
 );

 res.json({
  success:true,
  message:"Report uploaded"
 });

};
