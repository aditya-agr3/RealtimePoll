import { Schema, model } from "mongoose";

const voteSchema = new Schema(
  {
    pollId: { type: Schema.Types.ObjectId, ref: "Poll", required: true, index: true },
    studentSessionId: { type: String, required: true },
    studentName: { type: String, required: true },
    optionId: { type: String, required: true },
    submittedAt: { type: Date, required: true, default: Date.now }
  },
  { timestamps: true }
);

voteSchema.index({ pollId: 1, studentSessionId: 1 }, { unique: true });

export const VoteModel = model("Vote", voteSchema);
