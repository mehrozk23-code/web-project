import mongoose from "mongoose";

const registrationSchema = new mongoose.Schema(
  {
    participant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true
    },
    registrationType: {
      type: String,
      enum: ["Workshop", "Competition"],
      required: true
    },
    teamName: {
      type: String,
      trim: true
    }
  },
  { timestamps: true }
);

registrationSchema.index(
  { participant: 1, event: 1 },
  { unique: true }
);

const Registration = mongoose.model(
  "Registration",
  registrationSchema
);

export default Registration;