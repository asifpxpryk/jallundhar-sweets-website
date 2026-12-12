"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { MenuCategory, MenuItem } from "@/lib/types";
import { hasCatalogPhoto, keepsComingSoonCards } from "@/lib/catalogPhoto";
import { matchesSearch, searchRank, searchWords } from "@/lib/searchMatch";
import { bakeryAisleForItem, getBakeryAisle } from "@/lib/bakeryAisles";
import { sweetsAisleForItem, getSweetsAisle } from "@/lib/sweetsAisles";
import { BEVERAGE_AISLES } from "@/lib/beverageAisles";
import { customerProductName } from "@/lib/productName";
import { productHref } from "@/lib/productSlug";
import { orderUnit } from "@/lib/priceUnit";
import ProductImage from "./ProductImage";
import ProductQuantity from "./ProductQuantity";

type Hit = {
  id: string;
  cardId: string;
  name: string;
  price: number;
  image_url: string | null;
  section: string;
  aisle?: string;
  sectionName: string;
  item: MenuItem;
};

function hitForItem(item: MenuItem, category: MenuCategory): Hit {
  const bakeryAisle = category.slug === "bakery" ? bakeryAisleForItem(item.name) ?? undefined : undefined;
  const sweetsAisle = category.slug === "sweets" ? sweetsAisleForItem(item.name) : undefined;
  const beverageAisle = category.slug === "beverage"
    ? BEVERAGE_AISLES.find((entry) => entry.name === item.beverage_type)
    : undefined;
  const aisle = item.search_aisle ?? bakeryAisle ?? sweetsAisle ?? beverageAisle?.slug;
  return {
    id: item.id,
    cardId: item.id,
    name: item.name,
    price: item.price,
    image_url: item.image_url,
    section: category.slug,
    aisle,
    sectionName: aisle
      ? (beverageAisle?.name ?? (bakeryAisle ? getBakeryAisle(bakeryAisle)?.name : getSweetsAisle(aisle)?.name)) ?? category.name
      : category.name,
    item,
  };
}

function flatten(categories: MenuCategory[]): Hit[] {
  const hits: Hit[] = [];
  for (const category of categories) {
    for (const item of category.items) {
      const base = hitForItem(item, category);
      hits.push(base);
      for (const variant of item.variants ?? []) {
        hits.push({
          ...base,
          id: variant.id,
          name: `${item.name} (${variant.label})`,
          price: variant.price,
          item: {
            ...item,
            id: variant.id,
            name: `${item.name} (${variant.label})`,
            price: variant.price,
            is_available: variant.is_available !== false,
            variants: undefined,
          },
        });
      }
    }
  }
  return hits;
}

/** The product list search filters; /api/menu is the fallback when the catalogue route fails. */
async function loadCatalog(): Promise<MenuCategory[]> {
  const res = await fetch("/api/catalog");
  const type = res.headers.get("content-type") || "";
  if (res.ok && type.includes("application/json")) return res.json();
  const menu = await fetch("/api/menu");
  if (!menu.ok) throw new Error(`menu ${menu.status}`);
  return menu.json();
}

/** A list older than this is fetched again (quietly) when search is opened, so an app left open sees stock changes. */
const CATALOG_MAX_AGE_MS = 5 * 60_000;

function hitHref(hit: Hit) {
  if (!hit.item.preview_only) return productHref(hit.item);
  if (hit.section === "beverage") return `/beverage#item-${hit.cardId}`;
  const path = hit.aisle ? `/${hit.section}/${hit.aisle}` : `/${hit.section}`;
  return `${path}#item-${hit.cardId}`;
}

