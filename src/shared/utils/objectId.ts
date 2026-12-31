import { ObjectId } from "mongodb";
import { BadRequestError } from "../errors/AppError.js";

export function parseObjectId(id: string, fieldName = "id"): ObjectId {
  if (!ObjectId.isValid(id)) {
    throw new BadRequestError(`Invalid ${fieldName}`);
  }
  return new ObjectId(id);
}
