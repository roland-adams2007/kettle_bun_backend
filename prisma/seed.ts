const prisma = require("../lib/prisma");
import bcrypt from "bcryptjs";

async function main() {
  await prisma.reservationItem.deleteMany();
  await prisma.reservation.deleteMany();
  await prisma.reservationBuyer.deleteMany();
  await prisma.promoCode.deleteMany();
  await prisma.deliveryArea.deleteMany();
  await prisma.locationArea.deleteMany();
  await prisma.area.deleteMany();
  await prisma.pickupHours.deleteMany();
  await prisma.productOption.deleteMany();
  await prisma.productOptionGroup.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.upload.deleteMany();
  await prisma.user.deleteMany();

  const hashedPassword = await bcrypt.hash("admin", 10);

  const admin = await prisma.user.create({
    data: {
      firstName: "Admin",
      lastName: "User",
      email: "admin@kettleandbun.com",
      password: hashedPassword,
      role: "admin",
      isActive: true,
      emailVerifiedAt: new Date(),
    },
  });

  const categoriesData = [
    {
      name: "Burgers",
      imageUrl: "https://syffezokufogbjbkcqto.supabase.co/storage/v1/object/public/kb_bucket/burger.jpeg",
    },
    {
      name: "Pizza",
      imageUrl: "https://syffezokufogbjbkcqto.supabase.co/storage/v1/object/public/kb_bucket/pizza.jpeg",
    },
    {
      name: "Sides",
      imageUrl: "https://syffezokufogbjbkcqto.supabase.co/storage/v1/object/public/kb_bucket/sides.jpeg",
    },
    {
      name: "Drinks",
      imageUrl: "https://syffezokufogbjbkcqto.supabase.co/storage/v1/object/public/kb_bucket/drinks.jpeg",
    },
    {
      name: "Desserts",
      imageUrl: "https://syffezokufogbjbkcqto.supabase.co/storage/v1/object/public/kb_bucket/cake.jpeg",
    },
  ];

  const categoryIds: Record<string, string> = {};

  for (const category of categoriesData) {
    const upload = await prisma.upload.create({
      data: {
        fileOriginalName: `${category.name.toLowerCase()}.jpg`,
        path: category.imageUrl,
        userId: admin.id,
        extension: "jpg",
        type: "image",
        fileSize: 0,
      },
    });

    const createdCategory = await prisma.category.create({
      data: {
        name: category.name,
        uploadId: upload.id,
        isActive: true,
        isFeatured: true,
      },
    });

    categoryIds[category.name] = createdCategory.id;
  }

  const drinksList = [
    { label: "Cola", price: 800 },
    { label: "Lemonade", price: 900 },
    { label: "Iced Tea", price: 900 },
    { label: "Sparkling Water", price: 800 },
  ];

  const productsData = [
    {
      name: "Classic Cheeseburger", category: "Burgers", price: 4500,
      img: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80",
      isFeatured: true,
      sizes: [{ label: "Single", price: 0 }, { label: "Double", price: 1800 }],
      toppings: [{ label: "Extra cheese", price: 500 }, { label: "Bacon", price: 700 }, { label: "Fried egg", price: 500 }, { label: "Jalapeños", price: 300 }, { label: "Avocado", price: 600 }],
      pairDrink: true,
    },
    {
      name: "Smoky BBQ Burger", category: "Burgers", price: 4800,
      img: "https://images.unsplash.com/photo-1553979459-d2229ba7433a?w=600&q=80",
      isFeatured: true,
      sizes: [{ label: "Single", price: 0 }, { label: "Double", price: 1800 }],
      toppings: [{ label: "Extra cheese", price: 500 }, { label: "Onion rings", price: 700 }, { label: "Bacon", price: 700 }, { label: "BBQ drizzle", price: 300 }],
      pairDrink: true,
    },
    {
      name: "Spicy Chicken Burger", category: "Burgers", price: 4600,
      img: "https://images.unsplash.com/photo-1606755962773-d324e0a13086?w=600&q=80",
      isFeatured: false,
      sizes: [{ label: "Single", price: 0 }, { label: "Double", price: 1800 }],
      toppings: [{ label: "Extra cheese", price: 500 }, { label: "Jalapeños", price: 300 }, { label: "Spicy mayo", price: 300 }],
      pairDrink: true,
    },
    {
      name: "Margherita Pizza", category: "Pizza", price: 7000,
      img: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&q=80",
      isFeatured: false,
      sizes: [{ label: "10\"", price: 0 }, { label: "14\"", price: 2500 }, { label: "18\"", price: 4500 }],
      toppings: [{ label: "Extra cheese", price: 700 }, { label: "Basil", price: 300 }, { label: "Chili flakes", price: 0 }],
      pairDrink: true,
    },
    {
      name: "Pepperoni Pizza", category: "Pizza", price: 8000,
      img: "https://images.unsplash.com/photo-1628840042765-356cda07504e?w=600&q=80",
      isFeatured: true,
      sizes: [{ label: "10\"", price: 0 }, { label: "14\"", price: 2500 }, { label: "18\"", price: 4500 }],
      toppings: [{ label: "Extra pepperoni", price: 1000 }, { label: "Mushrooms", price: 500 }, { label: "Olives", price: 500 }, { label: "Extra cheese", price: 700 }],
      pairDrink: true,
    },
    {
      name: "BBQ Chicken Pizza", category: "Pizza", price: 8500,
      img: "https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?w=600&q=80",
      isFeatured: false,
      sizes: [{ label: "10\"", price: 0 }, { label: "14\"", price: 2500 }, { label: "18\"", price: 4500 }],
      toppings: [{ label: "Extra cheese", price: 700 }, { label: "Red onion", price: 300 }, { label: "BBQ drizzle", price: 300 }],
      pairDrink: true,
    },
    {
      name: "Crispy Fries", category: "Sides", price: 1800,
      img: "https://images.unsplash.com/photo-1544145945-f90425340c7e?w=600&q=80",
      isFeatured: true,
      sizes: [{ label: "Regular", price: 0 }, { label: "Large", price: 700 }],
      toppings: [{ label: "Cheese sauce", price: 500 }, { label: "Chili seasoning", price: 300 }],
      pairDrink: true,
    },
    {
      name: "Onion Rings", category: "Sides", price: 2000,
      img: "https://images.unsplash.com/photo-1639024471283-03518883512d?w=600&q=80",
      isFeatured: false,
      sizes: [{ label: "Regular", price: 0 }, { label: "Large", price: 700 }],
      toppings: [{ label: "Ranch dip", price: 400 }, { label: "Spicy mayo", price: 400 }],
      pairDrink: true,
    },
    {
      name: "Mozzarella Sticks", category: "Sides", price: 2500,
      img: "https://images.unsplash.com/photo-1531749668029-2db88e4276c7?w=600&q=80",
      isFeatured: false,
      sizes: [{ label: "Regular", price: 0 }, { label: "Large", price: 700 }],
      toppings: [{ label: "Marinara dip", price: 300 }],
      pairDrink: true,
    },
    {
      name: "Cola", category: "Drinks", price: 800,
      img: "https://images.unsplash.com/photo-1554866585-cd94860890b7?w=600&q=80",
      isFeatured: false,
      sizes: [{ label: "Regular", price: 0 }, { label: "Large", price: 300 }],
      toppings: [],
      pairDrink: false,
    },
    {
      name: "Fresh Lemonade", category: "Drinks", price: 900,
      img: "https://images.unsplash.com/photo-1621263764928-df1444c5e859?w=600&q=80",
      isFeatured: true,
      sizes: [{ label: "Regular", price: 0 }, { label: "Large", price: 300 }],
      toppings: [],
      pairDrink: false,
    },
    {
      name: "Iced Tea", category: "Drinks", price: 900,
      img: "https://images.unsplash.com/photo-1499638673689-79a0b5115d87?w=600&q=80",
      isFeatured: false,
      sizes: [{ label: "Regular", price: 0 }, { label: "Large", price: 300 }],
      toppings: [],
      pairDrink: false,
    },
    {
      name: "Chocolate Brownie", category: "Desserts", price: 2200,
      img: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=600&q=80",
      isFeatured: true,
      sizes: [],
      toppings: [{ label: "Vanilla scoop", price: 700 }, { label: "Caramel drizzle", price: 400 }],
      pairDrink: true,
    },
    {
      name: "New York Cheesecake", category: "Desserts", price: 2500,
      img: "https://images.unsplash.com/photo-1524351199678-941a58a3df50?w=600&q=80",
      isFeatured: false,
      sizes: [],
      toppings: [{ label: "Berry compote", price: 500 }],
      pairDrink: true,
    },
  ];

  for (const item of productsData) {
    const upload = await prisma.upload.create({
      data: {
        fileOriginalName: `${item.name.toLowerCase().replace(/\s+/g, "-")}.jpg`,
        path: item.img,
        userId: admin.id,
        extension: "jpg",
        type: "image",
        fileSize: 0,
      },
    });

    const product = await prisma.product.create({
      data: {
        name: item.name,
        price: item.price,
        categoryId: categoryIds[item.category],
        uploadId: upload.id,
        isActive: true,
        isFeatured: item.isFeatured,
      },
    });

    if (item.sizes.length) {
      await prisma.productOptionGroup.create({
        data: {
          productId: product.id,
          name: "Size",
          required: true,
          multiple: false,
          sortOrder: 0,
          options: {
            create: item.sizes.map((size) => ({
              name: size.label,
              price: size.price,
            })),
          },
        },
      });
    }

    if (item.toppings.length) {
      await prisma.productOptionGroup.create({
        data: {
          productId: product.id,
          name: "Toppings",
          required: false,
          multiple: true,
          sortOrder: 1,
          options: {
            create: item.toppings.map((topping) => ({
              name: topping.label,
              price: topping.price,
            })),
          },
        },
      });
    }

    if (item.pairDrink) {
      await prisma.productOptionGroup.create({
        data: {
          productId: product.id,
          name: "Drink",
          required: false,
          multiple: false,
          sortOrder: 2,
          options: {
            create: drinksList.map((drink) => ({
              name: drink.label,
              price: drink.price,
            })),
          },
        },
      });
    }
  }

  const areasData = [
    {
      name: "Victoria Island",
      description: "VI, Oniru, Eko Atlantic",
      deliveryFee: 1500,
      estimatedTime: 45,
    },
    {
      name: "Lekki Phase 1",
      description: "Lekki Phase 1, Chevron",
      deliveryFee: 1800,
      estimatedTime: 55,
    },
    {
      name: "Ikeja",
      description: "Ikeja GRA, Allen, Opebi",
      deliveryFee: 1200,
      estimatedTime: 40,
    },
    {
      name: "Yaba",
      description: "Yaba, Akoka, Sabo",
      deliveryFee: 1000,
      estimatedTime: 30,
    },
    {
      name: "Surulere",
      description: "Surulere, Ojuelegba",
      deliveryFee: 1000,
      estimatedTime: 35,
    },
  ];

  const areaIds: Record<string, string> = {};

  for (const area of areasData) {
    const createdArea = await prisma.area.create({
      data: {
        name: area.name,
        description: area.description,
        isActive: true,
      },
    });

    areaIds[area.name] = createdArea.id;

    await prisma.deliveryArea.create({
      data: {
        areaId: createdArea.id,
        deliveryFee: area.deliveryFee,
        estimatedTime: area.estimatedTime,
        isActive: true,
      },
    });
  }

  await prisma.locationArea.create({
    data: {
      areaId: areaIds["Yaba"],
      address: "12 Herbert Macaulay Way, Yaba, Lagos",
      phone: "+2348000000000",
      isActive: true,
    },
  });

  const pickupHoursData = [
    { day: "MONDAY", opensAt: "08:00", closesAt: "21:00", isClosed: false },
    { day: "TUESDAY", opensAt: "08:00", closesAt: "21:00", isClosed: false },
    { day: "WEDNESDAY", opensAt: "08:00", closesAt: "21:00", isClosed: false },
    { day: "THURSDAY", opensAt: "08:00", closesAt: "21:00", isClosed: false },
    { day: "FRIDAY", opensAt: "08:00", closesAt: "21:00", isClosed: false },
    { day: "SATURDAY", opensAt: "08:00", closesAt: "21:00", isClosed: true },
    { day: "SUNDAY", opensAt: "08:00", closesAt: "21:00", isClosed: true },
  ];

  for (const hours of pickupHoursData) {
    await prisma.pickupHours.create({
      data: {
        day: hours.day,
        opensAt: hours.opensAt,
        closesAt: hours.closesAt,
        isClosed: hours.isClosed,
      },
    });
  }

  const promoCodesData = [
    {
      code: "WELCOME10",
      discountType: "PERCENT",
      value: 10,
      maxUses: 500,
      minOrderValue: 3000,
      expiresAt: null,
    },
    {
      code: "FLAT500",
      discountType: "FLAT",
      value: 500,
      maxUses: 200,
      minOrderValue: 5000,
      expiresAt: null,
    },
    {
      code: "FREESHIP",
      discountType: "FREE_DELIVERY",
      value: null,
      maxUses: 100,
      minOrderValue: null,
      expiresAt: null,
    },
  ];

  for (const promo of promoCodesData) {
    await prisma.promoCode.create({
      data: {
        code: promo.code,
        discountType: promo.discountType,
        value: promo.value,
        maxUses: promo.maxUses,
        minOrderValue: promo.minOrderValue,
        expiresAt: promo.expiresAt,
        isActive: true,
      },
    });
  }

  console.log("Seed complete");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });