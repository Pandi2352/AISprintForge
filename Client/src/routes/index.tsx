import { createBrowserRouter } from "react-router-dom";
import { RootLayout } from "@/components/layout";
import { ProtectedRoute, GuestRoute } from "@/components/common";
import { ROUTES } from "@/constants";
import {
  Home,
  Dashboard,
  Repos,
  Documents,
  Integrations,
  IntegratedRepos,
  IntegrationSetup,
  Settings,
  ProjectPicker,
  Login,
  Register,
  NotFound,
  SprintDetail,
  Reports,
} from "@/pages";

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      // Public routes
      { path: ROUTES.HOME, element: <Home /> },

      // Guest-only routes (redirect to dashboard if already logged in)
      {
        element: <GuestRoute />,
        children: [
          { path: ROUTES.LOGIN, element: <Login /> },
          { path: ROUTES.REGISTER, element: <Register /> },
        ],
      },

      // Protected routes (redirect to login if not authenticated)
      {
        element: <ProtectedRoute />,
        children: [
          { path: ROUTES.DASHBOARD, element: <Dashboard /> },
          { path: ROUTES.REPOS, element: <Repos /> },
          { path: ROUTES.DOCUMENTS, element: <Documents /> },
          { path: ROUTES.REPORTS, element: <Reports /> },
          { path: ROUTES.INTEGRATIONS, element: <Integrations /> },
          { path: ROUTES.INTEGRATED_REPOS, element: <IntegratedRepos /> },
          { path: ROUTES.INTEGRATION_SETUP, element: <IntegrationSetup /> },
          { path: ROUTES.SPRINT_DETAIL, element: <SprintDetail /> },
          { path: ROUTES.SETTINGS, element: <Settings /> },
          { path: ROUTES.PROJECT_PICKER, element: <ProjectPicker /> },
        ],
      },

      { path: "*", element: <NotFound /> },
    ],
  },
]);
