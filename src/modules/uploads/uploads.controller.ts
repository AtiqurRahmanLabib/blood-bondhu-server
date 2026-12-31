import type { Request, Response } from "express";
import { BadRequestError } from "../../shared/errors/AppError.js";
import { sendSuccess } from "../../shared/utils/apiResponse.js";
import { asyncHandler } from "../../shared/utils/asyncHandler.js";
import { uploadAvatarToImageBB } from "./uploads.service.js";

export const uploadAvatarController = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.file) {
      throw new BadRequestError("Please attach an image file under the 'avatar' field.");
    }

    const result = await uploadAvatarToImageBB(req.file);
    sendSuccess(res, 201, "Avatar uploaded successfully", result);
  }
);
