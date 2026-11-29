const { db } = require('../config/database');

async function initDatabase() {
  // 1. Users table (Admin, Kitchen, and Customer accounts)
  const hasUsers = await db.schema.hasTable('users');
  if (!hasUsers) {
    await db.schema.createTable('users', (table) => {
      table.increments('id').primary();
      table.string('email', 255).notNullable().unique();
      table.string('password_hash', 255).notNullable();
      table.string('role', 50).notNullable().defaultTo('customer'); // customer, kitchen, admin
      table.string('name', 255);
      table.string('phone', 50);
      table.text('default_address');
      table.timestamp('created_at').defaultTo(db.fn.now());
    });
    console.log('✓ Created users table');
  } else {
    const hasPhone = await db.schema.hasColumn('users', 'phone');
    if (!hasPhone) {
      await db.schema.table('users', (table) => {
        table.string('phone', 50);
      });
    }
    const hasAddress = await db.schema.hasColumn('users', 'default_address');
    if (!hasAddress) {
      await db.schema.table('users', (table) => {
        table.text('default_address');
      });
    }
  }

  // 2. Dishes table
  const hasDishes = await db.schema.hasTable('dishes');
  if (!hasDishes) {
    await db.schema.createTable('dishes', (table) => {
      table.increments('id').primary();
      table.string('name', 255).notNullable();
      table.text('description');
      table.string('category', 100).defaultTo('Mains');
      table.decimal('price', 10, 2).notNullable();
      table.string('image_url', 1000);
      table.boolean('is_available').notNullable().defaultTo(true);
      table.timestamp('created_at').defaultTo(db.fn.now());
      table.timestamp('updated_at').defaultTo(db.fn.now());
    });
    console.log('✓ Created dishes table');
  }

  // 3. Bookings / Orders table
  const hasBookings = await db.schema.hasTable('bookings');
  if (!hasBookings) {
    await db.schema.createTable('bookings', (table) => {
      table.increments('id').primary();
      table.integer('user_id').unsigned().nullable().references('id').inTable('users').onDelete('SET NULL');
      table.string('booking_reference', 50).notNullable().unique();
      table.string('order_type', 50).defaultTo('delivery'); // delivery, pickup, dine_in
      table.string('customer_name', 255).notNullable();
      table.string('customer_email', 255).notNullable();
      table.string('customer_phone', 50);
      table.string('table_number', 50);
      table.text('delivery_address');
      table.string('payment_method', 50).defaultTo('cash_on_delivery');
      table.string('requested_date', 50).notNullable().defaultTo('Today');
      table.string('requested_time', 50).notNullable().defaultTo('ASAP');
      table.text('special_notes');
      table.string('status', 50).notNullable().defaultTo('new'); // new, preparing, ready, completed, cancelled, confirmed
      table.decimal('total_amount', 10, 2).notNullable().defaultTo(0);
      table.string('notification_status', 50).notNullable().defaultTo('pending'); // pending, sent, failed
      table.integer('notification_retries').defaultTo(0);
      table.timestamp('notification_last_attempt_at');
      table.text('notification_error');
      table.timestamp('created_at').defaultTo(db.fn.now());
      table.timestamp('updated_at').defaultTo(db.fn.now());
    });
    console.log('✓ Created bookings/orders table');
  } else {
    // Check and add missing columns if upgrading an existing database
    const hasUserId = await db.schema.hasColumn('bookings', 'user_id');
    if (!hasUserId) {
      await db.schema.table('bookings', (table) => {
        table.integer('user_id').unsigned().nullable().references('id').inTable('users').onDelete('SET NULL');
      });
    }
    const hasOrderType = await db.schema.hasColumn('bookings', 'order_type');
    if (!hasOrderType) {
      await db.schema.table('bookings', (table) => {
        table.string('order_type', 50).defaultTo('delivery');
      });
    }
    const hasDeliveryAddress = await db.schema.hasColumn('bookings', 'delivery_address');
    if (!hasDeliveryAddress) {
      await db.schema.table('bookings', (table) => {
        table.text('delivery_address');
      });
    }
    const hasPaymentMethod = await db.schema.hasColumn('bookings', 'payment_method');
    if (!hasPaymentMethod) {
      await db.schema.table('bookings', (table) => {
        table.string('payment_method', 50).defaultTo('cash_on_delivery');
      });
    }
    const hasTableNumber = await db.schema.hasColumn('bookings', 'table_number');
    if (!hasTableNumber) {
      await db.schema.table('bookings', (table) => {
        table.string('table_number', 50);
      });
    }
  }

  // 4. Booking / Order Items table (with snapshots)
  const hasBookingItems = await db.schema.hasTable('booking_items');
  if (!hasBookingItems) {
    await db.schema.createTable('booking_items', (table) => {
      table.increments('id').primary();
      table.integer('booking_id').unsigned().notNullable()
        .references('id').inTable('bookings').onDelete('CASCADE');
      table.integer('dish_id').unsigned().nullable()
        .references('id').inTable('dishes').onDelete('SET NULL');
      table.string('dish_name_at_booking', 255).notNullable();
      table.decimal('unit_price_at_booking', 10, 2).notNullable();
      table.integer('quantity').notNullable().defaultTo(1);
      table.decimal('subtotal', 10, 2).notNullable();
    });
    console.log('✓ Created booking_items table');
  }

  // 5. Notification Logs table
  const hasNotificationLogs = await db.schema.hasTable('notification_logs');
  if (!hasNotificationLogs) {
    await db.schema.createTable('notification_logs', (table) => {
      table.increments('id').primary();
      table.integer('booking_id').unsigned().nullable();
      table.string('recipient_email', 255).notNullable();
      table.string('subject', 255).notNullable();
      table.string('status', 50).notNullable(); // SENT, FAILED
      table.text('error_message');
      table.integer('attempt_number').defaultTo(1);
      table.text('preview_body');
      table.timestamp('created_at').defaultTo(db.fn.now());
    });
    console.log('✓ Created notification_logs table');
  }

  // 6. Audit Logs table
  const hasAuditLogs = await db.schema.hasTable('audit_logs');
  if (!hasAuditLogs) {
    await db.schema.createTable('audit_logs', (table) => {
      table.increments('id').primary();
      table.integer('user_id').unsigned().nullable();
      table.string('user_email', 255);
      table.string('action', 100).notNullable();
      table.string('target_type', 50);
      table.string('target_id', 50);
      table.text('details');
      table.timestamp('created_at').defaultTo(db.fn.now());
    });
    console.log('✓ Created audit_logs table');
  }
}

module.exports = { initDatabase };
