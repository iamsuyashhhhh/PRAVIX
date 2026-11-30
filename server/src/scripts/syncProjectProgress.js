
import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/database.js";
import Project from "../models/Project.js";
import Task from "../models/Task.js";

const syncProjectProgress = async () => {
  try {
    await connectDB();

    const projects = await Project.find().select("_id").lean();

    const taskStats = await Task.aggregate([
      {
        $group: {
          _id: "$project",
          totalTasks: { $sum: 1 },
          completedTasks: {
            $sum: {
              $cond: [{ $eq: ["$status", "completed"] }, 1, 0],
            },
          },
        },
      },
    ]);

    const statsMap = new Map(
      taskStats.map((item) => [item._id.toString(), item])
    );

    const operations = projects.map((project) => {
      const stats = statsMap.get(project._id.toString());

      const totalTasks = stats?.totalTasks || 0;
      const completedTasks = stats?.completedTasks || 0;

      const progress =
        totalTasks === 0
          ? 0
          : Math.round((completedTasks / totalTasks) * 100);

      return {
        updateOne: {
          filter: { _id: project._id },
          update: { $set: { progress } },
        },
      };
    });

    if (operations.length > 0) {
      await Project.bulkWrite(operations);
    }

    console.log("Project progress synchronization completed.");
    console.log(`Projects updated: ${projects.length}`);
  } catch (error) {
    console.error("Project progress synchronization failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

syncProjectProgress();
