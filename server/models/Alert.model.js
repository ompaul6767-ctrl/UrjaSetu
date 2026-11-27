import mongoose from 'mongoose';

const alertSchema = new mongoose.Schema(
  {
    sourceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EnergySource',
      required: true,
      index: true,
    },
    severity: {
      type: String,
      required: true,
      enum: ['critical', 'warning', 'info'],
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    aiDiagnosis: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['active', 'acknowledged', 'resolved'],
      default: 'active',
    },
    createdAt: {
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

const Alert = mongoose.model('Alert', alertSchema);

export default Alert;
