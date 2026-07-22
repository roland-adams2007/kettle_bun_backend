const express = require("express");
const { applyPromo } = require("../controllers/promo.controller");
const router = express.Router();

router.post("/apply", applyPromo);

module.exports = router;
