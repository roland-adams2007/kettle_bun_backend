const asyncHandler = require("express-async-handler");
const { responseHandler } = require("../middleware/responseHandler");
const Category = require("../models/category.model");
const Upload = require("../models/upload.model");

const fetchAll = asyncHandler(async (req, res) => {
  const categories = await Category.findAll();
  const active = categories.filter((category) => category.isActive);

  const uploads = await Upload.findAll();
  const uploadMap = new Map(uploads.map((u) => [u.id, u.path]));

  const data = active.map((category) => ({
    id: category.id,
    name: category.name,
    coverImage: uploadMap.get(category.uploadId) ?? null,
  }));

  responseHandler(res, data);
});
module.exports = {
  fetchAll,
};
