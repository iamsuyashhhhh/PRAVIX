
import mongoose from "mongoose";

const segmentSchema = new mongoose.Schema(
  {
    startedAt: {
      type: Date,
      required: true,
    },
    endedAt: {
      type: Date,
      default: null,
    },
    durationSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { _id: false }
);

const timeLogSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: true,
    },
    status: {
      type: String,
      enum: ["running", "paused", "stopped"],
      default: "running",
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    startedAt: {
      type: Date,
      required: true,
    },
    endedAt: {
      type: Date,
      default: null,
    },
    lastHeartbeatAt: {
      type: Date,
      default: null,
    },
    activeSegmentStartedAt: {
      type: Date,
      default: null,
    },
    segments: {
      type: [segmentSchema],
      default: [],
    },
    totalSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
    hourlyRateSnapshot: {
      type: Number,
      required: true,
      min: 0,
    },
    totalCost: {
      type: Number,
      default: 0,
      min: 0,
    },
    interruptionReason: {
      type: String,
      enum: ["connection_lost", "manual_pause", "manual_stop", null],
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

timeLogSchema.index(
  { employee: 1 },
  {
    unique: true,
    partialFilterExpression: { isActive: true },
  }
);

const TimeLog = mongoose.model("TimeLog", timeLogSchema);

export default TimeLog;
