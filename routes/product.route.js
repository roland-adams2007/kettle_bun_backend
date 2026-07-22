const express = require("express");
const {
  fetchAll,
  fetchFeatured,
  fetchOne,
} = require("../controllers/product.controller");
const router = express.Router();

router.get("/all", fetchAll);
router.get("/featured", fetchFeatured);
router.get("/:id", fetchOne);
module.exports = router;
