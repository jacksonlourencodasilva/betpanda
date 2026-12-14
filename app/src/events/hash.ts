export const sha256Hex = async (value: string): Promise<string> => {
  const data = new TextEncoder().encode(value);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
};

export const hashEmail = async (email?: string): Promise<string | undefined> => {
  const normalized = email?.trim().toLowerCase();
  if (!normalized) return undefined;
  return sha256Hex(normalized);
};

export const hashPhone = async (phoneNumber?: string): Promise<string | undefined> => {
  const normalized = phoneNumber?.replace(/\s+/g, "");
  if (!normalized) return undefined;
  return sha256Hex(normalized);
};
