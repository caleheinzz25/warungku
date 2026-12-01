import { createFileRoute } from "@tanstack/solid-router";
import StaffManagementPage from "../../components/profile/StaffManagementPage";

export const Route = createFileRoute("/profile/staff")({
  component: StaffManagementPage,
});
