import { logApiResponse } from "@/lib/api-logger";
import {
  handleEvidenceDelete,
  handleEvidenceGet,
  handleEvidencePatch,
  handleEvidencePost,
} from "@/lib/portfolio/portfolio-api";

export async function GET(request: Request): Promise<Response> {
  return logApiResponse(await handleEvidenceGet(request), "GET", "/api/evidence");
}

export async function POST(request: Request): Promise<Response> {
  return logApiResponse(await handleEvidencePost(request), "POST", "/api/evidence");
}

export async function PATCH(request: Request): Promise<Response> {
  return logApiResponse(await handleEvidencePatch(request), "PATCH", "/api/evidence");
}

export async function DELETE(request: Request): Promise<Response> {
  return logApiResponse(await handleEvidenceDelete(request), "DELETE", "/api/evidence");
}
