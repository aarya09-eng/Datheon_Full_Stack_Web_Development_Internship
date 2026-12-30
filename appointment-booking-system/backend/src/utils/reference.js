const crypto = require("crypto");

function createReference() {
  return crypto.randomBytes(6).toString("hex").toUpperCase();
}

module.exports = createReference;
