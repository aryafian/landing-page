import { ReactNode } from "react";
import { Header } from "@/layouts";

export default function GetStartedLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <>
      <Header />
      <main>{children}</main>
    </>
  );
}
