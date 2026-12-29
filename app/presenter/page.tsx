import type { Metadata } from "next";
import { Presenter } from "@/components/Presenter";

export const metadata: Metadata = { title: "발표자 화면" };

export default function Page() {
  return <Presenter />;
}
