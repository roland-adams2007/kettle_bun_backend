const asyncHandler = require("express-async-handler");
const { responseHandler } = require("../middleware/responseHandler");
const Area = require("../models/area.model");

const fetchAll = asyncHandler(async (req, res) => {
  const { type } = req.query;

  if (type !== "pickup" && type !== "delivery") {
    res.statusCode = 400;
    throw new Error("Type must be either 'pickup' or 'delivery'");
  }
  const available = await Area.findAllByType(type);
  responseHandler(res, available);
});
module.exports = {
  fetchAll,
};
