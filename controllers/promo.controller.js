const asyncHandler = require("express-async-handler");
const { responseHandler } = require("../middleware/responseHandler");
const Promo = require("../models/promo.model");

const applyPromo = asyncHandler(async (req, res) => {
  const { reservationId, promocode } = req.body;

  if (!reservationId) {
    res.statusCode = 400;
    throw new Error("Reservation id is required");
  }
  if (!promocode) {
    res.statusCode = 400;
    throw new Error("Promo code is required");
  }

  const result = await Promo.applyPromo({ reservationId, promocode });
  if (!result.success) {
    res.statusCode = 400;
    throw new Error(result.message);
  }

  responseHandler(res, null, "Promo applied");
});

module.exports = {
  applyPromo,
};