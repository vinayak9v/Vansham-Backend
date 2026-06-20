const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user:"techbytexsoftware@gmail.com",
    pass:"avmw zfqo iynf nihq",
  },
});

module.exports = transporter;
