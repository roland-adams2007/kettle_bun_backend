const prisma = require("../lib/prisma");
const cache = require("../utils/cache");

const CACHE_KEY = "upload:all";

const Upload = {
  async findAll() {
    return await cache.remember(CACHE_KEY, 86400, async () => {
      return await prisma.upload.findMany();
    });
  },
  async findOne(id) {
    const uploads = await this.findAll();
    const upload = uploads.find((u) => u.id == id);
    if (!upload) return null;
    return upload;
  },
  async bustCache() {
    await cache.del(CACHE_KEY);
  },
};

module.exports = Upload;
