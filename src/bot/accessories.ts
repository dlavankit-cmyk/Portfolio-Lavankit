// The existing picker IDs and independent slots. Add new library IDs here.
export const accessoryIds = ["none", "beret", "beanie", "party", "crown", "headphones"] as const;
export type AccessoryId = (typeof accessoryIds)[number];
