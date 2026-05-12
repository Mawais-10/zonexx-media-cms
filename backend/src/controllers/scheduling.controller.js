import {
  serverErrorResponse,
  successResponse,
  badRequestResponse,
  createdResponse,
  notFoundResponse,
} from "../utils/responses.js";
import api from "../config/axios.js";
import { readSchedules, writeSchedules, generateId } from "../db/store.js";
import Solution from "../models/Solution.js";
import mongoose from "mongoose";

// GET all schedules
const getAllSchedules = async (req, res) => {
  try {
    const schedules = readSchedules();
    return successResponse(res, "Schedules fetched successfully", schedules);
  } catch (error) {
    console.error("getAllSchedules error:", error.message);
    return serverErrorResponse(res, "An error occurred while fetching schedules");
  }
};

// GET single schedule
const getSchedule = async (req, res) => {
  try {
    const { id } = req.params;
    const schedules = readSchedules();
    const schedule = schedules.find((s) => s.id === id);
    if (!schedule) return notFoundResponse(res, "Schedule not found");
    return successResponse(res, "Schedule fetched successfully", schedule);
  } catch (error) {
    console.error("getSchedule error:", error.message);
    return serverErrorResponse(res, "An error occurred while fetching the schedule");
  }
};

// Helper: Build VNNOX pages payload from solution
const buildVnnoxPages = (solution) => {
  if (!solution.pages?.length) return [];

  return solution.pages.map((page, idx) => ({
    name: page.name || `Page ${idx + 1}`,
    repeatCount: page.repeatCount || 1,

    // Include per-page schedules if they exist (Validity Range)
    ...(page.schedules && page.schedules.length > 0 && {
      schedules: page.schedules.map(s => ({
        startDate: s.startDate,
        endDate: s.endDate,
        plans: s.plans.map(p => ({
          weekDays: p.weekDays,
          startTime: p.startTime,
          endTime: p.endTime,
        }))
      }))
    }),

    widgets: page.widgets.map((w, wIdx) => ({
      zIndex: w.zIndex || (wIdx + 1),
      name: w.name || '',
      type: w.type,
      url: w.url,
      md5: w.md5,
      size: Number(w.size),
      duration: w.type === 'VIDEO' ? 0 : (w.duration || 15000),
      layout: w.layout || { x: '0%', y: '0%', width: '100%', height: '100%' },
      inAnimation: {
        type: w.inAnimation?.type || 'NONE',
        duration: w.inAnimation?.duration || 1000,
      },
    })),
  }));
};

