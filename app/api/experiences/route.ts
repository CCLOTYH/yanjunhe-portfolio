import { logApiResponse } from "@/lib/api-logger";
import {
  handleExperiencesDelete,
  handleExperiencesGet,
  handleExperiencesPatch,
  handleExperiencesPost,
} from "@/lib/portfolio/portfolio-api";

export async function GET(): Promise<Response> {
  return logApiResponse(await handleExperiencesGet(), "GET", "/api/experiences");
}

export async function POST(request: Request): Promise<Response> {
  return logApiResponse(await handleExperiencesPost(request), "POST", "/api/experiences");
}

export async function PATCH(request: Request): Promise<Response> {
  return logApiResponse(await handleExperiencesPatch(request), "PATCH", "/api/experiences");
}

export async function DELETE(request: Request): Promise<Response> {
  return logApiResponse(await handleExperiencesDelete(request), "DELETE", "/api/experiences");
}
