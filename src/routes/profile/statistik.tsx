import { createFileRoute, redirect } from "@tanstack/solid-router";
import { StatistikPage } from "../../components/StatistikPage";
import { getSessionUser } from "../../services/database";
import { isOwnerAccess } from "../../types";

export const Route = createFileRoute("/profile/statistik")({
  beforeLoad: () => {
    const user = getSessionUser();
    // Hanya pengguna dengan akses pemilik/admin yang diizinkan mengakses halaman statistik
    if (!user || !isOwnerAccess(user.role)) {
      throw redirect({
        to: "/profile",
      });
    }
  },
  component: StatistikPage,
});
