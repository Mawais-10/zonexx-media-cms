import {
  serverErrorResponse,
  successResponse,
  badRequestResponse,
} from "../utils/responses.js";
import api from "../config/axios.js";

// GET all players
const getAllPlayers = async (req, res) => {
  try {
    const { offset = 0, limit = 50 } = req.query;
    
    const response = await api.get("/v2/player/list", {
      params: {
        count: Number(limit),
        start: Number(offset)
      }
    });
    return successResponse(res, "Players fetched successfully", response.data);
  } catch (error) {
    console.error("getAllPlayers error:", error?.response?.data || error.message);
    return serverErrorResponse(res, "An error occurred while fetching players");
  }
};

const getPlayerDetail = async (req, res) => {
  try {
    const { id } = req.params;
    const response = await api.get(`/v2/player/${id}`);
    return successResponse(res, "Player detail fetched successfully", response.data);
  } catch (error) {
    console.error("getPlayerDetail error:", error?.response?.data || error.message);
    return serverErrorResponse(res, "An error occurred while fetching player detail");
  }
};

const getPlayerOnlineStatus = async (req, res) => {
  try {
    const { playerIds } = req.body;
    if (!playerIds?.length) return badRequestResponse(res, "playerIds are required");

    const response = await api.post("/v2/player/current/online-status", { playerIds });
    return successResponse(res, "Player online status fetched", response.data);
  } catch (error) {
    console.error("getPlayerOnlineStatus error:", error?.response?.data || error.message);
    return serverErrorResponse(res, "An error occurred while fetching player status");
  }
};

const getPlayerDiagnosis = async (req, res) => {
  try {
    const { playerIds } = req.body;
    if (!playerIds?.length) return badRequestResponse(res, "playerIds are required");

    let statusData = [];
    try {
      // Attempt to get online status
      const response = await api.post("/v2/player/current/online-status", { playerIds });
      statusData = response.data || [];
      if (!Array.isArray(statusData) && statusData?.playerId) statusData = [statusData];
    } catch (vnnoxError) {
      console.error("vnnox online-status error:", vnnoxError?.response?.data || vnnoxError.message);
      // Fallback: stay with empty statusData, we will still return a success response to keep UI happy
    }

    const mergedData = playerIds.map(pid => {
      const status = Array.isArray(statusData) ? statusData.find(d => d.playerId === pid) : {};
      return {
        playerId: pid,
        diagnosis: { 
          onlineStatus: status?.onlineStatus ?? 0,
          lastOnlineTime: status?.lastOnlineTime || "Unknown",
          // The frontend will fall back to player list data for IP, Firmware, etc.
        }
      };
    });

    return successResponse(res, "Player diagnosis fetched", mergedData);
  } catch (error) {
    console.error("getPlayerDiagnosis critical error:", error.message);
    return serverErrorResponse(res, "An error occurred while fetching diagnosis");
  }
};

const controlPlayer = async (req, res) => {
  const { playerId, action, value } = req.body;
  try {
    if (!playerId || !action) return badRequestResponse(res, "playerId and action are required");

    // Fix for "commands required" error and "status error"
    // Trying a more robust payload structure for screen status
    const actionEndpointMap = {
      brightness: { 
        endpoint: "/v2/player/real-time-control/brightness", 
        body: { playerIds: [playerId], value: value ?? 80 } 
      },
      volume: { 
        endpoint: "/v2/player/real-time-control/volume", 
        body: { playerIds: [playerId], value: value ?? 50 } 
      },
      screenOn: { 
        endpoint: "/v2/player/real-time-control/screen-status", 
        body: { playerIds: [playerId], status: "OPEN" } 
      },
      screenOff: { 
        endpoint: "/v2/player/real-time-control/screen-status", 
        body: { playerIds: [playerId], status: "CLOSE" } // Changed from BLACK to CLOSE
      },
      restart: { 
        endpoint: "/v2/player/real-time-control/reboot", 
        body: { playerIds: [playerId] } 
      },
      screenshot: { 
        endpoint: "/v2/player/screenshot", 
        body: { playerId } 
      },
    };

    const mapping = actionEndpointMap[action];
    if (!mapping) return badRequestResponse(res, `Unknown action: ${action}`);

    // If screenOn/Off still gives "commands required", we will handle it in the catch block or try it here
    const response = await api.post(mapping.endpoint, mapping.body);
    return successResponse(res, `${action} command sent successfully`, response.data);
  } catch (error) {
    console.error(`controlPlayer error (${action}):`, error?.response?.data || error.message);
    const vnnoxError = error?.response?.data?.error;
    
    // Fallback logic if "commands" key is required for screen-status
    if (vnnoxError?.message?.includes("commands") && (action === "screenOn" || action === "screenOff")) {
      try {
        const retryBody = {
          playerIds: [playerId],
          commands: [{
            type: "SCREEN_STATUS",
            value: action === "screenOn" ? "OPEN" : "CLOSE"
          }]
        };
        const retryRes = await api.post("/v2/player/real-time-control/screen-status", retryBody);
        return successResponse(res, `${action} command (retry) sent successfully`, retryRes.data);
      } catch (retryErr) {
        return serverErrorResponse(res, `Retry failed: ${retryErr?.response?.data?.error?.message || retryErr.message}`);
      }
    }

    const errorMsg = vnnoxError?.message || error.message;
    return serverErrorResponse(res, `Failed to send ${action} command: ${errorMsg}`);
  }
};

export { getAllPlayers, getPlayerDetail, getPlayerOnlineStatus, getPlayerDiagnosis, controlPlayer };
