import { createFileRoute, redirect } from "@tanstack/solid-router";
import HistoryPage from "../../components/profile/HistoryPage";
import { getSessionUser } from "../../services/database";

export const Route = createFileRoute("/profile/history")({
  beforeLoad: () => {
    const user = getSessionUser();
    if (!user) {
      throw redirect({
        to: "/login",
      });
    }
  },
  component: HistoryPage,
});
