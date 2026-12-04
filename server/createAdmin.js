// npm run seed:admin
// Creates the administrator account (or resets its password and role) from
// ADMIN_EMAIL / ADMIN_PASSWORD. Does not touch events or categories.
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const User = require('./models/User');

(async () => {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || !password) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must both be set (in .env or the container environment).');
  }
  if (password.length < 8) throw new Error('ADMIN_PASSWORD must be at least 8 characters.');

  await connectDB();
  const admin = await User.findOneAndUpdate(
    { email },
    { $set: { name: process.env.ADMIN_NAME || 'Administrator', role: 'admin', passwordHash: await bcrypt.hash(password, 12) } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  console.log(`Admin account ready: ${admin.email} (role: ${admin.role})`);
  console.log('Log in with the ADMIN_EMAIL and ADMIN_PASSWORD values from your environment.');
  await mongoose.disconnect();
})().catch(err => {
  console.error(err.message);
  process.exit(1);
});
