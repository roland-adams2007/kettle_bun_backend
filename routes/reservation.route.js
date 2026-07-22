const express = require("express");
const { create, fetchOne, complete } = require("../controllers/reservation.controller");
const router = express.Router();

router.post("/", create);
router.get("/:reservationId", fetchOne);
router.patch("/:reservationId/complete", complete);

module.exports = router;