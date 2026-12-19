import { Schema, model } from "mongoose";
export const User = model(
  "User",
  new Schema(
    {
      name: { type: String, required: true },
      email: { type: String, unique: true, required: true },
      hash: { type: String, required: true },
    },
    { timestamps: true },
  ),
);
export const Task = model(
  "Task",
  new Schema(
    {
      owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
      title: { type: String, required: true },
      subject: String,
      date: String,
      time: String,
      done: Boolean,
      steps: [{ _id: false, text: String, done: Boolean }],
    },
    { timestamps: true },
  ).index({ owner: 1, date: 1, time: 1 }),
);
