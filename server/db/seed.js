const bcrypt = require('bcryptjs');
const { db } = require('../config/database');
const { initDatabase } = require('./migrations');
require('dotenv').config();

const INITIAL_DISHES = [
  // --- Beverages ---
  {
    name: "Mint Mojito (Welcome Drink)",
    category: "Beverages",
    description: "Refreshing welcome mocktail muddled with garden fresh mint leaves, zesty lime wedges, simple syrup, and chilled sparkling soda.",
    price: 120.00,
    image_url: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Cold Drink (Welcome Drink)",
    category: "Beverages",
    description: "Chilled aerated beverage served over cubed ice with a slice of fresh lemon.",
    price: 60.00,
    image_url: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },

  // --- Starters (Starters, Soups, Salads) ---
  {
    name: "Mix veg crispy",
    category: "Starters",
    description: "Crispy battered seasonal vegetables tossed with roasted garlic, spring onions, and spicy schezwan glaze.",
    price: 220.00,
    image_url: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Dahi kebab",
    category: "Starters",
    description: "Melt-in-mouth spiced hung curd patties with fresh coriander and green chillies, pan-seared to golden perfection.",
    price: 240.00,
    image_url: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Baby corn chilli",
    category: "Starters",
    description: "Tender baby corn fingers wok-tossed with crisp bell peppers, diced onions, and spicy Indo-Chinese chilli garlic sauce.",
    price: 210.00,
    image_url: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Paneer sashlik tikka",
    category: "Starters",
    description: "Succulent paneer cubes skewered with crunchy capsicum, tomatoes, and onions, marinated in tandoori spices and char-grilled.",
    price: 260.00,
    image_url: "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Fish finger",
    category: "Starters",
    description: "Crisp crumb-coated delicate fish batons seasoned with herbs and lemon pepper, served with tangy tartar dip.",
    price: 310.00,
    image_url: "https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Chicken chilli",
    category: "Starters",
    description: "Boneless chicken pieces wok-tossed in a dark soy and fiery green chilli sauce with crunchy capsicum.",
    price: 280.00,
    image_url: "https://images.unsplash.com/photo-1525755662778-989d0524087e?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Chicken malai tikka",
    category: "Starters",
    description: "Creamy boneless chicken kebabs marinated in rich cream, cashew paste, mild cardamom, and grilled in clay tandoor.",
    price: 320.00,
    image_url: "https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Veg Hot n Sour (Soup)",
    category: "Starters",
    description: "Piping hot aromatic broth laden with finely chopped vegetables, mushrooms, and balanced sour and spicy notes.",
    price: 140.00,
    image_url: "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Chicken Hot n Sour (Soup)",
    category: "Starters",
    description: "Classic rich spicy and sour soup infused with shredded chicken, whisked egg ribbons, and scallions.",
    price: 160.00,
    image_url: "https://images.unsplash.com/photo-1607528971899-2e89e6c0ec69?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Green Salad (Salad)",
    category: "Starters",
    description: "Crisp and fresh slices of cucumber, juicy tomatoes, onions, carrots, and green chillies sprinkled with chaat masala.",
    price: 90.00,
    image_url: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Kimchi Salad (Salad)",
    category: "Starters",
    description: "Spicy and tangy fermented Napa cabbage salad tossed with Korean red pepper, garlic, and toasted sesame.",
    price: 130.00,
    image_url: "https://images.unsplash.com/photo-1583032015879-66c3c58e72c8?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Sprouted Salad (Salad)",
    category: "Starters",
    description: "Nutritious mix of sprouted green moong and black gram with finely diced onions, tomatoes, and lemon cumin dressing.",
    price: 110.00,
    image_url: "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },

  // --- Main Course (Curries, Rice & Noodles, Breads, Raita) ---
  {
    name: "Paneer lababdaar",
    category: "Main Courses",
    description: "Fresh cottage cheese cubes in a luscious tomato and cashew nut gravy infused with kasuri methi and butter.",
    price: 290.00,
    image_url: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Mushroom garlic masala",
    category: "Main Courses",
    description: "Tender button mushrooms tossed with roasted garlic cloves and slow-simmered in an onion-tomato spicy masala.",
    price: 260.00,
    image_url: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Punjabi chola masala",
    category: "Main Courses",
    description: "Authentic Amritsari chickpeas cooked in a dark, robust gravy scented with dry pomegranate seeds and whole spices.",
    price: 220.00,
    image_url: "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Dahi methi masala",
    category: "Main Courses",
    description: "A soothing and aromatic preparation cooked with rich spiced yogurt and fragrant fresh fenugreek leaves.",
    price: 230.00,
    image_url: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Veg manchurian",
    category: "Main Courses",
    description: "Golden fried vegetable balls drenched in a savory, aromatic Indo-Chinese dark garlic and coriander gravy.",
    price: 240.00,
    image_url: "https://images.unsplash.com/photo-1625398407796-82650a8c135f?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Dal tadka in ghee",
    category: "Main Courses",
    description: "Yellow lentils cooked to a creamy texture and tempered in fragrant desi cow ghee with cumin, garlic, and red chillies.",
    price: 190.00,
    image_url: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Chicken hydrabadi",
    category: "Main Courses",
    description: "Rich and royal Nizami chicken curry enriched with ground coconut, mint, coriander, and aromatic spices.",
    price: 340.00,
    image_url: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Egg masala",
    category: "Main Courses",
    description: "Boiled eggs shallow-fried and cooked in an onion, ginger, tomato, and garam masala spiced thick gravy.",
    price: 210.00,
    image_url: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Fish fry",
    category: "Main Courses",
    description: "Fresh river fish fillets coated in seasoned coastal spices and shallow-fried till crisp on the outside and tender inside.",
    price: 360.00,
    image_url: "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Corn fried Rice (Noodles and Rice)",
    category: "Main Courses",
    description: "Wok-tossed long-grain basmati rice mixed with juicy sweet corn, diced spring onions, and oriental seasoning.",
    price: 210.00,
    image_url: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Veg Pulao (Noodles and Rice)",
    category: "Main Courses",
    description: "Fragrant basmati rice gently cooked with garden vegetables, green peas, and whole aromatic Indian spices.",
    price: 220.00,
    image_url: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Veg Noodles (Noodles and Rice)",
    category: "Main Courses",
    description: "Stir-fried wheat noodles tossed with shredded cabbage, carrots, bell peppers, soy sauce, and mild spices.",
    price: 190.00,
    image_url: "https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Butter Naan (Bread)",
    category: "Main Courses",
    description: "Soft and fluffy leavened white flour flatbread freshly roasted in the tandoor and brushed generously with butter.",
    price: 50.00,
    image_url: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Laccha Paratha (Bread)",
    category: "Main Courses",
    description: "Traditional flaky layered whole wheat bread cooked crisp in tandoor with ghee.",
    price: 55.00,
    image_url: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Tandoori Roti (Bread)",
    category: "Main Courses",
    description: "Wholesome, healthy whole wheat flatbread freshly baked against the clay walls of the tandoor.",
    price: 30.00,
    image_url: "https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Onion Kulcha (Bread)",
    category: "Main Courses",
    description: "Tandoori baked kulcha bread generously stuffed with spiced onions, green chillies, and fresh herbs.",
    price: 65.00,
    image_url: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Raita",
    category: "Main Courses",
    description: "Cooling whisked fresh yogurt seasoned with roasted cumin powder, black salt, and crunchy boondi.",
    price: 80.00,
    image_url: "https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },

  // --- Desserts (Desserts & Ice-Cream) ---
  {
    name: "Gulab Jamun",
    category: "Desserts",
    description: "Warm, soft khoya dumplings gently fried and immersed in fragrant cardamom and saffron scented sugar syrup.",
    price: 90.00,
    image_url: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Rasbhari",
    category: "Desserts",
    description: "Classic tender cottage cheese spheres steeped in light, chilled cardamom syrup.",
    price: 100.00,
    image_url: "https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Gajar halwa",
    category: "Desserts",
    description: "Slow-cooked grated seasonal red carrots in pure ghee, condensed milk, mawa, and garnished with roasted cashews.",
    price: 130.00,
    image_url: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Chocolate (Ice-Cream)",
    category: "Desserts",
    description: "Rich and creamy Belgian chocolate ice cream prepared from pure dairy milk.",
    price: 90.00,
    image_url: "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Strawberry (Ice-Cream)",
    category: "Desserts",
    description: "Smooth, luscious strawberry ice cream made with real strawberry pulp.",
    price: 90.00,
    image_url: "https://images.unsplash.com/photo-1560008581-09826d1de69e?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Butter scotch (Ice-Cream)",
    category: "Desserts",
    description: "Sweet creamy butterscotch ice cream filled with delightful crunchies and caramel drizzle.",
    price: 95.00,
    image_url: "https://images.unsplash.com/photo-1570197788417-0e82375c9371?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Kesar Badam kulfi (Ice-Cream)",
    category: "Desserts",
    description: "Traditional frozen dairy dessert rich with royal saffron strands and crushed almonds.",
    price: 110.00,
    image_url: "https://images.unsplash.com/photo-1505394033641-40c6ad1178d7?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },
  {
    name: "Brownie (Listed under Ice-Cream)",
    category: "Desserts",
    description: "Fudgy warm chocolate walnut brownie served alongside a scoop of vanilla ice cream.",
    price: 140.00,
    image_url: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=800&q=80",
    is_available: true
  },

  // --- Chef's Specials ---
  {
    name: "Chef special chicken",
    category: "Chef's Specials",
    description: "Our head chef's prized specialty: juicy chicken slow-simmered in a royal secret spice blend, rich cashew nut gravy, and saffron essence.",
    price: 380.00,
    image_url: "https://images.unsplash.com/photo-1588166524941-3bf61a9c41db?auto=format&fit=crop&w=800&q=80",
    is_available: true
  }
];

async function seed(options = { force: false }) {
  await initDatabase();

  // Check and seed admin
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@restaurant.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
  const adminName = process.env.ADMIN_NAME || 'Executive Chef / Admin';

  const existingAdmin = await db('users').where({ email: adminEmail }).first();
  if (!existingAdmin) {
    const password_hash = await bcrypt.hash(adminPassword, 10);
    await db('users').insert({
      email: adminEmail,
      password_hash,
      role: 'admin',
      name: adminName
    });
    console.log(`✓ Seeded default admin user: ${adminEmail}`);
  } else {
    console.log(`ℹ Admin user already exists: ${adminEmail}`);
  }

  // Check and seed kitchen user
  const kitchenEmail = process.env.KITCHEN_EMAIL || 'kitchen@restaurant.com';
  const kitchenPassword = process.env.KITCHEN_PASSWORD || 'kitchen123';
  const existingKitchen = await db('users').where({ email: kitchenEmail }).first();
  if (!existingKitchen) {
    const kitchen_hash = await bcrypt.hash(kitchenPassword, 10);
    await db('users').insert({
      email: kitchenEmail,
      password_hash: kitchen_hash,
      role: 'kitchen',
      name: 'Kitchen Expeditor / Chef'
    });
    console.log(`✓ Seeded default kitchen user: ${kitchenEmail}`);
  }

  // Check and seed dishes
  const count = await db('dishes').count('id as count').first();
  const dishCount = Number(count.count || count['count'] || 0);

  if (dishCount === 0 || options.force) {
    if (options.force) {
      // Clear old dummy booking items & bookings safely first to avoid foreign key issues
      await db('booking_items').del();
      await db('bookings').del();
      await db('dishes').del();
    }
    for (const dish of INITIAL_DISHES) {
      await db('dishes').insert(dish);
    }
    console.log(`✓ Seeded ${INITIAL_DISHES.length} restaurant dishes`);
  } else {
    console.log(`ℹ Dishes table already populated (${dishCount} dishes)`);
  }
}

if (require.main === module) {
  seed({ force: true })
    .then(() => {
      console.log('Database initialization & seeding finished successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Error during seeding:', err);
      process.exit(1);
    });
}

module.exports = { seed, INITIAL_DISHES };
