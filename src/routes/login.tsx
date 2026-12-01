import { createFileRoute } from "@tanstack/solid-router";
import LoginPage from "../components/LoginPage";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});
