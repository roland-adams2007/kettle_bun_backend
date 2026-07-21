const express = require("express");
const { fetchAll } = require("../controllers/category.controller");
const router = express.Router();

router.get("/all", fetchAll);
module.exports = router;
