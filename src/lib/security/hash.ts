import { createHash } from "crypto";
import { getServerEnv } from "@/lib/env";

export function extractClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}

export function hashClientIp(ip: string): string {
  const { IP_HASH_SALT } = getServerEnv();
  return createHash("sha256")
    .update(`${IP_HASH_SALT}:${ip}`)
    .digest("hex");
}
