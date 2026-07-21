const asyncHandler = require("express-async-handler");
const { responseHandler } = require("../middleware/responseHandler");
const Category = require("../models/category.model");
const Upload = require("../models/upload.model");
const Product = require("../models/product.model");

const fetchAll = asyncHandler(async (req, res) => {
  const { cursor, limit, categoryId, search, isFeatured } = req.query;

  const [categories, uploads, products] = await Promise.all([
    Category.findAll(),
    Upload.findAll(),
    Product.fetchAll({
      cursor,
      limit: limit ? parseInt(limit, 10) : undefined,
      categoryId,
      search,
      isFeatured: isFeatured !== undefined ? isFeatured === "true" : undefined,
    }),
  ]);

  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const uploadMap = new Map(uploads.map((u) => [u.id, u]));

  const data = products.data.map((product) => {
    const category = product.categoryId
      ? categoryMap.get(product.categoryId)
      : null;

    return {
      id: product.id,
      name: product.name,
      price: product.price,
      isActive: product.isActive,
      isFeatured: product.isFeatured,
      upload: product.uploadId
        ? {
            id: product.uploadId,
            path: uploadMap.get(product.uploadId)?.path ?? null,
          }
        : null,
      category: category
        ? {
            id: category.id,
            name: category.name,
            upload: category.uploadId
              ? {
                  id: category.uploadId,
                  path: uploadMap.get(category.uploadId)?.path ?? null,
                }
              : null,
          }
        : null,
      optionGroups: product.optionGroups,
    };
  });

  responseHandler(res, { data, meta: products.meta });
});

module.exports = {
  fetchAll,
};
