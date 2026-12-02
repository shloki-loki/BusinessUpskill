import type { Metadata } from "next";
import PageHead from "@/components/PageHead";
import Settings from "@/components/Settings";

export const metadata: Metadata = { title: "Settings & backup" };

export default function SettingsPage() {
  return (
    <>
      <PageHead
        kicker="Settings"
        title="Settings & backup"
        standfirst="There's no account: everything lives in this browser. Back it up to keep it safe or move it to another device."
      />
      <Settings />
    </>
  );
}
