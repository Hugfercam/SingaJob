import { locationRequest } from "@/lib/work-orders/site-location";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: Context) {
  return locationRequest(request, context, true, false);
}

export async function PUT(request: Request, context: Context) {
  return locationRequest(request, context, true, true);
}
