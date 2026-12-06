import { collection } from "@/lib/api";

const h = collection("orders");
export const GET = h.GET;
export const POST = h.POST;
