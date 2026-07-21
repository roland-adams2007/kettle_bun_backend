const { prisma } = require("../config/config.inc");

class AssetService {
  static baseUrl() {
    return process.env.APP_URL || "http://localhost:3000";
  }

  static url(path) {
    if (!path) return "";

    if (path.startsWith("http://") || path.startsWith("https://")) {
      return path;
    }

    return `${this.baseUrl()}/${path}`;
  }

  static async findUpload(id) {
    if (!id) return null;

    return await prisma.upload.findUnique({
      where: { id: Number(id) },
    });
  }

  static async apiAsset(id) {
    const asset = await this.findUpload(id);
    return asset ? this.url(asset.file_name) : "";
  }

  static async uploadedAsset(id) {
    const asset = await this.findUpload(id);
    return asset ? this.url(asset.file_name) : null;
  }

  static staticAsset(path) {
    if (!path) return "";
    return `${this.baseUrl()}/${path}`;
  }

  static getFileBaseURL() {
    const driver = process.env.FILESYSTEM_DRIVER || "local";

    if (driver === "s3") {
      return process.env.AWS_URL + "/";
    }

    return `${this.baseUrl()}/public/`;
  }
}

module.exports = AssetService;