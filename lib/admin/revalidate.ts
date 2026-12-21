import "server-only";

import { revalidatePath, updateTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/catalog";
import { SETTINGS_TAG } from "@/lib/settings";

/** Call from admin Server Actions after a catalogue write: the site shows it on the next request. */
export function refreshCatalog() {
  updateTag(CATALOG_TAG);
  revalidatePath("/", "layout");
}

export function refreshSettings() {
  updateTag(SETTINGS_TAG);
  revalidatePath("/", "layout");
}
