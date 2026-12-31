import {
  buildPagination,
  buildPaginationMeta,
} from "../../shared/utils/pagination.js";
import { searchActiveDonors } from "./donors.repository.js";
import type { DonorSearchQuery } from "./donors.validation.js";

export async function findMatchingDonors(query: DonorSearchQuery) {
  const pagination = buildPagination(query.page, query.limit);
  const { items, total } = await searchActiveDonors(
    {
      bloodGroup: query.bloodGroup,
      district: query.district,
      upazila: query.upazila,
    },
    pagination
  );

  return {
    items,
    meta: buildPaginationMeta(pagination.page, pagination.limit, total),
  };
}
