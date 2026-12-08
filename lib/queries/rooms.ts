import "server-only";

import { requireUser } from "@/lib/auth/guards";
import type { MoveTargetRoom } from "@/lib/dto/rooms";
import { listMoveTargets } from "@/lib/services/stays";

export type { MoveTargetRoom } from "@/lib/dto/rooms";

export async function getAvailableRoomsForMove(stayId: string): Promise<MoveTargetRoom[]> {
  await requireUser();
  return listMoveTargets(stayId);
}
