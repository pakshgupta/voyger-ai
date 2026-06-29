import { dashboardMock } from "@/mock/dashboard/dashboard-mock";

// export const dashboardService = {
//   getDashboard() {
//     return request.get<DashboardResponse>(dashboardEndpoints.home);
//   },
// };

export const dashboardService = {
  async getDashboard() {
    return Promise.resolve(dashboardMock);
  },
};