export default function HeaderSearch() {
  const router = useRouter();
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [catalog, setCatalog] = useState<Hit[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const loadedAt = useRef(0);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open || loaded) return;
    let cancelled = false;
    // A dropped connection (some mobile and PTCL lines reset the first request) is tried again
    // before search says it could not load, instead of showing "No items found".
    (async () => {
      setFailed(false);
      for (const wait of [0, 1000, 3000]) {
        if (wait) await new Promise((resolve) => window.setTimeout(resolve, wait));
        if (cancelled) return;
        try {
          const data = await loadCatalog();
          if (cancelled) return;
          if (Array.isArray(data) && data.length) {
            setCatalog(flatten(data));
            setLoaded(true);
            loadedAt.current = Date.now();
            return;
          }
        } catch {
          // try again
        }
      }
      if (!cancelled) setFailed(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [open, loaded, retry]);

  // Search was loaded a while ago (the site or app stayed open): keep showing that list, and swap in a
  // fresh one when it arrives. A failed refresh keeps the list already shown.
  useEffect(() => {
    if (!open || !loaded || Date.now() - loadedAt.current < CATALOG_MAX_AGE_MS) return;
    let cancelled = false;
    loadedAt.current = Date.now();
    loadCatalog()
      .then((data) => {
        if (!cancelled && Array.isArray(data) && data.length) setCatalog(flatten(data));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [open, loaded]);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const results = useMemo(() => {
    const words = searchWords(query);
    if (!words.length) return [];
    return catalog
      .filter((hit) => hit.section !== "general" || keepsComingSoonCards(hit.aisle) || hasCatalogPhoto(hit))
      // Out-of-stock products stay on their aisle pages but not in search.
      .filter((hit) => hit.item.is_available !== false)
      .filter((hit) => matchesSearch(hit.name, words))
      .map((hit, index) => ({ hit, index, rank: searchRank(hit.name, words) }))
      .sort((a, b) => a.rank - b.rank || a.index - b.index)
      .map(({ hit }) => hit)
      // A brand can have 20+ products (Vatika has 17); the list scrolls.
      .slice(0, 40);
  }, [catalog, query]);

  // Load the top results' pages while the user is still reading the list, so a tap opens at once.
  useEffect(() => {
    if (!results.length) return;
    const t = window.setTimeout(() => {
      for (const hit of results.slice(0, 4)) {
        const [path] = hitHref(hit).split("#");
        if (path !== window.location.pathname) router.prefetch(path);
      }
    }, 250);
    return () => window.clearTimeout(t);
  }, [results, router]);

  function goTo(hit: Hit) {
    setOpen(false);
    setQuery("");
    const href = hitHref(hit);
    const [path, hash] = href.split("#");
    if (window.location.pathname === path) {
      if (hash) window.location.hash = hash;
      return;
    }
    router.push(href);
  }

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        aria-label="Search"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex h-11 w-11 items-center justify-center rounded-full border border-gold-300/50 text-gold-200"
      >
        {open ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20 16.5 16.5" />
          </svg>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full z-50 mt-2 w-[min(calc(100vw-1.5rem),22rem)] overflow-hidden rounded-2xl border border-gold-200 bg-white shadow-xl">
            <div className="border-b border-gold-100 p-2">
              <input
                ref={inputRef}
                type="search"
                value={query}
                placeholder="Search menu…"
                autoComplete="off"
                aria-label="Search menu"
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setOpen(false);
                  if (e.key === "Enter" && results[0]) {
                    e.preventDefault();
                    goTo(results[0]);
                  }
                }}
                className="h-10 w-full rounded-xl border border-gold-200 px-3 text-sm text-maroon-800 outline-none placeholder:text-maroon-700/40 focus:border-maroon-500"
              />
            </div>
            {!loaded && failed ? (
              <p className="px-4 py-3 text-sm text-maroon-700/70">
                Products could not load.{" "}
                <button type="button" onClick={() => setRetry((n) => n + 1)} className="font-semibold text-maroon-800 underline">
                  Try again
                </button>
              </p>
            ) : !loaded ? (
              <p className="px-4 py-3 text-sm text-maroon-700/70">Products loading…</p>
            ) : query.trim().length === 0 ? (
              <p className="px-4 py-3 text-sm text-maroon-700/70">Type mithai, pizza, bread…</p>
            ) : results.length === 0 ? (
              <p className="px-4 py-3 text-sm text-maroon-700/70">No items found</p>
            ) : (
              <ul className="max-h-[min(68vh,31rem)] overflow-y-auto py-1">
                {results.map((hit) => (
                  <li key={`${hit.section}-${hit.id}`}>
                    <div className="flex items-center gap-2 px-2 py-1 hover:bg-gold-50">
                      <button
                        type="button"
                        onClick={() => goTo(hit)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-white ring-1 ring-gold-100">
                          <ProductImage
                            src={hit.image_url || ""}
                            alt={customerProductName(hit.name, hit.section)}
                            sizes="64px"
                            className="object-contain"
                            small
                          />
                        </span>
                        <span className="min-w-0">
                          <span className="line-clamp-2 text-[13px] font-semibold leading-snug text-maroon-800">{customerProductName(hit.name, hit.section)}</span>
                          <span className="mt-0.5 block truncate text-[11px] leading-tight text-maroon-700/60">
                            {hit.sectionName} · Rs. {hit.price.toLocaleString()}
                            {orderUnit(hit.name) && !customerProductName(hit.name, hit.section).includes(`— ${orderUnit(hit.name)}`)
                              ? ` · ${orderUnit(hit.name)}`
                              : ""}
                          </span>
                        </span>
                      </button>
                      {hit.item.preview_only ? (
                        <a
                          href={`https://wa.me/923001538440?text=${encodeURIComponent(`Assalam o alaikum, is ${customerProductName(hit.name, hit.section)} available?`)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="shrink-0 rounded-full border border-maroon-800 px-2.5 py-1 text-[11px] font-semibold text-maroon-800"
                        >
                          Ask
                        </a>
                      ) : (
                        <ProductQuantity item={hit.item} appearance="inline" />
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
