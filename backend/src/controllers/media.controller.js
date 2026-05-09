import {
  serverErrorResponse,
  successResponse,
  badRequestResponse,
  createdResponse,
  notFoundResponse,
} from "../utils/responses.js";
import Media from "../models/Media.js";
import mongoose from "mongoose";
import cloudinary from "../config/cloudinary.js";
import crypto from "crypto";
import { Readable } from "stream";

// GET all media (from MongoDB)
const getAllMedia = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return successResponse(res, "Media fetched (DB offline)", []);
    }

    const { offset = 0, limit = 50, search = "" } = req.query;
    
    const query = {};
    if (search) {
      query.name = { $regex: search, $options: 'i' };
    }

    const mediaList = await Media.find(query)
      .skip(Number(offset))
      .limit(Number(limit))
      .sort({ createdAt: -1 });

    // Map _id to id for frontend compatibility
    const rows = mediaList.map(m => ({
      id: m._id,
      _id: m._id,
      name: m.name,
      url: m.url,
      type: m.type,
      size: m.size,
      md5: m.md5,
      duration: m.duration,
      createdAt: m.createdAt
    }));

    return successResponse(res, "Media fetched successfully", rows);
  } catch (error) {
    console.error("getAllMedia error:", error.message);
    return serverErrorResponse(res, "An error occurred while fetching media");
  }
};

// GET media detail
const getMediaDetail = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return notFoundResponse(res, "Database offline");
    }
    const { id } = req.params;
    const media = await Media.findById(id);
    if (!media) return notFoundResponse(res, "Media not found");
    return successResponse(res, "Media detail fetched successfully", {
      ...media.toObject(),
      id: media._id
    });
  } catch (error) {
    console.error("getMediaDetail error:", error.message);
    return serverErrorResponse(res, "An error occurred while fetching media detail");
  }
};

// POST upload media to Cloudinary
const uploadMedia = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return serverErrorResponse(res, "Database is offline. Cannot save media.");
    }

    if (!req.file) {
      return badRequestResponse(res, "No file provided for upload");
    }

    const md5 = crypto.createHash("md5").update(req.file.buffer).digest("hex");
    
    const uploadToCloudinary = () => {
      return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { resource_type: "auto", folder: "zonexx_media" },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );
        Readable.from(req.file.buffer).pipe(stream);
      });
    };

    const cloudinaryResult = await uploadToCloudinary();

    const newMedia = new Media({
      name: req.body.name || req.file.originalname,
      url: cloudinaryResult.secure_url,
      type: cloudinaryResult.resource_type === "video" ? "VIDEO" : "PICTURE",
      size: cloudinaryResult.bytes || req.file.size,
      md5: md5,
      duration: cloudinaryResult.duration ? Math.round(cloudinaryResult.duration * 1000) : 10000,
      cloudinary_id: cloudinaryResult.public_id
    });

    await newMedia.save();
    return createdResponse(res, "Media uploaded successfully", {
      ...newMedia.toObject(),
      id: newMedia._id
    });
  } catch (error) {
    console.error("uploadMedia error:", error.message);
    let detailedMsg = `Upload failed: ${error.message}.`;
    if (error.message.includes("cloud_name")) {
      detailedMsg += " Your .env variable ClAUDINARY_KEY_NAME might be wrong. Please check Cloudinary Dashboard.";
    }
    return serverErrorResponse(res, detailedMsg);
  }
};

// DELETE media
const deleteMedia = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return serverErrorResponse(res, "Database is offline.");
    }
    const { id } = req.params;
    if (!id || id === "undefined" || !mongoose.Types.ObjectId.isValid(id)) {
       return badRequestResponse(res, "Valid Media ID is required");
    }

    const media = await Media.findById(id);
    if (!media) return notFoundResponse(res, "Media not found");

    if (media.cloudinary_id) {
      try {
        await cloudinary.uploader.destroy(media.cloudinary_id, {
          resource_type: media.type === "VIDEO" ? "video" : "image"
        });
      } catch (e) {
        console.warn("Could not delete from Cloudinary:", e.message);
      }
    }

    await Media.findByIdAndDelete(id);
    return successResponse(res, "Media deleted successfully", { id });
  } catch (error) {
    console.error("deleteMedia error:", error.message);
    return serverErrorResponse(res, "An error occurred while deleting media");
  }
};

export { getAllMedia, getMediaDetail, uploadMedia, deleteMedia };
