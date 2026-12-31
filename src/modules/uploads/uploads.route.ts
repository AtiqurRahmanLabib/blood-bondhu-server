import { Router } from "express";
import multer from "multer";
import { BadRequestError } from "../../shared/errors/AppError.js";
import { uploadAvatarController } from "./uploads.controller.js";
import {
  ALLOWED_AVATAR_MIME_TYPES,
  MAX_AVATAR_SIZE_BYTES,
} from "./uploads.service.js";

const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_AVATAR_SIZE_BYTES,
    files: 1,
  },
  fileFilter(_req, file, callback) {
    if (
      ALLOWED_AVATAR_MIME_TYPES.includes(
        file.mimetype as (typeof ALLOWED_AVATAR_MIME_TYPES)[number]
      )
    ) {
      callback(null, true);
      return;
    }
    callback(
      new BadRequestError("Only JPEG, PNG, and WebP images are allowed.")
    );
  },
});

export const uploadsRouter = Router();

uploadsRouter.post(
  "/avatar",
  (req, res, next) => {
    avatarUpload.single("avatar")(req, res, (err: unknown) => {
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          next(new BadRequestError("Avatar image must be 2 MB or smaller."));
          return;
        }
        next(new BadRequestError(err.message));
        return;
      }
      if (err) {
        next(err);
        return;
      }
      next();
    });
  },
  uploadAvatarController
);
