const OpenAI = require("openai");
require("dotenv").config({ path: "../.env" }); // if .env is in parent folder
const client = new OpenAI({
  apiKey: process.env.OPENAI_KEY
});

module.exports = client;
