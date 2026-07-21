// reservation.routes.js
const express = require("express");
const { create, fetchOne } = require("../controllers/reservation.controller");
const router = express.Router();

router.post("/", create);
router.get("/:reservationId", fetchOne);

module.exports = router;
