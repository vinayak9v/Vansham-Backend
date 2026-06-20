// middleware/auth.js
const jwt = require("jsonwebtoken");

const JWT_SECRET = "my_super_secret_key_123"; // 🔒 use process.env.JWT_SECRET in production

exports.protect = (req, res, next) => {
  const authHeader = req.headers.authorization;

  // Check if header exists and starts with Bearer
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Unauthorized: No token provided" });
  }

  const token = authHeader.split(" ")[1];

  try {
    // Verify token with the same secret used in jwt.sign()
    const decoded = jwt.verify(token, JWT_SECRET);

    // Attach decoded payload to request
    req.user = decoded; // e.g. { id, role }

    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};
