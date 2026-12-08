export type ShareLinkState = "active" | "expired" | "revoked";

export type ShareLinkView = {
  id: string;
  label: string;
  createdByName: string;
  createdAt: string;
  expiresAt: string | null;
  revokedAt: string | null;
  lastAccessedAt: string | null;
  state: ShareLinkState;
};

export type CreatedShareLink = {
  id: string;
  token: string;
  path: string;
};
