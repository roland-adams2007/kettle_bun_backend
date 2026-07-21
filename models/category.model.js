const prisma = require("../lib/prisma");
const cache = require("../utils/cache");

const CACHE_KEY = "categories:all";

const Category = {
  async findAll() {
    return await cache.remember(CACHE_KEY, 86400, async () => {
      return await prisma.category.findMany();
    });
  },
  async bustCache() {
    await cache.del(CACHE_KEY);
  },
};

module.exports = Category;
