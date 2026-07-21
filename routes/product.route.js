const express = require("express");
const { fetchAll } = require("../controllers/product.controller");
const router = express.Router();

router.get("/all", fetchAll);
module.exports = router;
