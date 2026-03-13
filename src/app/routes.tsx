import { createBrowserRouter } from "react-router";
import { Home } from "./pages/Home";
import { AreaPage } from "./pages/AreaPage";
import { AuthPage } from "./pages/AuthPage";
import { AdminPanel } from "./pages/AdminPanel";
import { LeaderPanel } from "./pages/LeaderPanel";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Home,
  },
  {
    path: "/auth",
    Component: AuthPage,
  },
  {
    path: "/area/:areaId",
    Component: AreaPage,
  },
  {
    path: "/admin",
    Component: AdminPanel,
  },
  {
    path: "/leader",
    Component: LeaderPanel,
  },
]);
