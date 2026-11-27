import mongoose from 'mongoose';

const energySourceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Plant name is required'],
      trim: true,
      maxlength: [120, 'Plant name must be at most 120 characters'],
    },
    type: {
      type: String,
      required: [true, 'Source type is required'],
      enum: ['solar', 'wind', 'hydro', 'biomass', 'geothermal', 'other'],
    },
    location: {
      city: { type: String, required: true, trim: true },
      state: { type: String, required: true, trim: true },
      lat: { type: Number, required: true, min: -90, max: 90 },
      lng: { type: Number, required: true, min: -180, max: 180 },
    },
    ratedCapacityMW: {
      type: Number,
      required: [true, 'Rated capacity in MW is required'],
      min: [0.1, 'Rated capacity must be positive'],
    },
    status: {
      type: String,
      enum: ['optimal', 'degraded', 'fault', 'offline'],
      default: 'optimal',
    },
    efficiencyPercent: {
      type: Number,
      default: 88,
      min: 0,
      max: 100,
    },
    lastReadingSource: {
      type: String,
      enum: ['weather_api', 'diurnal_fallback', 'manual_entry', 'simulated'],
      default: 'weather_api',
    },
    manualOverrideUntil: {
      type: Date,
      default: null,
    },
    lastUpdated: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

energySourceSchema.index({ type: 1, status: 1 });

const EnergySource = mongoose.model('EnergySource', energySourceSchema);

export default EnergySource;
