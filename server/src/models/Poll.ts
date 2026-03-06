import { Schema, model, type HydratedDocument } from "mongoose";

export interface PollOption {
  optionId: string;
  text: string;
  votes: number;
}

export interface Poll {
  question: string;
  options: PollOption[];
  durationSeconds: number;
  startedAt: Date;
  endsAt: Date;
  status: "active" | "completed";
  expectedRespondentIds: string[];
  allExpectedAnswered: boolean;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const pollOptionSchema = new Schema(
  {
    optionId: { type: String, required: true },
    text: { type: String, required: true },
    votes: { type: Number, required: true, default: 0 }
  },
  { _id: false }
);

const pollSchema = new Schema(
  {
    question: { type: String, required: true, trim: true },
    options: { type: [pollOptionSchema], validate: [(v: unknown[]) => v.length >= 2, "At least 2 options are required"] },
    durationSeconds: { type: Number, required: true, min: 10, max: 60 },
    startedAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    status: { type: String, enum: ["active", "completed"], required: true, default: "active" },
    expectedRespondentIds: { type: [String], default: [] },
    allExpectedAnswered: { type: Boolean, default: false },
    createdBy: { type: String, default: "Teacher" }
  },
  { timestamps: true }
);

pollSchema.index({ status: 1, startedAt: -1 });

export type PollDocument = HydratedDocument<Poll>;
export const PollModel = model<Poll>("Poll", pollSchema);
