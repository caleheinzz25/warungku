import { createFileRoute } from "@tanstack/solid-router";
import ProfilePage from "../../components/ProfilePage";

export const Route = createFileRoute("/profile/")({
  component: ProfilePage,
});
