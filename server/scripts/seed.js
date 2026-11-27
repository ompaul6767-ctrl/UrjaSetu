import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.model.js';

const DEMO_USER = {
  name: 'TechForce Demo',
  email: 'demo@techforce.dev',
  password: 'Demo@1234',
  role: 'user',
};

async function seed() {
  try {
    await connectDB({ retries: 2, retryDelayMs: 2000 });

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(DEMO_USER.password, salt);

    const existing = await User.findOne({ email: DEMO_USER.email });

    if (existing) {
      existing.name = DEMO_USER.name;
      existing.passwordHash = passwordHash;
      existing.role = DEMO_USER.role;
      await existing.save();
      console.log(`[Seed] Updated demo user: ${DEMO_USER.email}`);
    } else {
      await User.create({
        name: DEMO_USER.name,
        email: DEMO_USER.email,
        passwordHash,
        role: DEMO_USER.role,
      });
      console.log(`[Seed] Created demo user: ${DEMO_USER.email}`);
    }

    console.log('[Seed] Credentials -> email:', DEMO_USER.email, '| password:', DEMO_USER.password);
  } catch (err) {
    console.error('[Seed] Failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
