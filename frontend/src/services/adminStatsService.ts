import apiClient from "../api/apiClient";
import type {AdminStats} from "../types/adminStats";

const endpoint = "/api/admin/stats";

export const getAdminStats = (): Promise<AdminStats> => apiClient(endpoint);
