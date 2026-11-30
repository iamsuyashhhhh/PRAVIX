import Counter from "../models/Counter.js";

export const generateTaskId = async () => {
  const counter = await Counter.findByIdAndUpdate(
    "taskId",
    { $inc: { sequence: 1 } },
    { returnDocument: "after", upsert: true }
  );

  return `TSK${String(counter.sequence).padStart(3, "0")}`;
};