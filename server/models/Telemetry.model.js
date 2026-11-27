import mongoose from 'mongoose';

const telemetrySchema = new mongoose.Schema(
  {
    sourceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EnergySource',
      required: true,
      index: true,
    },
    sourceType: {
      type: String,
      required: true,
      enum: ['solar', 'wind', 'hydro', 'biomass', 'geothermal', 'other'],
    },
    outputMW: {
      type: Number,
      required: true,
      min: 0,
    },
    expectedOutputMW: {
      type: Number,
      default: 0,
      min: 0,
    },
    efficiencyPercent: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    readingSource: {
      type: String,
      enum: ['weather_api', 'diurnal_fallback', 'manual_entry', 'simulated'],
      default: 'weather_api',
    },
    gridFrequencyHz: {
      type: Number,
      default: 50.0,
    },
    weatherContext: {
      irradianceWm2: { type: Number, default: 0 },
      windSpeedMs: { type: Number, default: 0 },
      temperatureC: { type: Number, default: 25 },
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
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

telemetrySchema.index({ sourceId: 1, timestamp: -1 });
telemetrySchema.index({ timestamp: -1, sourceType: 1 });

const Telemetry = mongoose.model('Telemetry', telemetrySchema);

export default Telemetry;
