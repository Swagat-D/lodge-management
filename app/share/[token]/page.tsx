import { Suspense } from "react";
import type { Metadata } from "next";
import { getDashboardForShareToken } from "@/lib/queries/dashboard";
import { BoardSkeleton } from "@/components/share/board-skeleton";
import { ShareBoard } from "@/components/share/share-board";

type SharePageProps = {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ tv?: string | string[] }>;
};

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Room availability",
    robots: { index: false, follow: false },
  };
}

async function Board({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ tv?: string | string[] }>;
}) {
  const { token } = await params;
  const sp = await searchParams;
  const tvRaw = sp.tv;
  const tv = Array.isArray(tvRaw) ? tvRaw[0] === "1" : tvRaw === "1";
  const data = await getDashboardForShareToken(token);
  if (data.mode !== "restricted") {
    return null;
  }
  return <ShareBoard data={data} tv={tv} />;
}

export default function SharePage({ params, searchParams }: SharePageProps) {
  return (
    <Suspense fallback={<BoardSkeleton />}>
      <Board params={params} searchParams={searchParams} />
    </Suspense>
  );
}