// POST create schedule + publish to VNNOX
const createSchedule = async (req, res) => {
  try {
    const { scheduleName, programId, playerIds, startTime, endTime, repeatType = "once" } = req.body;
    if (!scheduleName?.trim()) return badRequestResponse(res, "scheduleName is required");
    if (!programId) return badRequestResponse(res, "programId is required");
    if (!playerIds?.length) return badRequestResponse(res, "playerIds are required");

    let solution = null;
    if (mongoose.connection.readyState === 1) {
      solution = await Solution.findById(programId);
    }
    if (!solution) return notFoundResponse(res, "Solution not found");

    const vnnoxPages = buildVnnoxPages(solution);

    if (!vnnoxPages.length || !vnnoxPages.some(p => p.widgets.length > 0)) {
      return badRequestResponse(res, "Solution must have at least one page with widgets to publish");
    }

    const vnnoxPayload = {
      playerIds: playerIds,
      schedule: {
        startDate: startTime ? startTime.split('T')[0] : new Date().toISOString().split('T')[0],
        endDate: endTime ? endTime.split('T')[0] : "2060-12-31",
        plans: [{ 
          weekDays: [0, 1, 2, 3, 4, 5, 6],
          startTime: startTime ? startTime.split('T')[1]?.substring(0,8) || "00:00:00" : "00:00:00", 
          endTime: endTime ? endTime.split('T')[1]?.substring(0,8) || "23:59:59" : "23:59:59" 
        }]
      },
      pages: vnnoxPages
    };

    let publishResult = null;
    let publishStatus = "pending";
    try {
      const publishResponse = await api.post("/v2/player/program/normal", vnnoxPayload);
      publishResult = publishResponse.data;
      publishStatus = "published";
    } catch (pubError) {
      console.error("VNNOX publish error:", pubError?.response?.data || pubError.message);
      publishStatus = "failed";
      publishResult = pubError?.response?.data || { error: pubError.message };
    }

    const schedules = readSchedules();
    const newSchedule = {
      id: generateId(),
      scheduleName: scheduleName.trim(),
      programId,
      playerIds,
      startTime: startTime || new Date().toISOString(),
      endTime: endTime || null,
      repeatType,
      status: publishStatus,
      publishResult,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    schedules.push(newSchedule);
    writeSchedules(schedules);

    return createdResponse(res, `Schedule created (${publishStatus})`, newSchedule);
  } catch (error) {
    console.error("createSchedule error:", error.message);
    return serverErrorResponse(res, "An error occurred while creating the schedule");
  }
};

// PUT update schedule
const updateSchedule = async (req, res) => {
  try {
    const { id } = req.params;
    const schedules = readSchedules();
    const index = schedules.findIndex((s) => s.id === id);
    if (index === -1) return notFoundResponse(res, "Schedule not found");

    const { scheduleName, programId, playerIds, startTime, endTime, repeatType, status } = req.body;
    if (scheduleName) schedules[index].scheduleName = scheduleName.trim();
    if (programId) schedules[index].programId = programId;
    if (playerIds) schedules[index].playerIds = playerIds;
    if (startTime) schedules[index].startTime = startTime;
    if (endTime !== undefined) schedules[index].endTime = endTime;
    if (repeatType) schedules[index].repeatType = repeatType;
    if (status) schedules[index].status = status;
    schedules[index].updatedAt = new Date().toISOString();

    writeSchedules(schedules);
    return successResponse(res, "Schedule updated successfully", schedules[index]);
  } catch (error) {
    console.error("updateSchedule error:", error.message);
    return serverErrorResponse(res, "An error occurred while updating the schedule");
  }
};

// DELETE schedule
const deleteSchedule = async (req, res) => {
  try {
    const { id } = req.params;
    const schedules = readSchedules();
    const index = schedules.findIndex((s) => s.id === id);
    if (index === -1) return notFoundResponse(res, "Schedule not found");

    schedules.splice(index, 1);
    writeSchedules(schedules);
    return successResponse(res, "Schedule deleted successfully");
  } catch (error) {
    console.error("deleteSchedule error:", error.message);
    return serverErrorResponse(res, "An error occurred while deleting the schedule");
  }
};

// POST publish now
const publishNow = async (req, res) => {
  try {
    const { programId, playerIds, globalSchedule } = req.body;
    if (!programId) return badRequestResponse(res, "programId is required");
    if (!playerIds?.length) return badRequestResponse(res, "playerIds are required");

    let solution = null;
    if (mongoose.connection.readyState === 1) {
      solution = await Solution.findById(programId);
    }
    if (!solution) return notFoundResponse(res, "Solution not found");

    const vnnoxPages = buildVnnoxPages(solution);

    if (!vnnoxPages.length || !vnnoxPages.some(p => p.widgets.length > 0)) {
      return badRequestResponse(res, "Solution must have at least one page with widgets to publish");
    }

    const schedule = globalSchedule || {
      startDate: new Date().toISOString().split('T')[0],
      endDate: "2060-12-31",
      plans: [{ weekDays: [0, 1, 2, 3, 4, 5, 6], startTime: "00:00:00", endTime: "23:59:59" }]
    };

    const vnnoxPayload = {
      playerIds: playerIds,
      schedule: schedule,
      pages: vnnoxPages
    };

    console.log("[PublishNow] VNNOX payload:", JSON.stringify(vnnoxPayload, null, 2));

    const response = await api.post("/v2/player/program/normal", vnnoxPayload);

    // Update solution status
    if (mongoose.connection.readyState === 1) {
      solution.status = 'published';
      await solution.save();
    }

    return successResponse(res, "Published successfully", response.data);
  } catch (error) {
    console.error("publishNow error:", error?.response?.data || error.message);
    const errorMsg = error?.response?.data?.error?.message || error.message;
    return serverErrorResponse(res, `VNNOX Error: ${errorMsg}`);
  }
};

export { getAllSchedules, getSchedule, createSchedule, updateSchedule, deleteSchedule, publishNow };
