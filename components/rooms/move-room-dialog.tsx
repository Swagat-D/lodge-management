"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { listMoveTargetsAction, moveStayAction } from "@/lib/actions/stays";
import type { MoveTargetRoom } from "@/lib/dto/rooms";
import { useAction } from "@/hooks/use-action";
import { roomTypeLabel } from "@/components/layout-manager/layout-helpers";
import { ResponsiveDialog } from "@/components/shell/responsive-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type MoveRoomDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stayId: string;
  fromRoomNumber: string;
};

export function MoveRoomDialog(props: MoveRoomDialogProps) {
  return <MoveRoomDialogInner key={props.open ? props.stayId : "closed"} {...props} />;
}

function MoveRoomDialogInner({ open, onOpenChange, stayId, fromRoomNumber }: MoveRoomDialogProps) {
  const router = useRouter();
  const [targets, setTargets] = useState<MoveTargetRoom[]>([]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<MoveTargetRoom | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [loadingTargets, setLoadingTargets] = useState(true);

  const move = useAction(moveStayAction, {
    successMessage: `Moved stay from room ${fromRoomNumber}`,
    onSuccess: () => {
      onOpenChange(false);
      router.refresh();
    },
  });

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void listMoveTargetsAction({ stayId }).then((result) => {
      if (cancelled) return;
      setTargets(result.ok ? result.data : []);
      setLoadingTargets(false);
    });
    return () => {
      cancelled = true;
    };
  }, [open, stayId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return targets;
    return targets.filter(
      (room) => room.number.toLowerCase().includes(q) || room.floorName.toLowerCase().includes(q),
    );
  }, [targets, query]);

  const grouped = useMemo(() => {
    const map = new Map<string, MoveTargetRoom[]>();
    for (const room of filtered) {
      const key = room.floorName || "Other";
      const list = map.get(key) ?? [];
      list.push(room);
      map.set(key, list);
    }
    return [...map.entries()];
  }, [filtered]);

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={confirming && selected ? `Move to room ${selected.number}?` : "Move stay"}
      description={
        confirming && selected
          ? `Room ${fromRoomNumber} will become available.`
          : "Choose an available room with enough capacity."
      }
      footer={
        confirming && selected ? (
          <div className="flex w-full gap-2">
            <Button
              type="button"
              variant="outline"
              className="min-h-11 flex-1"
              onClick={() => setConfirming(false)}
            >
              Back
            </Button>
            <Button
              type="button"
              className="min-h-11 flex-[2]"
              data-testid="confirm-move"
              disabled={move.isPending}
              onClick={() => void move.run({ stayId, toRoomId: selected.id })}
            >
              Move stay
            </Button>
          </div>
        ) : undefined
      }
    >
      {!confirming ? (
        <div className="space-y-3">
          <Input
            placeholder="Search rooms"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-11 text-base md:text-sm"
            data-testid="move-search"
          />
          {loadingTargets ? (
            <p className="text-muted-foreground text-sm">Loading rooms…</p>
          ) : grouped.length === 0 ? (
            <p className="text-muted-foreground text-sm">No available rooms match.</p>
          ) : (
            <div className="max-h-80 space-y-4 overflow-y-auto">
              {grouped.map(([floorName, rooms]) => (
                <div key={floorName} className="space-y-2">
                  <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                    {floorName}
                  </p>
                  <div className="space-y-1">
                    {rooms.map((room) => (
                      <button
                        key={room.id}
                        type="button"
                        data-testid={`move-target-${room.number}`}
                        className="hover:bg-muted flex min-h-11 w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-sm"
                        onClick={() => {
                          setSelected(room);
                          setConfirming(true);
                        }}
                      >
                        <span className="font-display font-medium">{room.number}</span>
                        <span className="text-muted-foreground">
                          {roomTypeLabel(room.type)} · {room.capacity}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </ResponsiveDialog>
  );
}
