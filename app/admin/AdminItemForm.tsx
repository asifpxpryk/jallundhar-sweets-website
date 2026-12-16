"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { MenuItem } from "@/lib/types";
import { saveMenuItem } from "./actions";
import PhotoPicker from "./PhotoPicker";
import PlacementFields from "./PlacementFields";
import SizeFields from "./SizeFields";
import { withCompressedPhoto } from "@/lib/compressImage";
import { defaultPlacementKey, parsePlacement } from "@/lib/itemPlacement";
import PosLockNote, { POS_LOCK_HINT, POS_LOCKED_INPUT } from "@/components/PosLockNote";

function recentlySaved(id: string) {
  if (typeof window === "undefined") return false;
  const at = Number(sessionStorage.getItem(`admin-saved-${id}`) || 0);
  return Date.now() - at < 8000;
}

export default function AdminItemForm({
  item,
  placementKey,
}: {
  item: MenuItem;
  placementKey?: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">(() =>
    recentlySaved(item.id) ? "saved" : "idle"
  );
  const [error, setError] = useState<string | null>(null);
  const placement = parsePlacement(placementKey || defaultPlacementKey(item));
  const posLocked = Boolean(item.pos_linked);
  const posTag = posLocked ? (
    <span className="ml-1 rounded bg-maroon-800 px-1 text-[10px] font-bold text-white">POS</span>
  ) : null;

  return (
    <form
      className="grid gap-3 sm:grid-cols-[1fr_7rem_auto] sm:items-end"
      onChange={() => {
        if (status !== "idle") {
          setStatus("idle");
          setError(null);
        }
      }}
      action={async (formData) => {
        formData.set("id", item.id);
        formData.set("is_hidden", formData.get("is_hidden") ? "true" : "false");
        formData.set("is_out_of_stock", formData.get("is_out_of_stock") ? "true" : "false");
        formData.set("is_bestseller", formData.get("is_bestseller") ? "true" : "false");
        formData.set("is_new_arrival", formData.get("is_new_arrival") ? "true" : "false");
        formData.set("is_deal", formData.get("is_deal") ? "true" : "false");
        await withCompressedPhoto(formData);
        setStatus("saving");
        setError(null);
        const result = await saveMenuItem(formData);
        if (result.error) {
          setStatus("error");
          setError(result.error);
          return;
        }
        sessionStorage.setItem(`admin-saved-${item.id}`, String(Date.now()));
        setStatus("saved");
        router.refresh();
      }}
    >
      <label className="text-sm text-maroon-800">
        Name
        <input
          name="name"
          defaultValue={item.name}
          className="mt-1 w-full rounded-xl border border-gold-200 px-3 py-2"
        />
      </label>
      <label className="text-sm text-maroon-800">
        Price {posTag}
        <input
          name="price"
          type="number"
          min="0"
          step="1"
          defaultValue={item.price}
          readOnly={posLocked}
          aria-readonly={posLocked}
          title={posLocked ? POS_LOCK_HINT : undefined}
          className={`mt-1 w-full rounded-xl border border-gold-200 px-3 py-2 ${posLocked ? POS_LOCKED_INPUT : ""}`}
        />
      </label>
      <PlacementFields defaultSection={placement.section} defaultAisle={placement.aisle} />
      <label className="text-sm text-maroon-800 sm:col-span-2">
        Description
        <input
          name="description"
          defaultValue={item.description ?? ""}
          className="mt-1 w-full rounded-xl border border-gold-200 px-3 py-2"
        />
      </label>
      <div className="grid gap-3 sm:col-span-3 sm:grid-cols-2">
        <SizeFields item={item} />
      </div>
      <div className="flex flex-col gap-4 sm:col-span-3 sm:flex-row sm:items-stretch">
        <div className="shrink-0">
          <PhotoPicker currentUrl={item.image_url} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 text-sm text-maroon-800 sm:pt-6">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 whitespace-nowrap">
            <label className="flex items-center gap-2">
              <input name="is_hidden" type="checkbox" defaultChecked={Boolean(item.is_hidden)} disabled={posLocked} className="h-4 w-4" />
              Hide {posTag}
            </label>
            <label className="flex items-center gap-2">
              <input name="is_out_of_stock" type="checkbox" defaultChecked={!item.is_available} disabled={posLocked} className="h-4 w-4" />
              Out of stock {posTag}
            </label>
            <label className="flex items-center gap-2">
              <input name="is_bestseller" type="checkbox" defaultChecked={Boolean(item.is_bestseller)} className="h-4 w-4" />
              Bestseller
            </label>
            <label className="flex items-center gap-2">
              <input name="is_new_arrival" type="checkbox" defaultChecked={Boolean(item.is_new_arrival)} className="h-4 w-4" />
              New arrival
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 whitespace-nowrap">
            <label className="flex items-center gap-2">
              <input name="is_deal" type="checkbox" defaultChecked={Boolean(item.is_deal)} className="h-4 w-4" />
              Deal
            </label>
            <label className="flex items-center gap-2">
              Deal price (Rs)
              <input
                name="deal_label"
                maxLength={32}
                defaultValue={item.deal_label ?? ""}
                placeholder="e.g. 40"
                className="w-24 rounded-lg border border-gold-200 px-2 py-1"
              />
            </label>
            <button
              type="submit"
              disabled={status === "saving"}
              className={`w-full rounded-xl px-6 py-2 sm:ml-auto sm:w-40 text-sm font-semibold text-white transition ${
                status === "saved"
                  ? "bg-emerald-600"
                  : status === "error"
                    ? "bg-red-700"
                    : "bg-maroon-700"
              }`}
            >
              {status === "saving" ? "Saving…" : status === "saved" ? "Saved" : status === "error" ? "Retry" : "Save"}
            </button>
          </div>
        </div>
      </div>
      {posLocked ? (
        <div className="sm:col-span-3">
          <PosLockNote />
        </div>
      ) : null}
      {error ? <p className="text-sm text-red-700 sm:col-span-3">{error}</p> : null}
    </form>
  );
}
