import { getOverviewStatistics } from "./stats.repository.js";

export async function getDashboardOverview() {
  return getOverviewStatistics();
}
