import type { Request, Response } from "express";
import { sendSuccess } from "../../shared/utils/apiResponse.js";
import { asyncHandler } from "../../shared/utils/asyncHandler.js";
import { findMatchingDonors } from "./donors.service.js";
import { donorSearchQuerySchema } from "./donors.validation.js";
import { getDistricts, getUpazilasByDistrict } from "./geocode.js";

export const searchDonorsController = asyncHandler(
  async (req: Request, res: Response) => {
    const query = donorSearchQuerySchema.parse(req.query);
    const { items, meta } = await findMatchingDonors(query);
    sendSuccess(res, 200, "Matching active donors retrieved", items, meta);
  }
);

export const getLocationsController = asyncHandler(
  async (req: Request, res: Response) => {
    const district =
      typeof req.query.district === "string" ? req.query.district : undefined;
    sendSuccess(res, 200, "Bangladesh geocode data retrieved", {
      districts: getDistricts(),
      upazilas: getUpazilasByDistrict(district),
    });
  }
);
