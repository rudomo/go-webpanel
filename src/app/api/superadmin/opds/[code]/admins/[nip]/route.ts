import { changeAdmin, superadminRequest, type RouteContext } from "@/lib/nawasara-admin";

export function POST(_request: Request, context: RouteContext) {
  return superadminRequest(context, (code, nip) => changeAdmin(code, nip, "POST"));
}

export function DELETE(_request: Request, context: RouteContext) {
  return superadminRequest(context, (code, nip) => changeAdmin(code, nip, "DELETE"));
}