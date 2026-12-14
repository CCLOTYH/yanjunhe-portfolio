import { logApiResponse } from "@/lib/api-logger";
import {
  handleSkillsDelete,
  handleSkillsGet,
  handleSkillsPatch,
  handleSkillsPost,
} from "@/lib/portfolio/portfolio-api";

export async function GET(): Promise<Response> {
  return logApiResponse(await handleSkillsGet(), "GET", "/api/skills");
}

export async function POST(request: Request): Promise<Response> {
  return logApiResponse(await handleSkillsPost(request), "POST", "/api/skills");
}

export async function PATCH(request: Request): Promise<Response> {
  return logApiResponse(await handleSkillsPatch(request), "PATCH", "/api/skills");
}

export async function DELETE(request: Request): Promise<Response> {
  return logApiResponse(await handleSkillsDelete(request), "DELETE", "/api/skills");
}
