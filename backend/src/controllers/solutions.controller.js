import {
  createdResponse,
  serverErrorResponse,
  notFoundResponse,
  successResponse,
  badRequestResponse,
} from "../utils/responses.js";
import api from "../config/axios.js";
import Solution from "../models/Solution.js";
import mongoose from "mongoose";

// GET all solutions (from MongoDB)
const getAllSolutions = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return successResponse(res, "Solutions fetched (DB offline)", []);
    }

    const { search = "", offset = 0, limit = 50 } = req.query;
    
    const query = {};
    if (search) {
      query.programName = { $regex: search, $options: 'i' };
    }

    const solutions = await Solution.find(query)
      .skip(Number(offset))
      .limit(Number(limit))
      .sort({ createdAt: -1 });

    const rows = solutions.map(s => ({
      id: s._id,
      programName: s.programName,
      programCreateType: s.programCreateType,
      programWidth: s.programWidth,
      programHeight: s.programHeight,
      status: s.status,
      pages: s.pages,
      createdAt: s.createdAt
    }));

    return successResponse(res, "Solutions fetched successfully", rows);
  } catch (error) {
    console.error("getAllSolutions error:", error.message);
    return serverErrorResponse(res, "An error occurred while fetching the solutions");
  }
};

const getSolution = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return notFoundResponse(res, "Database offline");
    }
    const { id } = req.params;
    const solution = await Solution.findById(id);
    if (!solution) return notFoundResponse(res, "Solution not found");
    return successResponse(res, "Solution fetched successfully", {
      ...solution.toObject(),
      id: solution._id
    });
  } catch (error) {
    console.error("getSolution error:", error.message);
    return serverErrorResponse(res, "An error occurred while fetching the solution");
  }
};

const createSolution = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return serverErrorResponse(res, "Database is offline. Cannot create solution.");
    }
    const { programName, programWidth = 1920, programHeight = 1080, programCreateType = 1, pages } = req.body;
    if (!programName) return badRequestResponse(res, "programName is required");

    const newSolution = new Solution({
      programName,
      programWidth: Number(programWidth),
      programHeight: Number(programHeight),
      programCreateType: Number(programCreateType),
      pages: pages || []
    });

    await newSolution.save();
    return createdResponse(res, "Solution created successfully", {
      id: newSolution._id,
      programName: newSolution.programName,
      programCreateType: newSolution.programCreateType,
      programWidth: newSolution.programWidth,
      programHeight: newSolution.programHeight,
      status: newSolution.status,
      createdAt: newSolution.createdAt
    });
  } catch (error) {
    console.error("createSolution error:", error.message);
    return serverErrorResponse(res, "An error occurred while creating the solution");
  }
};

const updateSolution = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return serverErrorResponse(res, "Database is offline.");
    }
    const { id } = req.params;
    const { programName, programWidth, programHeight, programCreateType, pages } = req.body;
    
    const update = { updatedAt: Date.now() };
    if (programName) update.programName = programName;
    if (programWidth) update.programWidth = Number(programWidth);
    if (programHeight) update.programHeight = Number(programHeight);
    if (programCreateType) update.programCreateType = Number(programCreateType);
    if (pages) update.pages = pages;

    const solution = await Solution.findByIdAndUpdate(id, update, { new: true });
    if (!solution) return notFoundResponse(res, "Solution not found");
    
    return successResponse(res, "Solution updated successfully", {
      ...solution.toObject(),
      id: solution._id
    });
  } catch (error) {
    console.error("updateSolution error:", error.message);
    return serverErrorResponse(res, "An error occurred while updating the solution");
  }
};

const deleteSolution = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return serverErrorResponse(res, "Database is offline.");
    }
    const { id } = req.params;
    const solution = await Solution.findByIdAndDelete(id);
    if (!solution) return notFoundResponse(res, "Solution not found");
    return successResponse(res, "Solution deleted successfully", { id });
  } catch (error) {
    console.error("deleteSolution error:", error.message);
    return serverErrorResponse(res, "An error occurred while deleting the solution");
  }
};

const publishSolution = async (req, res) => {
  try {
    const { programId, playerIds } = req.body;
    if (!programId) return badRequestResponse(res, "programId is required");
    if (!playerIds?.length) return badRequestResponse(res, "playerIds are required");

    let solution = null;
    if (mongoose.connection.readyState === 1) {
      solution = await Solution.findById(programId);
    }
    if (!solution) return notFoundResponse(res, "Solution not found");

    // Build payload for VNNOX POST /v2/player/program/normal
    const vnnoxPages = solution.pages?.length ? solution.pages.map(page => ({
      ...page,
      widgets: page.widgets.map(w => ({
        ...w,
        md5: w.md5 || "00000000000000000000000000000000",
        size: Number(w.size) || 1024
      }))
    })) : [{
      name: solution.programName || "default-page",
      widgets: [{
        zIndex: 1,
        type: "PICTURE",
        url: "https://via.placeholder.com/1920x1080",
        size: 1024,
        md5: "d41d8cd98f00b204e9800998ecf8427e",
        duration: 10000,
        layout: { x: "0%", y: "0%", width: "100%", height: "100%" }
      }]
    }];

    const body = {
      playerIds: playerIds,
      schedule: {
        startDate: new Date().toISOString().split('T')[0],
        endDate: "2099-12-31",
        // Fix: weekDays 0-6 instead of 1-7 (VNNOX error: [7] has not support)
        plans: [{ weekDays: [0, 1, 2, 3, 4, 5, 6], startTime: "00:00:00", endTime: "23:59:59" }]
      },
      pages: vnnoxPages
    };

    const response = await api.post("/v2/player/program/normal", body);
    
    solution.status = 'published';
    await solution.save();

    return successResponse(res, "Solution published successfully", response.data);
  } catch (error) {
    console.error("publishSolution error:", error?.response?.data || error.message);
    const errorMsg = error?.response?.data?.error?.message || error.message;
    return serverErrorResponse(res, `VNNOX Error: ${errorMsg}`);
  }
};

export { getAllSolutions, getSolution, createSolution, updateSolution, deleteSolution, publishSolution };
