const asyncHandler = require("express-async-handler");
const { responseHandler } = require("../middleware/responseHandler");
const Reservation = require("../models/reservation.model");
const cache = require("../utils/cache");

const create = asyncHandler(async (req, res) => {
  const checkoutToken = req.headers["x-checkout-token"];

  if (!checkoutToken) {
    res.statusCode = 400;
    throw new Error("Checkout token is required");
  }
  const cacheKey = `checkout:${checkoutToken}`;
  const acquired = await cache.setIfNotExists(cacheKey, "processing", 30);
  if (!acquired) {
    const cached = await cache.get(cacheKey);
    if (cached && cached !== "processing") {
      return responseHandler(res, cached, "Reservation created");
    }
    res.statusCode = 409;
    throw new Error("Request already in progress");
  }
  const result = await Reservation.create(req.body);
  if (!result.success) {
    await cache.del(cacheKey);
    res.statusCode = 400;
    throw new Error(result.message);
  }
  await cache.set(cacheKey, result.data, 300);
  responseHandler(res, result.data, "Reservation created");
});

const fetchOne = asyncHandler(async (req, res) => {
  const { reservationId } = req.params;

  const result = await Reservation.fetchData(reservationId);
  if (!result.success) {
    res.statusCode = result.expired ? 410 : 404;
    throw new Error(result.message);
  }
  responseHandler(res, result.data, "Reservation fetched");
});

const complete = asyncHandler(async (req, res) => {
  const { reservationId } = req.params;

  const result = await Reservation.complete({
    reservationId,
    ...req.body,
  });

  if (!result.success) {
    res.statusCode = 400;
    throw new Error(result.message);
  }

  responseHandler(res, result.data, "Reservation confirmed");
});

module.exports = {
  create,
  fetchOne,
  complete,
};
