import { getEmployee, superadminRequest, type RouteContext } from "@/lib/nawasara-admin";

export function GET(_request: Request, context: RouteContext) {
  return superadminRequest(context, getEmployee);
}