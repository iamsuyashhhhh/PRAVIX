import Counter from "../models/Counter.js";
export const generateEmployeeId = async () => {
  const counter = await Counter.findByIdAndUpdate(
    "employeeId",
    { $inc: { sequence: 1 } },
    { new: true, upsert: true }
  );

  return `PRV${String(counter.sequence).padStart(3, "0")}`;
};
