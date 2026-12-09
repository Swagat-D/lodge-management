import { Suspense } from "react";
import { getRoomPage } from "@/lib/queries/stays";
import { RoomDetailScreen } from "@/components/rooms/room-detail-screen";
import { Skeleton } from "@/components/ui/skeleton";

type RoomPageProps = {
  params: Promise<{ roomId: string }>;
};

async function RoomContent({ params }: { params: RoomPageProps["params"] }) {
  const { roomId } = await params;
  const data = await getRoomPage(roomId);
  return <RoomDetailScreen data={data} />;
}

export default function RoomPage({ params }: RoomPageProps) {
  return (
    <Suspense
      fallback={
        <div className="p-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="mt-4 h-40 w-full" />
          <Skeleton className="mt-4 h-64 w-full" />
        </div>
      }
    >
      <RoomContent params={params} />
    </Suspense>
  );
}
