import { Router } from "express";
import { validateRequest } from "../../middlewares/validate.middleware.js";
import {
  getLocationsController,
  searchDonorsController,
} from "./donors.controller.js";
import { donorSearchQuerySchema } from "./donors.validation.js";

export const donorsRouter = Router();

donorsRouter.get(
  "/search",
  validateRequest({ query: donorSearchQuerySchema }),
  searchDonorsController
);

donorsRouter.get("/locations", getLocationsController);
