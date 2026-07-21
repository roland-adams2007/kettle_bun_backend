const prisma = require("../lib/prisma");

const Product = {
  async fetchAll(params) {
    const { cursor, limit = 12, categoryId, search, isFeatured } = params;

    const where = {};

    if (categoryId) {
      where.categoryId = categoryId;
    }

    where.isActive = true;

    if (isFeatured !== undefined) {
      where.isFeatured = isFeatured;
    }

    if (search) {
      where.OR = [{ name: { contains: search, mode: "insensitive" } }];
    }

    const total = await prisma.product.count({ where });

    const products = await prisma.product.findMany({
      where,
      take: limit + 1,
      ...(cursor && {
        cursor: {
          id: cursor,
        },
        skip: 1,
      }),
      include: {
        optionGroups: {
          orderBy: {
            sortOrder: "asc",
          },
          include: {
            options: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const hasNextPage = products.length > limit;
    const items = hasNextPage ? products.slice(0, -1) : products;
    const nextCursor = hasNextPage ? items[items.length - 1].id : null;

    return {
      data: items,
      meta: {
        total,
        limit,
        hasNextPage,
        nextCursor,
      },
    };
  },
  async fetchOne(id) {
    return await prisma.product.findFirst({
      where: {
        id,
        isActive: true,
      },
      include: {
        optionGroups: {
          orderBy: {
            sortOrder: "asc",
          },
          include: {
            options: true,
          },
        },
      },
    });
  },
};

module.exports = Product;
