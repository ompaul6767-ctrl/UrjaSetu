import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Alert from '../models/Alert.model.js';
import EnergySource from '../models/EnergySource.model.js';
import Telemetry from '../models/Telemetry.model.js';
import User from '../models/User.model.js';
import { DEFAULT_PLANTS, generate24hHistory } from '../services/telemetry.service.js';

const DEMO_USERS = [
  {
    name: 'Arjun Mehta (Grid Operator)',
    email: 'operator@techforce.dev',
    password: 'Operator@1234',
    role: 'operator',
  },
  {
    name: 'Priya Nair (Plant Manager)',
    email: 'manager@techforce.dev',
    password: 'Manager@1234',
    role: 'manager',
  },
];

async function seed() {
  try {
    await connectDB({ retries: 2, retryDelayMs: 2000 });

    // 1. Upsert demo users
    const salt = await bcrypt.genSalt(10);
    for (const demoUser of DEMO_USERS) {
      const passwordHash = await bcrypt.hash(demoUser.password, salt);
      await User.findOneAndUpdate(
        { email: demoUser.email },
        {
          $set: {
            name: demoUser.name,
            passwordHash,
            role: demoUser.role,
          },
        },
        { upsert: true, new: true }
      );
      console.log(`[Seed] User ready: ${demoUser.email} (${demoUser.role})`);
    }

    // 2. Reset plants, 24h telemetry, and sample alerts for a clean hackathon demo state
    await Promise.all([
      Alert.deleteMany({}),
      Telemetry.deleteMany({}),
      EnergySource.deleteMany({}),
    ]);

    const sources = await EnergySource.insertMany(DEFAULT_PLANTS);
    const telemetryCount = await generate24hHistory(sources);

    const solarPlant = sources.find((s) => s.type === 'solar');
    const windPlant = sources.find((s) => s.type === 'wind');

    const sampleAlerts = [
      {
        sourceId: solarPlant._id,
        severity: 'warning',
        title: 'Panel Soiling Advisory — String 4',
        description: `Optical sensor check indicates mild dust accumulation on ${solarPlant.name}; schedule automated dry-cleaning.`,
        status: 'active',
      },
      {
        sourceId: windPlant._id,
        severity: 'info',
        title: 'Yaw Alignment Optimization Completed',
        description: `Automated nacelle yaw calibration improved ${windPlant.name} wake recovery by 2.4%.`,
        status: 'active',
      },
    ];

    await Alert.insertMany(sampleAlerts);

    console.log(
      `[Seed] Seeded ${sources.length} renewable plants, ${telemetryCount} 24h telemetry points, and ${sampleAlerts.length} alerts.`
    );
    console.log('[Seed] Operator -> operator@techforce.dev / Operator@1234');
    console.log('[Seed] Manager  -> manager@techforce.dev / Manager@1234');
  } catch (err) {
    console.error('[Seed] Failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
