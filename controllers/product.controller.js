const asyncHandler = require("express-async-handler");
const { responseHandler } = require("../middleware/responseHandler");
const Category = require("../models/category.model");
const Upload = require("../models/upload.model");
const Product = require("../models/product.model");
const Reservation = require("../models/reservation.model");

const mapProduct = (product, categoryMap, uploadMap) => {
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
};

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

  const data = products.data.map((product) =>
    mapProduct(product, categoryMap, uploadMap),
  );

  responseHandler(res, { data, meta: products.meta });
});

const fetchFeatured = asyncHandler(async (req, res) => {
  const limit = 6;

  const products = await Product.fetchAll({
    isFeatured: true,
    limit: limit ? parseInt(limit, 10) : 6,
  });

  const [categories, uploads] = await Promise.all([
    Category.findAll(),
    Upload.findAll(),
  ]);

  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const uploadMap = new Map(uploads.map((u) => [u.id, u]));

  const data = products.data.map((product) => {
    const category = product.categoryId
      ? categoryMap.get(product.categoryId)
      : null;

    return {
      id: product.id,
      category: category ? category.name : null,
      name: product.name,
      price: product.price,
      img: product.uploadId
        ? (uploadMap.get(product.uploadId)?.path ?? null)
        : null,
    };
  });

  responseHandler(res, data);
});

const fetchOne = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const product = await Product.fetchOne(id);

  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }

  const [categories, uploads] = await Promise.all([
    Category.findAll(),
    Upload.findAll(),
  ]);

  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const uploadMap = new Map(uploads.map((u) => [u.id, u]));

  const data = mapProduct(product, categoryMap, uploadMap);

  responseHandler(res, data);
});

const updateStatus = asyncHandler(async (req, res) => {
  const { reservationId } = req.params;
  const { status } = req.body;

  if (!status) {
    res.statusCode = 400;
    throw new Error("Status is required");
  }

  const result = await Reservation.updateStatus(reservationId, status);

  if (!result.success) {
    res.statusCode = result.message === "Reservation not found" ? 404 : 400;
    throw new Error(result.message);
  }

  responseHandler(res, result.data, "Order status updated");
});

module.exports = {
  fetchAll,
  fetchFeatured,
  fetchOne,
  updateStatus,
};
