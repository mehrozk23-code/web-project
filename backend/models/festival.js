
import mongoose from "mongoose";

const festivalSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },

    firstDate: {
      type: Date,
      required: true
    },

    festivalClock: {
      type: Date,
      required: true
    },

    datesLocked: {
      type: Boolean,
      default: false
    },

    isConfigured: {
      type: Boolean,
      default: false
    },

    configuredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }
  },
  { timestamps: true }
);

const Festival = mongoose.model("Festival", festivalSchema);

export default Festival;
