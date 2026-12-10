import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient, RoleCode } from "@prisma/client";
import { ensureDbReady } from "../src/lib/db/prisma";
import {
  DEV_CATEGORIES,
  DEV_PLANT_CARE_ARTICLES,
  DEV_PRODUCTS,
} from "../src/lib/dev-data/catalog";

/**
 * DEVELOPMENT SEED SCRIPT ONLY
 * Populates clearly labeled demo users, nurseries, products, separated OWN & PARTNER
 * inventories, Delhi NCR pincodes, commission rules, coupons, and care articles.
 * Does NOT generate fake customer reviews or fake order histories.
 */
export async function seedDatabase(db: PrismaClient) {
  const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@vanaurancr.in";
  const adminPass = process.env.SEED_ADMIN_PASSWORD || "Admin@Demo123!";
  const demoPasswordHash = await bcrypt.hash("Demo@1234", 10);
  const adminPasswordHash = await bcrypt.hash(adminPass, 10);

  // 1. Roles
  const roleDefs: Array<{ code: RoleCode; name: string; permissions: string[] }> = [
    {
      code: "CUSTOMER",
      name: "Customer",
      permissions: ["catalogue:read", "cart:write", "order:own", "review:own"],
    },
    {
      code: "PARTNER",
      name: "Partner Nursery",
      permissions: [
        "partner:own:read",
        "partner:own:write",
        "partner:inventory:write",
        "partner:orders:fulfil",
      ],
    },
    {
      code: "ADMIN",
      name: "Marketplace Admin",
      permissions: [
        "admin:dashboard",
        "catalogue:write",
        "inventory:write",
        "orders:manage",
        "partners:manage",
        "pincodes:write",
        "refunds:manage",
      ],
    },
    {
      code: "SUPER_ADMIN",
      name: "Super Administrator",
      permissions: ["*"],
    },
  ];

  const roleMap = new Map<RoleCode, string>();
  for (const r of roleDefs) {
    const role = await db.role.upsert({
      where: { code: r.code },
      update: { name: r.name, permissions: r.permissions },
      create: { code: r.code, name: r.name, permissions: r.permissions },
    });
    roleMap.set(r.code, role.id);
  }

  // 2. Demo Users (Super Admin, Admin, Customers, Partners)
  const superAdmin = await db.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      passwordHash: adminPasswordHash,
      roleId: roleMap.get("SUPER_ADMIN")!,
      profile: {
        create: {
          fullName: "Botanic Home Super Admin [DEMO]",
          phone: "+919810000001",
          preferredPincode: "110074",
        },
      },
    },
  });

  await db.user.upsert({
    where: { email: "ops@vanaurancr.in" },
    update: {},
    create: {
      email: "ops@vanaurancr.in",
      passwordHash: demoPasswordHash,
      roleId: roleMap.get("ADMIN")!,
      profile: {
        create: {
          fullName: "Neha Sharma (Ops Admin) [DEMO]",
          phone: "+919810000002",
          preferredPincode: "110017",
        },
      },
    },
  });

  const customer1 = await db.user.upsert({
    where: { email: "ananya.demo@example.com" },
    update: {},
    create: {
      email: "ananya.demo@example.com",
      passwordHash: demoPasswordHash,
      roleId: roleMap.get("CUSTOMER")!,
      profile: {
        create: {
          fullName: "Ananya Verma [DEMO]",
          phone: "+919811112233",
          preferredPincode: "110017",
        },
      },
    },
  });

  const existingAddr = await db.address.findFirst({
    where: { userId: customer1.id },
  });
  if (!existingAddr) {
    await db.address.create({
      data: {
        userId: customer1.id,
        label: "Home (Saket)",
        recipientName: "Ananya Verma",
        phone: "+919811112233",
        line1: "J-44, Saket",
        landmark: "Near PVR Anupam",
        city: "New Delhi",
        state: "Delhi",
        pincode: "110017",
        isDefault: true,
      },
    });
  }

  await db.user.upsert({
    where: { email: "rohan.demo@example.com" },
    update: {},
    create: {
      email: "rohan.demo@example.com",
      passwordHash: demoPasswordHash,
      roleId: roleMap.get("CUSTOMER")!,
      profile: {
        create: {
          fullName: "Rohan Malhotra [DEMO]",
          phone: "+919811114455",
          preferredPincode: "201301",
        },
      },
    },
  });

  // Partner Users
  const partnerUser1 = await db.user.upsert({
    where: { email: "greenleaf.nursery@demo.in" },
    update: {},
    create: {
      email: "greenleaf.nursery@demo.in",
      passwordHash: demoPasswordHash,
      roleId: roleMap.get("PARTNER")!,
      profile: {
        create: {
          fullName: "Rajeshwar Singh [DEMO]",
          phone: "+919810220011",
          preferredPincode: "122002",
        },
      },
    },
  });

  const partnerUser2 = await db.user.upsert({
    where: { email: "yamuna.botanicals@demo.in" },
    update: {},
    create: {
      email: "yamuna.botanicals@demo.in",
      passwordHash: demoPasswordHash,
      roleId: roleMap.get("PARTNER")!,
      profile: {
        create: {
          fullName: "Meera Chauhan [DEMO]",
          phone: "+919810220022",
          preferredPincode: "201301",
        },
      },
    },
  });

  const partnerUser3 = await db.user.upsert({
    where: { email: "aravalli.greens@demo.in" },
    update: {},
    create: {
      email: "aravalli.greens@demo.in",
      passwordHash: demoPasswordHash,
      roleId: roleMap.get("PARTNER")!,
      profile: {
        create: {
          fullName: "Vikram Yadav [DEMO]",
          phone: "+919810220033",
          preferredPincode: "121001",
        },
      },
    },
  });

  // 3. Partners
  const partner1 = await db.partner.upsert({
    where: { userId: partnerUser1.id },
    update: {},
    create: {
      userId: partnerUser1.id,
      businessName: "GreenLeaf Gurugram Nursery [DEMO]",
      ownerName: "Rajeshwar Singh",
      mobile: "+919810220011",
      email: "greenleaf.nursery@demo.in",
      addressLine: "Plot 14, Golf Course Extension Road",
      city: "Gurugram",
      state: "Haryana",
      pincode: "122002",
      businessType: "Proprietorship Nursery",
      gstNumber: "06ABCDE1234F1Z5",
      panNumber: "ABCDE1234F",
      bankAccountHolder: "GreenLeaf Gurugram Nursery",
      bankAccountLast4: "4821",
      bankIfsc: "HDFC0001204",
      status: "APPROVED",
      priorityScore: 85,
      responseSlaMinutes: 90,
      dailyOrderCapacity: 40,
      approvedAt: new Date(),
      approvedById: superAdmin.id,
    },
  });

  const partner2 = await db.partner.upsert({
    where: { userId: partnerUser2.id },
    update: {},
    create: {
      userId: partnerUser2.id,
      businessName: "Yamuna Botanicals Noida [DEMO]",
      ownerName: "Meera Chauhan",
      mobile: "+919810220022",
      email: "yamuna.botanicals@demo.in",
      addressLine: "Sector 45 Nursery Belt, Near Amity",
      city: "Noida",
      state: "Uttar Pradesh",
      pincode: "201301",
      businessType: "Partnership Nursery",
      gstNumber: "09FGHIJ5678K1Z2",
      panNumber: "FGHIJ5678K",
      bankAccountHolder: "Yamuna Botanicals",
      bankAccountLast4: "9034",
      bankIfsc: "ICIC0000412",
      status: "APPROVED",
      priorityScore: 78,
      responseSlaMinutes: 120,
      dailyOrderCapacity: 30,
      approvedAt: new Date(),
      approvedById: superAdmin.id,
    },
  });

  await db.partner.upsert({
    where: { userId: partnerUser3.id },
    update: {},
    create: {
      userId: partnerUser3.id,
      businessName: "Aravalli Greens Faridabad [DEMO]",
      ownerName: "Vikram Yadav",
      mobile: "+919810220033",
      email: "aravalli.greens@demo.in",
      addressLine: "Surajkund Badkhal Road",
      city: "Faridabad",
      state: "Haryana",
      pincode: "121001",
      businessType: "Retail & Wholesale Nursery",
      status: "PENDING",
      priorityScore: 50,
    },
  });

  // 4. Delivery Zones & Pincodes (Delhi NCR controlled availability)
  const zones = [
    {
      name: "South Delhi Core (Own Nursery)",
      city: "New Delhi",
      baseDeliveryFee: "0.00",
      freeDeliveryAbove: "799.00",
      estimatedDays: 1,
      codEnabled: true,
      ownNurserySupported: true,
    },
    {
      name: "Central & South-East Delhi",
      city: "New Delhi",
      baseDeliveryFee: "49.00",
      freeDeliveryAbove: "999.00",
      estimatedDays: 1,
      codEnabled: true,
      ownNurserySupported: true,
    },
    {
      name: "Gurugram NCR Zone",
      city: "Gurugram",
      baseDeliveryFee: "69.00",
      freeDeliveryAbove: "1199.00",
      estimatedDays: 2,
      codEnabled: true,
      ownNurserySupported: true,
    },
    {
      name: "Noida & Ghaziabad Partner Zone",
      city: "Noida / Ghaziabad",
      baseDeliveryFee: "69.00",
      freeDeliveryAbove: "1199.00",
      estimatedDays: 2,
      codEnabled: false,
      ownNurserySupported: false,
    },
  ];

  const zoneMap = new Map<string, string>();
  for (const z of zones) {
    const zone = await db.deliveryZone.upsert({
      where: { name: z.name },
      update: z,
      create: z,
    });
    zoneMap.set(z.name, zone.id);
  }

  const pincodeDefs = [
    {
      code: "110017",
      areaName: "Saket / Malviya Nagar",
      city: "New Delhi",
      state: "Delhi",
      zoneName: "South Delhi Core (Own Nursery)",
      codEnabled: true,
    },
    {
      code: "110074",
      areaName: "Chhatarpur / Mehrauli",
      city: "New Delhi",
      state: "Delhi",
      zoneName: "South Delhi Core (Own Nursery)",
      codEnabled: true,
    },
    {
      code: "110024",
      areaName: "Lajpat Nagar / Defence Colony",
      city: "New Delhi",
      state: "Delhi",
      zoneName: "Central & South-East Delhi",
      codEnabled: true,
    },
    {
      code: "110001",
      areaName: "Connaught Place / Central Delhi",
      city: "New Delhi",
      state: "Delhi",
      zoneName: "Central & South-East Delhi",
      codEnabled: true,
    },
    {
      code: "122002",
      areaName: "DLF Phase II / Cyber City",
      city: "Gurugram",
      state: "Haryana",
      zoneName: "Gurugram NCR Zone",
      codEnabled: true,
    },
    {
      code: "122009",
      areaName: "Sushant Lok / Sector 43",
      city: "Gurugram",
      state: "Haryana",
      zoneName: "Gurugram NCR Zone",
      codEnabled: true,
    },
    {
      code: "201301",
      areaName: "Noida Sector 15–62",
      city: "Noida",
      state: "Uttar Pradesh",
      zoneName: "Noida & Ghaziabad Partner Zone",
      codEnabled: false,
    },
    {
      code: "201304",
      areaName: "Noida Sector 44–104",
      city: "Noida",
      state: "Uttar Pradesh",
      zoneName: "Noida & Ghaziabad Partner Zone",
      codEnabled: false,
    },
    {
      code: "201014",
      areaName: "Indirapuram",
      city: "Ghaziabad",
      state: "Uttar Pradesh",
      zoneName: "Noida & Ghaziabad Partner Zone",
      codEnabled: false,
    },
  ];

  const pincodeMap = new Map<string, string>();
  for (const p of pincodeDefs) {
    const pin = await db.pincode.upsert({
      where: { code: p.code },
      update: {
        areaName: p.areaName,
        city: p.city,
        state: p.state,
        codEnabled: p.codEnabled,
        zoneId: zoneMap.get(p.zoneName)!,
      },
      create: {
        code: p.code,
        areaName: p.areaName,
        city: p.city,
        state: p.state,
        codEnabled: p.codEnabled,
        zoneId: zoneMap.get(p.zoneName)!,
      },
    });
    pincodeMap.set(p.code, pin.id);
  }

  // Partner Service Pincodes
  for (const code of ["122002", "122009", "110017", "110074"]) {
    await db.partnerServicePincode.upsert({
      where: {
        partnerId_pincodeId: {
          partnerId: partner1.id,
          pincodeId: pincodeMap.get(code)!,
        },
      },
      update: {},
      create: {
        partnerId: partner1.id,
        pincodeId: pincodeMap.get(code)!,
        deliveryFee: "59.00",
        estimatedDays: 1,
      },
    });
  }

  for (const code of ["201301", "201304", "201014", "110024"]) {
    await db.partnerServicePincode.upsert({
      where: {
        partnerId_pincodeId: {
          partnerId: partner2.id,
          pincodeId: pincodeMap.get(code)!,
        },
      },
      update: {},
      create: {
        partnerId: partner2.id,
        pincodeId: pincodeMap.get(code)!,
        deliveryFee: "69.00",
        estimatedDays: 2,
      },
    });
  }

  // 5. Categories & Products
  const catMap = new Map<string, string>();
  for (let i = 0; i < DEV_CATEGORIES.length; i++) {
    const c = DEV_CATEGORIES[i];
    const cat = await db.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, description: c.description, imageUrl: c.imageUrl },
      create: {
        name: c.name,
        slug: c.slug,
        description: c.description,
        imageUrl: c.imageUrl,
        sortOrder: i,
      },
    });
    catMap.set(c.slug, cat.id);
  }

  for (const prod of DEV_PRODUCTS) {
    const createdProduct = await db.product.upsert({
      where: { slug: prod.slug },
      update: {
        name: prod.name,
        shortDescription: prod.shortDescription,
        description: prod.description,
        tags: prod.tags,
        images: {
          deleteMany: {},
          create: prod.images.map((img, idx) => ({
            url: img.url,
            alt: img.alt,
            sortOrder: idx,
          })),
        },
      },
      create: {
        categoryId: catMap.get(prod.categorySlug)!,
        name: prod.name,
        slug: prod.slug,
        botanicalName: prod.botanicalName,
        shortDescription: prod.shortDescription,
        description: prod.description,
        placement: prod.placement,
        sunlight: prod.sunlight,
        watering: prod.watering,
        maintenance: prod.maintenance,
        petFriendly: prod.petFriendly,
        airPurifying: prod.airPurifying,
        isBestseller: prod.isBestseller,
        isFeatured: prod.isFeatured,
        isPublished: true,
        careInstructions: prod.careInstructions,
        replacementPolicy: prod.replacementPolicy,
        tags: prod.tags,
        images: {
          create: prod.images.map((img, idx) => ({
            url: img.url,
            alt: img.alt,
            sortOrder: idx,
          })),
        },
      },
    });

    for (const v of prod.variants) {
      const variant = await db.productVariant.upsert({
        where: { sku: v.sku },
        update: {
          name: v.name,
          mrp: v.mrp.toFixed(2),
          sellingPrice: v.sellingPrice.toFixed(2),
        },
        create: {
          productId: createdProduct.id,
          sku: v.sku,
          name: v.name,
          plantSize: v.plantSize,
          potSize: v.potSize,
          potMaterial: v.potMaterial,
          mrp: v.mrp.toFixed(2),
          sellingPrice: v.sellingPrice.toFixed(2),
        },
      });

      // OWN Nursery Inventory (kept separate from Partner inventory)
      const existingOwn = await db.inventory.findFirst({
        where: { variantId: variant.id, sourceType: "OWN", partnerId: null },
      });
      if (!existingOwn) {
        // Keep Bougainvillea out of OWN stock so Partner fallback is naturally testable too
        const ownQty =
          v.sku === "VAN-BGN-8" ? 0 : Math.max(4, Math.floor(v.availableStock * 0.65));
        const inv = await db.inventory.create({
          data: {
            variantId: variant.id,
            sourceType: "OWN",
            partnerId: null,
            availableQty: ownQty,
            reservedQty: 0,
            sellingPrice: v.sellingPrice.toFixed(2),
            lowStockThreshold: 5,
            isActive: true,
          },
        });
        await db.inventoryMovement.create({
          data: {
            inventoryId: inv.id,
            deltaAvailable: ownQty,
            deltaReserved: 0,
            reason: "INITIAL_SEED",
            actorUserId: superAdmin.id,
            note: "Initial OWN nursery seed stock",
          },
        });
      }

      // Partner 1 Inventory (Gurugram + South Delhi backup)
      const existingP1 = await db.inventory.findFirst({
        where: {
          variantId: variant.id,
          sourceType: "PARTNER",
          partnerId: partner1.id,
        },
      });
      if (!existingP1) {
        const p1Qty = Math.max(5, Math.ceil(v.availableStock * 0.5));
        const inv1 = await db.inventory.create({
          data: {
            variantId: variant.id,
            sourceType: "PARTNER",
            partnerId: partner1.id,
            availableQty: p1Qty,
            reservedQty: 0,
            sellingPrice: v.sellingPrice.toFixed(2),
            lowStockThreshold: 4,
            isActive: true,
          },
        });
        await db.inventoryMovement.create({
          data: {
            inventoryId: inv1.id,
            deltaAvailable: p1Qty,
            deltaReserved: 0,
            reason: "INITIAL_SEED",
            actorUserId: partnerUser1.id,
            note: "Initial GreenLeaf partner nursery seed stock",
          },
        });
      }

      // Partner 2 Inventory (Noida / Ghaziabad)
      const existingP2 = await db.inventory.findFirst({
        where: {
          variantId: variant.id,
          sourceType: "PARTNER",
          partnerId: partner2.id,
        },
      });
      if (!existingP2) {
        const p2Qty = Math.max(4, Math.ceil(v.availableStock * 0.4));
        const inv2 = await db.inventory.create({
          data: {
            variantId: variant.id,
            sourceType: "PARTNER",
            partnerId: partner2.id,
            availableQty: p2Qty,
            reservedQty: 0,
            sellingPrice: v.sellingPrice.toFixed(2),
            lowStockThreshold: 4,
            isActive: true,
          },
        });
        await db.inventoryMovement.create({
          data: {
            inventoryId: inv2.id,
            deltaAvailable: p2Qty,
            deltaReserved: 0,
            reason: "INITIAL_SEED",
            actorUserId: partnerUser2.id,
            note: "Initial Yamuna Botanicals partner nursery seed stock",
          },
        });
      }
    }
  }

  // 6. Commission Rules
  const existingDefaultRule = await db.commissionRule.findFirst({
    where: { isDefault: true },
  });
  if (!existingDefaultRule) {
    await db.commissionRule.create({
      data: {
        name: "Standard Delhi NCR Marketplace Commission (15%)",
        commissionPct: "15.00",
        isDefault: true,
        isActive: true,
      },
    });
  }

  // 7. Coupons
  await db.coupon.upsert({
    where: { code: "WELCOME10" },
    update: {},
    create: {
      code: "WELCOME10",
      description: "10% off on orders above ₹499 (max discount ₹250)",
      discountType: "PERCENTAGE",
      discountValue: "10.00",
      minOrderAmount: "499.00",
      maxDiscountAmount: "250.00",
      isActive: true,
    },
  });

  await db.coupon.upsert({
    where: { code: "NCRPLANT150" },
    update: {},
    create: {
      code: "NCRPLANT150",
      description: "Flat ₹150 off on orders above ₹1,199",
      discountType: "FLAT",
      discountValue: "150.00",
      minOrderAmount: "1199.00",
      isActive: true,
    },
  });

  // 8. Plant Care Articles & Banners
  for (const article of DEV_PLANT_CARE_ARTICLES) {
    await db.plantCareArticle.upsert({
      where: { slug: article.slug },
      update: { title: article.title, content: article.content },
      create: {
        slug: article.slug,
        title: article.title,
        excerpt: article.excerpt,
        category: article.category,
        readMinutes: article.readMinutes,
        imageUrl: article.imageUrl,
        content: article.content,
        isPublished: true,
        publishedAt: new Date(article.publishedAt),
      },
    });
  }

  const existingBanner = await db.banner.findFirst({
    where: { placement: "HERO" },
  });
  if (!existingBanner) {
    await db.banner.create({
      data: {
        title: "Nursery-grown plants, delivered fresh across Delhi NCR.",
        subtitle:
          "Picked from our Chhatarpur nursery or your nearest approved NCR partner nursery.",
        ctaLabel: "Shop All Plants",
        ctaHref: "/plants",
        imageUrl: "/images/hero-botanical.jpg",
        placement: "HERO",
        sortOrder: 1,
        isActive: true,
      },
    });
  }

  // 9. Default System Settings
  await db.systemSetting.upsert({
    where: { key: "marketplace_config" },
    update: {},
    create: {
      key: "marketplace_config",
      value: {
        codEnabledGlobally: true,
        partnerAllocationMode: "AUTO_WITH_ADMIN_OVERRIDE",
        partnerResponseWindowMinutes: 120,
        gstIncludedInPrices: true,
        gstRatePct: 5,
      },
    },
  });
}

if (require.main === module) {
  ensureDbReady()
    .then(async (db) => {
      await seedDatabase(db);
      console.log("Seeded Delhi NCR Nursery Marketplace development data successfully.");
      process.exit(0);
    })
    .catch((err) => {
      console.error("Seed failed:", err);
      process.exit(1);
    });
}
