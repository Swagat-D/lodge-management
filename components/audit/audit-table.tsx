"use client";

import type { AuditView } from "@/lib/dto/audit";
import type { AuditCategory } from "@/lib/utils/audit-labels";
import { formatDateTime, formatRelativeTime } from "@/lib/utils/dates";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

type AuditTableProps = {
  items: AuditView[];
  timezone: string;
};

const CATEGORY_BADGE: Record<AuditCategory, string> = {
  stay: "bg-primary/10 text-primary border-transparent",
  layout: "bg-slate-500/10 text-slate-700 border-transparent dark:text-slate-200",
  user: "bg-violet-500/10 text-violet-700 border-transparent dark:text-violet-200",
  share: "bg-amber-500/10 text-amber-800 border-transparent dark:text-amber-100",
  auth: "bg-muted text-muted-foreground border-transparent",
  settings: "bg-muted text-muted-foreground border-transparent",
  export: "bg-emerald-500/10 text-emerald-800 border-transparent dark:text-emerald-100",
};

export function AuditActionBadge({
  label,
  category,
  action,
}: {
  label: string;
  category: AuditCategory;
  action: string;
}) {
  return (
    <Badge
      variant="outline"
      data-testid={`audit-action-${action}`}
      className={cn("font-medium", CATEGORY_BADGE[category])}
    >
      {label}
    </Badge>
  );
}

export function AuditTable({ items, timezone }: AuditTableProps) {
  return (
    <div className="border-border overflow-x-auto rounded-xl border" tabIndex={0}>
      <Table data-testid="audit-table">
        <TableHeader>
          <TableRow>
            <TableHead>When</TableHead>
            <TableHead>User</TableHead>
            <TableHead>Action</TableHead>
            <TableHead>Summary</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((row) => (
            <TableRow key={row.id} data-testid={`audit-row-${row.id}`}>
              <TableCell>
                <time
                  dateTime={row.at}
                  title={formatDateTime(row.at, timezone)}
                  className="tabular-nums"
                >
                  {formatRelativeTime(row.at)}
                </time>
              </TableCell>
              <TableCell className="font-medium">{row.actorName}</TableCell>
              <TableCell>
                <AuditActionBadge label={row.label} category={row.category} action={row.action} />
              </TableCell>
              <TableCell className="text-muted-foreground max-w-xl truncate">
                {row.summary}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
