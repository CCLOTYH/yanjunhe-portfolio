import { logApiResponse } from "@/lib/api-logger";
import {
  handlePortfolioProjectsDelete,
  handlePortfolioProjectsGet,
  handlePortfolioProjectsPatch,
  handlePortfolioProjectsPost,
} from "@/lib/portfolio/portfolio-api";

export async function GET(request: Request): Promise<Response> {
  return logApiResponse(await handlePortfolioProjectsGet(request), "GET", "/api/portfolio/projects");
}

export async function POST(request: Request): Promise<Response> {
  return logApiResponse(await handlePortfolioProjectsPost(request), "POST", "/api/portfolio/projects");
}

export async function PATCH(request: Request): Promise<Response> {
  return logApiResponse(await handlePortfolioProjectsPatch(request), "PATCH", "/api/portfolio/projects");
}

export async function DELETE(request: Request): Promise<Response> {
  return logApiResponse(await handlePortfolioProjectsDelete(request), "DELETE", "/api/portfolio/projects");
}
