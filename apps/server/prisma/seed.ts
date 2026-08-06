import { PrismaClient, UserRole, TableStatus } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

function toUUID(id: string): string {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!id || uuidRegex.test(id)) return id;

  let hex = '';
  for (let i = 0; i < id.length; i++) {
    hex += id.charCodeAt(i).toString(16);
  }

  if (hex.length < 32) {
    hex = hex.padEnd(32, '0');
  } else {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < id.length; i++) {
      h ^= id.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const hashHex = (h >>> 0).toString(16).padStart(8, '0');
    hex = hex.substring(0, 24) + hashHex;
  }

  return `${hex.substring(0, 8)}-${hex.substring(8, 12)}-${hex.substring(12, 16)}-${hex.substring(16, 20)}-${hex.substring(20, 32)}`;
}

async function main() {
  console.log('Seeding database...');

  // 1. Clear database
  await prisma.auditLog.deleteMany();
  await prisma.inventoryMovement.deleteMany();
  await prisma.inventory.deleteMany();
  await prisma.feedback.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.waiterRequest.deleteMany();
  await prisma.paymentTransaction.deleteMany();
  await prisma.banner.deleteMany();
  await prisma.coupon.deleteMany();
  await prisma.menuVariant.deleteMany();
  await prisma.menuAddon.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.kOTItem.deleteMany();
  await prisma.kOT.deleteMany();
  await prisma.order.deleteMany();
  await prisma.tableSession.deleteMany();
  await prisma.restaurantTable.deleteMany();
  await prisma.profile.deleteMany();
  await prisma.branch.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.menuCategory.deleteMany();
  await prisma.restaurant.deleteMany();

  // 2. Seed Restaurants
  const restaurants = [
    {
      id: toUUID('rest_1'),
      name: 'The Truffle Bistro',
      description: 'Artisanal modern Italian kitchen specializing in woodfired pizzas and fresh handmade pastas infused with truffles.',
      logo: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=200&h=200&q=80',
      banner: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=1200&h=400&q=80',
      status: 'approved',
      subscriptionPlan: 'PRO',
      rating: 4.8,
      cuisine: 'Italian Fine Dining',
      primaryColor: '#1e1b18',
      accentColor: '#d4af37',
      currency: '₹',
      gstPercent: 8,
      serviceChargePercent: 10,
      phone: '+1 (555) 234-5678',
      email: 'hello@trufflebistro.com',
      address: '142 Truffle Lane, Suite A, Gastronomy District',
      businessHours: '12:00 PM - 11:00 PM',
      receiptHeader: 'Welcome to Truffle Bistro\nAuthentic Italian Fine Dining',
      receiptFooter: 'Thank you for visiting\nVisit Again!',
      autoPrint: true,
      printerType: 'thermal_80mm',
      receiptWidth: '80mm',
      waiterCanAddItems: true,
    },
    {
      id: toUUID('rest_2'),
      name: 'Sakura Sushi Bar',
      description: 'Masterfully prepared premium sushi, sashimi, and authentic hot ramen in a quiet, minimalist Japanese atmosphere.',
      logo: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=200&h=200&q=80',
      banner: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1200&h=400&q=80',
      status: 'approved',
      subscriptionPlan: 'GROWTH',
      rating: 4.7,
      cuisine: 'Traditional Japanese',
      primaryColor: '#0c0c0d',
      accentColor: '#e03e52',
      currency: '₹',
      gstPercent: 5,
      serviceChargePercent: 5,
      phone: '+1 (555) 987-6543',
      email: 'contact@sakurasushi.com',
      address: '88 Kyoto Way, Zen Plaza, Little Tokyo',
      businessHours: '11:30 AM - 10:00 PM',
      receiptHeader: 'Sakura Sushi Bar\nTraditional Japanese Cuisine',
      receiptFooter: 'Arigato Gozaimasu\nHave a great day!',
      autoPrint: false,
      printerType: 'thermal_58mm',
      receiptWidth: '58mm',
      waiterCanAddItems: true,
    },
    {
      id: toUUID('rest_3'),
      name: 'Burger Lab & Craft Beer',
      description: 'Innovative smash burgers made with 100% dry-aged Angus beef, paired with regional micro-brews and custom sides.',
      logo: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=200&h=200&q=80',
      banner: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=1200&h=400&q=80',
      status: 'approved',
      subscriptionPlan: 'FREE',
      rating: 4.5,
      cuisine: 'Gourmet Fast Casual',
      primaryColor: '#0f172a',
      accentColor: '#06b6d4',
      currency: '₹',
      gstPercent: 5,
      serviceChargePercent: 0,
      phone: '+1 (555) 456-7890',
      email: 'info@burgerlab.com',
      address: '320 Grid Boulevard, Tech Park',
      businessHours: '11:00 AM - Midnight',
      receiptHeader: 'Burger Lab & Craft Beer\nSmashed with Science',
      receiptFooter: 'Hope you loved your burger!\nRate us on Yelp!',
      autoPrint: true,
      printerType: 'usb',
      receiptWidth: '80mm',
      waiterCanAddItems: true,
    }
  ];

  for (const rest of restaurants) {
    await prisma.restaurant.create({ data: rest });
  }

  // 3. Seed Branches
  const branches = [
    {
      id: toUUID('branch_1a'),
      restaurantId: toUUID('rest_1'),
      name: 'Downtown Main Branch',
      address: '142 Truffle Lane, Suite A, Gastronomy District',
      phone: '+1 (555) 234-5678',
      status: 'active',
      isDefault: true
    },
    {
      id: toUUID('branch_1b'),
      restaurantId: toUUID('rest_1'),
      name: 'Uptown Lakeside Branch',
      address: '710 Cascade Drive, Waterfront Mall',
      phone: '+1 (555) 234-8899',
      status: 'active',
      isDefault: false
    },
    {
      id: toUUID('branch_2a'),
      restaurantId: toUUID('rest_2'),
      name: 'Zen Plaza Branch',
      address: '88 Kyoto Way, Zen Plaza, Little Tokyo',
      phone: '+1 (555) 987-6543',
      status: 'active',
      isDefault: true
    },
    {
      id: toUUID('branch_3a'),
      restaurantId: toUUID('rest_3'),
      name: 'Tech Park Flagship',
      address: '320 Grid Boulevard, Tech Park',
      phone: '+1 (555) 456-7890',
      status: 'active',
      isDefault: true
    }
  ];

  for (const branch of branches) {
    await prisma.branch.create({ data: branch });
  }

  // 4. Seed Tables
  const tables = [
    { id: toUUID('table_1_1'), branchId: toUUID('branch_1a'), restaurantId: toUUID('rest_1'), tableName: '01', capacity: 2, status: TableStatus.AVAILABLE },
    { id: toUUID('table_1_2'), branchId: toUUID('branch_1a'), restaurantId: toUUID('rest_1'), tableName: '02', capacity: 4, status: TableStatus.OCCUPIED },
    { id: toUUID('table_1_3'), branchId: toUUID('branch_1a'), restaurantId: toUUID('rest_1'), tableName: '03', capacity: 2, status: TableStatus.AVAILABLE },
    { id: toUUID('table_1_4'), branchId: toUUID('branch_1a'), restaurantId: toUUID('rest_1'), tableName: '04', capacity: 6, status: TableStatus.BILL_REQUESTED },
    { id: toUUID('table_1_5'), branchId: toUUID('branch_1a'), restaurantId: toUUID('rest_1'), tableName: '05', capacity: 4, status: TableStatus.CLEANING },
    
    { id: toUUID('table_2_1'), branchId: toUUID('branch_2a'), restaurantId: toUUID('rest_2'), tableName: '10', capacity: 2, status: TableStatus.AVAILABLE },
    { id: toUUID('table_2_2'), branchId: toUUID('branch_2a'), restaurantId: toUUID('rest_2'), tableName: '11', capacity: 2, status: TableStatus.OCCUPIED },
    { id: toUUID('table_2_3'), branchId: toUUID('branch_2a'), restaurantId: toUUID('rest_2'), tableName: '12', capacity: 4, status: TableStatus.AVAILABLE },
    
    { id: toUUID('table_3_1'), branchId: toUUID('branch_3a'), restaurantId: toUUID('rest_3'), tableName: 'A1', capacity: 4, status: TableStatus.AVAILABLE },
    { id: toUUID('table_3_2'), branchId: toUUID('branch_3a'), restaurantId: toUUID('rest_3'), tableName: 'A2', capacity: 4, status: TableStatus.OCCUPIED }
  ];

  for (const table of tables) {
    await prisma.restaurantTable.create({ data: table });
  }

  // 5. Seed Menu Categories
  const categories = [
    { id: toUUID('cat_1_pasta'), restaurantId: toUUID('rest_1'), name: 'Fresh Pastas', icon: 'Soup', sortOrder: 1, isActive: true },
    { id: toUUID('cat_1_pizza'), restaurantId: toUUID('rest_1'), name: 'Woodfired Pizzas', icon: 'Pizza', sortOrder: 2, isActive: true },
    { id: toUUID('cat_1_sides'), restaurantId: toUUID('rest_1'), name: 'Antipasti & Salads', icon: 'Salad', sortOrder: 3, isActive: true },
    { id: toUUID('cat_1_dessert'), restaurantId: toUUID('rest_1'), name: 'Sweet Desserts', icon: 'IceCream', sortOrder: 4, isActive: true },

    { id: toUUID('cat_2_sushi'), restaurantId: toUUID('rest_2'), name: 'Premium Sushi Rolls', icon: 'Fish', sortOrder: 1, isActive: true },
    { id: toUUID('cat_2_ramen'), restaurantId: toUUID('rest_2'), name: 'Hot Ramen Bowls', icon: 'Soup', sortOrder: 2, isActive: true },
    { id: toUUID('cat_2_dessert'), restaurantId: toUUID('rest_2'), name: 'Traditional Sweets', icon: 'IceCream', sortOrder: 3, isActive: true },

    { id: toUUID('cat_3_burger'), restaurantId: toUUID('rest_3'), name: 'Smash Burgers', icon: 'Flame', sortOrder: 1, isActive: true },
    { id: toUUID('cat_3_sides'), restaurantId: toUUID('rest_3'), name: 'Crispy Sides', icon: 'UtensilsCrossed', sortOrder: 2, isActive: true },
    { id: toUUID('cat_3_drinks'), restaurantId: toUUID('rest_3'), name: 'Craft Shakes', icon: 'CupSoda', sortOrder: 3, isActive: true }
  ];

  for (const cat of categories) {
    await prisma.menuCategory.create({ data: cat });
  }

  // 6. Seed Menu Items
  const menuItems = [
    {
      id: toUUID('item_1_tagliatelle'),
      categoryId: toUUID('cat_1_pasta'),
      restaurantId: toUUID('rest_1'),
      name: 'Truffle Tagliatelle Carbonara',
      description: 'Handmade fresh egg ribbon pasta coated in silky organic egg yolk sauce, double-smoked pancetta, pecorino romano, and shaved black winter truffles.',
      image: 'https://images.unsplash.com/photo-1612874742237-6526221588e3?auto=format&fit=crop&w=600&q=80',
      price: 24.50,
      veg: false,
      popular: true,
      available: true,
      preparationTime: 14,
    },
    {
      id: toUUID('item_1_pesto'),
      categoryId: toUUID('cat_1_pasta'),
      restaurantId: toUUID('rest_1'),
      name: 'Genovese Basil Pesto Gnocchi',
      description: 'Pillowy light potato gnocchi tossed in micro-batch sweet basil pesto, toasted Italian pine nuts, extra virgin olive oil, and premium buffalo burrata.',
      image: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=600&q=80',
      price: 18.50,
      veg: true,
      popular: false,
      available: true,
      preparationTime: 10,
    },
    {
      id: toUUID('item_1_margherita'),
      categoryId: toUUID('cat_1_pizza'),
      restaurantId: toUUID('rest_1'),
      name: 'Woodfired Pizza Margherita D.O.C.',
      description: 'Crafted with San Marzano tomatoes, fresh hand-torn fior di latte mozzarella, fragrant sweet basil, and a drizzle of premium extra virgin olive oil.',
      image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=600&q=80',
      price: 16.00,
      veg: true,
      popular: true,
      available: true,
      preparationTime: 12,
    },
    {
      id: toUUID('item_1_caprese'),
      categoryId: toUUID('cat_1_sides'),
      restaurantId: toUUID('rest_1'),
      name: 'Heirloom Caprese Salad',
      description: 'Thick slices of colorful dry-farmed heirloom tomatoes, fresh mozzarella di bufala, organic micro-basil, aged modena balsamic glaze, and sea salt flakes.',
      image: 'https://images.unsplash.com/photo-1592417817098-8f3d6eb19675?auto=format&fit=crop&w=600&q=80',
      price: 14.00,
      veg: true,
      popular: false,
      available: true,
      preparationTime: 8,
    },
    {
      id: toUUID('item_1_tiramisu'),
      categoryId: toUUID('cat_1_dessert'),
      restaurantId: toUUID('rest_1'),
      name: 'Bistro Espresso Tiramisu',
      description: 'Espresso-soaked ladyfinger biscuits layered with rich organic mascarpone sabayon cream, premium dark rum, and dusted with high-grade Dutch cocoa powder.',
      image: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=600&q=80',
      price: 9.50,
      veg: true,
      popular: true,
      available: true,
      preparationTime: 5,
    },
    {
      id: toUUID('item_2_nigiri'),
      categoryId: toUUID('cat_2_sushi'),
      restaurantId: toUUID('rest_2'),
      name: 'Sake & Maguro Nigiri Platter',
      description: '6-piece premium hand-formed sushi combo: Melt-in-your-mouth Atlantic Salmon (Sake) and Bigeye Tuna (Maguro) over seasoned Koshihikari sushi rice.',
      image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=600&q=80',
      price: 22.00,
      veg: false,
      popular: true,
      available: true,
      preparationTime: 10,
    }
  ];

  for (const item of menuItems) {
    await prisma.menuItem.create({ data: item });
  }

  // 7. Seed Variants & Addons
  await prisma.menuVariant.create({
    data: { id: toUUID('var_1_large'), menuItemId: toUUID('item_1_tagliatelle'), name: 'Grand Portion', price: 6.00 }
  });
  await prisma.menuAddon.create({
    data: { id: toUUID('add_1_truffle'), restaurantId: toUUID('rest_1'), name: 'Extra Shaved Truffle (3g)', price: 8.50 }
  });

  // 8. Seed User Profiles (Bcrypt Hashed)
  const users = [
    {
      id: toUUID('user_super'),
      email: 'superadmin@dinemitras.com',
      fullName: 'Dinemitras Admin',
      phone: '+1 (555) 019-2831',
      role: UserRole.SUPER_ADMIN,
      status: 'active',
      password: 'admin123'
    },
    {
      id: toUUID('user_truffle_admin'),
      email: 'admin@trufflebistro.com',
      fullName: 'Marco Silva',
      phone: '+1 (555) 234-5678',
      role: UserRole.RESTAURANT_ADMIN,
      restaurantId: toUUID('rest_1'),
      status: 'active',
      password: 'truffle123'
    },
    {
      id: toUUID('user_truffle_manager'),
      email: 'manager@trufflebistro.com',
      fullName: 'Sophia Ross',
      phone: '+1 (555) 234-1111',
      role: UserRole.MANAGER,
      restaurantId: toUUID('rest_1'),
      branchId: toUUID('branch_1a'),
      status: 'active',
      password: 'manager123'
    },
    {
      id: toUUID('user_truffle_kitchen'),
      email: 'kitchen@trufflebistro.com',
      fullName: 'Chef Luigi',
      phone: '+1 (555) 234-2222',
      role: UserRole.KITCHEN,
      restaurantId: toUUID('rest_1'),
      branchId: toUUID('branch_1a'),
      status: 'active',
      password: 'kitchen123'
    },
    {
      id: toUUID('user_truffle_waiter'),
      email: 'waiter@trufflebistro.com',
      fullName: 'Gianni Romano',
      phone: '+1 (555) 234-3333',
      role: UserRole.WAITER,
      restaurantId: toUUID('rest_1'),
      branchId: toUUID('branch_1a'),
      status: 'active',
      password: 'waiter123'
    },
    {
      id: toUUID('user_truffle_cashier'),
      email: 'cashier@trufflebistro.com',
      fullName: 'Elena Vance',
      phone: '+1 (555) 234-4444',
      role: UserRole.CASHIER,
      restaurantId: toUUID('rest_1'),
      branchId: toUUID('branch_1a'),
      status: 'active',
      password: 'cashier123'
    }
  ];

  for (const user of users) {
    const hashedPassword = await bcrypt.hash(user.password, 10);
    await prisma.profile.create({
      data: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        role: user.role,
        restaurantId: user.restaurantId || null,
        branchId: user.branchId || null,
        status: user.status,
        passwordHash: hashedPassword,
      }
    });
  }

  console.log('Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
