
import Counter from "../models/Counter.js";

export const generateProjectId = async () => {
  const counter = await Counter.findByIdAndUpdate(
    "projectId",
    { $inc: { sequence: 1 } },
    { returnDocument: "after", upsert: true }
  );

  return `PRJ${String(counter.sequence).padStart(3, "0")}`;
};
