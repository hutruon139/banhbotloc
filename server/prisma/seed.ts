import { PrismaClient, ProductCategory } from "@prisma/client";

const prisma = new PrismaClient();

type SeedItem = {
  name: string;
  price: number;
  category: ProductCategory;
  banhUnits: number;
  chaUnits: number;
};

const menu: SeedItem[] = [
  { name: "Bánh chay", price: 3_500, category: "BANH", banhUnits: 1, chaUnits: 0 },
  { name: "Bánh bột lọc tôm thịt", price: 3_500, category: "BANH", banhUnits: 1, chaUnits: 0 },
  { name: "Combo 11 bánh lọc tôm thịt", price: 35_000, category: "BANH", banhUnits: 11, chaUnits: 0 },
  { name: "Combo 10 bánh tôm thịt + 1 chả", price: 40_000, category: "BANH", banhUnits: 10, chaUnits: 1 },
  { name: "Bánh lọc tôm", price: 4_000, category: "BANH", banhUnits: 1, chaUnits: 0 },
  { name: "Combo 11 Bánh lọc tôm", price: 40_000, category: "BANH", banhUnits: 11, chaUnits: 0 },
  { name: "Combo 10 bánh tôm + 1 chả", price: 45_000, category: "BANH", banhUnits: 10, chaUnits: 1 },
  { name: "Chả Huế", price: 8_000, category: "CHA", banhUnits: 0, chaUnits: 1 },
  { name: "Combo 2 chả Huế", price: 15_000, category: "CHA", banhUnits: 0, chaUnits: 2 },
  { name: "Nước Sâm", price: 14_000, category: "NUOC", banhUnits: 0, chaUnits: 0 },
];

async function main() {
  for (const item of menu) {
    await prisma.product.upsert({
      where: { name: item.name },
      update: {
        price: item.price,
        category: item.category,
        banhUnits: item.banhUnits,
        chaUnits: item.chaUnits,
      },
      create: item,
    });
  }
  console.log(`Seeded ${menu.length} products.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
