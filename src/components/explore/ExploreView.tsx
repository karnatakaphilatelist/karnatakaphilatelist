"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ExploreControls } from "@/components/explore/ExploreControls";
import { Appear } from "@/components/motion/Appear";
import {
  FilterChips,
  type StatusFilter,
} from "@/components/explore/FilterChips";
import { LocationSheet } from "@/components/explore/LocationSheet";
import { OfficeList } from "@/components/explore/OfficeList";
import { ProgressStrip } from "@/components/explore/ProgressStrip";
import { LazyOfficeMap } from "@/components/map/LazyOfficeMap";
import { OfficeDetail } from "@/components/office/OfficeDetail";
import { StampedSheet } from "@/components/office/StampedSheet";
import { VisitDialog } from "@/components/office/VisitDialog";
import { useAuth } from "@/components/providers/AuthProvider";
import { hapticCollect, hapticSelect } from "@/lib/haptics";
import { updateWidget } from "@/lib/widget";
import { useOverlay } from "@/components/providers/OverlayProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { useStateOffices } from "@/components/providers/StateProvider";
import { useVisits } from "@/components/providers/VisitsProvider";
import { StateSwitcher } from "@/components/ui/StateSwitcher";
import { LocateIcon } from "@/components/ui/icons";
import { EXPLORE_RESET_EVENT, LOCATION_PRIMED_KEY } from "@/lib/constants";
import { isNativeApp } from "@/lib/native";
import { readJson, writeJson } from "@/lib/local-storage";
import {
  initNearbyNotifications,
  setNearbyNotificationHandler,
  setWatchedOffices,
} from "@/lib/nearby-notifications";
import { maybeRequestReview } from "@/lib/in-app-review";
import { sortByDistance, withStatus } from "@/lib/office-status";
import { stateName } from "@/lib/states";
import { getFirstName } from "@/lib/user-display";
import type { Coordinates, PostOffice } from "@/types";

interface ExploreViewProps {
  offices: PostOffice[];
  /** Office to open on load, e.g. when linked from the passport page. */
  initialSelectedId: number | null;
  /** District to pre-filter the list to, e.g. when linked from the passport's "by district" list. */
  initialDistrict?: string | null;
  /** False while another tab is showing; the screen stays mounted but out of sight. */
  active?: boolean;
}

export function ExploreView({
  offices: indiaOffices,
  initialSelectedId,
  initialDistrict = null,
  active = true,
}: ExploreViewProps) {
  const {
    states,
    stateCode,
    stateOffices: offices,
    choose,
  } = useStateOffices(indiaOffices);
  const { user, isLoading: isAuthLoading, openSignIn } = useAuth();
  const { visits, plannedIds, markVisited, isReady } = useVisits();
  const { showToast } = useToast();

  // Phone list sheet: 0 = peek, 1 = half, 2 = nearly full. While a finger is dragging, dragHeight (px) wins.
  const [snap, setSnap] = useState<0 | 1 | 2>(0);
  const [dragHeight, setDragHeight] = useState<number | null>(null);
  const sheetOpen = snap > 0;
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");
  // Each time the map tab is opened, start with the map in view and the list tucked away.
  // Also clear the search query when leaving the tab so it starts fresh next time.
  useEffect(() => {
    // Arriving on / leaving the tab are events from outside this screen, so resetting here is the point of the effect.
    if (active) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSnap(0);
    } else {
      setQuery("");
    }
  }, [active]);
  // A search left over from another state would show an empty list, so switching state starts clean.
  function chooseState(code: Parameters<typeof choose>[0]) {
    setQuery("");
    choose(code);
  }
  // Editing the search drops a `?district=` link filter from the address, so a reload does not bring it back.
  function changeQuery(next: string) {
    setQuery(next);
    if (next === "" && window.location.search.includes("district=")) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }
  // Coming back through Back/forward cache must not show text the screen no longer remembers.
  useEffect(() => {
    function onShow(event: PageTransitionEvent) {
      if (event.persisted) setQuery("");
    }
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);
  const setSheetOpen = (open: boolean) => setSnap(open ? 1 : 0);
  const [selectedId, setSelectedId] = useState<number | null>(
    initialSelectedId
  );
  const [editingId, setEditingId] = useState<number | null>(null);
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [stampedId, setStampedId] = useState<number | null>(null);
  const [locationSheet, setLocationSheet] = useState<"prime" | "denied" | null>(
    null
  );

  // On phones the list sheet waits for the map, so opening this screen shows the map first and the
  // sheet then fades in over it. If the map is slow or fails to start, show the list after a moment anyway.
  const [mapReady, setMapReady] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setMapReady(true), 1000);
    return () => window.clearTimeout(timer);
  }, []);

  // Tapping "Explore" in the nav while already on this screen doesn't navigate (same URL,
  // and the screen stays mounted across tabs anyway), so the tab bar fires this instead —
  // it should feel like going to a fresh Explore, not land on whatever was left open.
  useEffect(() => {
    function reset() {
      setQuery("");
      setFilter("all");
      setSelectedId(null);
      setEditingId(null);
      setSnap(0);
      setStampedId(null);
      setLocationSheet(null);
    }
    window.addEventListener(EXPLORE_RESET_EVENT, reset);
    return () => window.removeEventListener(EXPLORE_RESET_EVENT, reset);
  }, []);

  // A link to one office (for example from the passport) opens that office's state.
  // The screen stays mounted between visits, so this also runs for each later link.
  useEffect(() => {
    const linked = indiaOffices.find(
      (office) => office.id === initialSelectedId
    );
    if (!linked) return;
    choose(linked.state);
    // A link is an event from outside this screen, so reacting to it here is the point of the effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedId(linked.id);
    // Only when the link changes; later choices belong to the person.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSelectedId]);

  // A link to one district (from the passport's "by district" list) reuses the existing
  // name/district/pincode search rather than a separate filter mechanism, and opens the
  // sheet so the filtered list is immediately visible instead of hidden behind the map.
  useEffect(() => {
    if (!initialDistrict) return;
    // A link is an event from outside this screen, so reacting to it here is the point of the effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQuery(initialDistrict);
    setSnap(1);
    // Only when the link changes; later edits to the search belong to the person.
  }, [initialDistrict]);

  const allOffices = useMemo(
    () => withStatus(offices, visits, plannedIds, userLocation),
    [offices, visits, plannedIds, userLocation]
  );

  const visibleOffices = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matches = allOffices.filter((office) => {
      if (filter !== "all" && office.status !== filter) return false;
      if (!needle) return true;
      return (
        office.name.toLowerCase().includes(needle) ||
        office.district.toLowerCase().includes(needle) ||
        office.pincode.includes(needle)
      );
    });
    return userLocation ? sortByDistance(matches) : matches;
  }, [allOffices, filter, query, userLocation]);

  // The detail card follows the filter and search: it closes by itself when the
  // selected post office drops out of the visible list.
  const selectedOffice =
    visibleOffices.find((office) => office.id === selectedId) ?? null;
  // Forget the selection once it is hidden, so clearing the filter or search later
  // does not pop an old card back open. (Setting state while rendering is React's
  // supported way to adjust state that is derived from other state.)
  if (selectedId !== null && selectedOffice === null) setSelectedId(null);
  const editingOffice =
    offices.find((office) => office.id === editingId) ?? null;

  // Hide the phone tab bar while the detail card is open: it's a plain bottom
  // sheet (not a native dialog, which StampedSheet uses), so without this the
  // bar used to peek out from underneath it.
  const { setSheetOpen: setTabBarHidden } = useOverlay();
  useEffect(() => {
    setTabBarHidden(selectedOffice !== null);
    return () => setTabBarHidden(false);
  }, [selectedOffice, setTabBarHidden]);

  function handleSelectOffice(officeId: number) {
    void hapticSelect();
    setSelectedId(officeId);
  }

  async function handleMarkVisited(officeId: number) {
    const saved = await markVisited(officeId);
    if (!saved) return;
    void hapticCollect();
    setStampedId(officeId);
    // Push updated stamp counts to the iOS home-screen widget.
    const allVisits = { ...visits, [officeId]: { officeId } };
    const visitedIds = new Set(Object.keys(allVisits).map(Number));
    const stampsKA = indiaOffices.filter(
      (o) => o.state === "KA" && visitedIds.has(o.id)
    ).length;
    const stampsTN = indiaOffices.filter(
      (o) => o.state === "TN" && visitedIds.has(o.id)
    ).length;
    void updateWidget({
      stampsKA,
      stampsKATotal: indiaOffices.filter((o) => o.state === "KA").length,
      stampsTN,
      stampsTNTotal: indiaOffices.filter((o) => o.state === "TN").length,
    });
    // Ask for a review after the 3rd stamp — only once, only in the native app.
    void maybeRequestReview(visitedIds.size);
  }

  // ── Geofencing ──────────────────────────────────────────────────────────────
  // Initialise the background notification service once when the app boots.
  // The tap handler opens the relevant office's detail card.
  useEffect(() => {
    if (!isNativeApp()) return;
    void initNearbyNotifications((officeId) => {
      setSelectedId(officeId);
    });
    // Only run once on mount.
  }, []);

  // Keep the tap handler current whenever the component re-renders
  // (the closure captures the latest setSelectedId without re-initing the whole service).
  useEffect(() => {
    if (!isNativeApp()) return;
    setNearbyNotificationHandler((officeId) => {
      setSelectedId(officeId);
    });
  });

  // Keep the background watcher's office list in sync whenever the office list
  // or visit state changes so already-stamped offices are excluded.
  const visitedIds = useMemo(
    () => new Set(Object.keys(visits).map(Number)),
    [visits]
  );
  useEffect(() => {
    if (!isNativeApp()) return;
    setWatchedOffices(offices, visitedIds);
  }, [offices, visitedIds]);
  // ────────────────────────────────────────────────────────────────────────────

  function handleFindNearMe() {
    // Explain first, once, so the system prompt is never a surprise.
    if (!readJson<boolean>(LOCATION_PRIMED_KEY, false)) {
      setLocationSheet("prime");
      return;
    }
    requestLocation();
  }

  // If location was already allowed, check the distance quietly when an office is opened.
  useEffect(() => {
    if (selectedId === null || userLocation !== null) return;
    let cancelled = false;
    navigator.permissions
      ?.query({ name: "geolocation" })
      .then((status) => {
        if (cancelled || status.state !== "granted") return;
        navigator.geolocation.getCurrentPosition(
          ({ coords }) => {
            if (!cancelled)
              setUserLocation({ lat: coords.latitude, lng: coords.longitude });
          },
          () => undefined,
          { enableHighAccuracy: false, timeout: 10_000 }
        );
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [selectedId, userLocation]);

  function requestLocation() {
    if (!navigator.geolocation) {
      showToast({ message: "Your browser does not support location." });
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setUserLocation({ lat: coords.latitude, lng: coords.longitude });
        setIsLocating(false);
      },
      () => {
        setIsLocating(false);
        setLocationSheet("denied");
      },
      { enableHighAccuracy: false, timeout: 10_000 }
    );
  }

  const stampedCount = offices.filter((office) => visits[office.id]).length;
  const sheetRef = useRef<HTMLElement>(null);
  const sheetStyle = {
    height:
      dragHeight ??
      (snap === 0 ? "6.75rem" : snap === 1 ? "50%" : "calc(100% - 7.5rem)"),
  };
  const drag = useRef<{ y: number; h: number; moved: boolean } | null>(null);
  const dragProps = {
    onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
      const sheet = sheetRef.current;
      if (!sheet) return;
      drag.current = { y: event.clientY, h: sheet.offsetHeight, moved: false };
    },
    onPointerMove: (event: React.PointerEvent<HTMLElement>) => {
      const state = drag.current;
      const sheet = sheetRef.current;
      if (!state || !sheet) return;
      const dy = state.y - event.clientY;
      if (!state.moved && Math.abs(dy) < 8) return;
      if (!state.moved) {
        state.moved = true;
        // Only start owning the pointer once it is clearly a drag, so taps on buttons still land.
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      const parent = sheet.parentElement?.clientHeight ?? 0;
      setDragHeight(
        Math.min(Math.max(state.h + dy, 108), Math.max(parent - 120, 108))
      );
    },
    onPointerUp: (event: React.PointerEvent<HTMLElement>) =>
      finishDrag(event.clientY),
    onPointerCancel: (event: React.PointerEvent<HTMLElement>) =>
      finishDrag(event.clientY),
  };
  function finishDrag(clientY: number) {
    const state = drag.current;
    const sheet = sheetRef.current;
    drag.current = null;
    if (!state?.moved || !sheet) return;
    const parent = sheet.parentElement?.clientHeight ?? 0;
    const stops = [108, parent * 0.5, Math.max(parent - 120, 108)];
    // A flick counts: lean the landing spot the way the finger was heading.
    const flick = (state.y - clientY) * 1.5;
    const target = Math.min(Math.max(state.h + flick, 108), stops[2]);
    const nearest = stops.reduce(
      (best, stop, index) =>
        Math.abs(stop - target) < Math.abs(stops[best] - target) ? index : best,
      0
    );
    setSnap(nearest as 0 | 1 | 2);
    setDragHeight(null);
  }

  return (
    <div className="relative flex h-full min-h-0 flex-col md:flex-row">
      <aside
        ref={sheetRef}
        aria-label="Post offices"
        style={sheetStyle}
        className={`absolute inset-x-0 bottom-0 z-[1050] flex min-h-0 flex-col kp-glass-panel rounded-t-3xl md:[background:#fffaf0]! md:[backdrop-filter:none]! md:[box-shadow:none]! md:h-auto! md:static md:z-auto md:h-auto md:w-[26rem] md:shrink-0 md:rounded-none md:border-r md:border-t-0 md:shadow-none ${""} ${
          dragHeight === null
            ? "transition-[height,opacity] duration-300 ease-out"
            : ""
        } ${selectedOffice ? "max-md:hidden" : ""} ${
          mapReady ? "" : "max-md:pointer-events-none max-md:opacity-0"
        }`}
      >
        <div className="shrink-0 touch-none md:touch-auto" {...dragProps}>
          <SheetHandle open={sheetOpen} onChange={setSheetOpen} />
          {/* Phone, list open: search bar lives inside the panel so it has the right background. */}
          {sheetOpen ? (
            <div className="px-4 pb-2 md:hidden">
              <ExploreControls
                idSuffix="mobile-panel"
                withAvatar
                hideFilters
                query={query}
                onQueryChange={changeQuery}
                filter={filter}
                onFilterChange={setFilter}
              />
            </div>
          ) : null}
          <div className="space-y-1 px-4 md:pt-4">
            {/* On phones the controls live over the map instead, so the detail sheet never covers them. */}
            <Appear index={0} className="hidden md:block">
              <div className="flex items-center justify-between pb-3">
                <div className="flex items-baseline gap-2 min-w-0">
                  <StateSwitcher
                    states={states}
                    value={stateCode}
                    onChange={chooseState}
                    idSuffix="desktop"
                    title
                  />
                  <span
                    className="shrink-0 text-sm text-muted"
                    aria-live="polite"
                  >
                    ·{" "}
                    {visibleOffices.length === offices.length
                      ? `${offices.length} offices`
                      : `${visibleOffices.length} of ${offices.length}`}
                    {userLocation ? " · nearest" : ""}
                  </span>
                </div>
                <NearMeButton
                  onClick={handleFindNearMe}
                  isLocating={isLocating}
                />
              </div>
              <ExploreControls
                idSuffix="desktop"
                query={query}
                onQueryChange={changeQuery}
                filter={filter}
                onFilterChange={setFilter}
              />
            </Appear>
            {isReady ? (
              <div
                className={`md:mt-4 ${sheetOpen ? "" : "max-md:hidden"}`}
              >
                <ProgressStrip
                  signedIn={isAuthLoading ? null : user !== null}
                  firstName={user ? getFirstName(user) : null}
                  stamped={offices.filter((office) => visits[office.id]).length}
                  total={offices.length}
                  onFindNext={() => setFilter("unvisited")}
                  onSignIn={() => openSignIn("manual")}
                  stateCode={stateCode}
                />
              </div>
            ) : null}
            {/* Phone: panel header of direction D. Peek shows state + progress + "Show list"; open shows the list heading. */}
            <div className="flex items-center justify-between gap-3 pb-3 pt-1 md:hidden">
              {sheetOpen ? (
                <p
                  className="flex items-center gap-3 whitespace-nowrap text-xs font-bold uppercase tracking-[0.18em] text-ink"
                  aria-live="polite"
                >
                  {userLocation ? "Nearby" : "Post offices"}
                  {visibleOffices.length !== offices.length ? (
                    <>
                      <span aria-hidden className="h-3.5 w-px bg-[#b8861b]" />
                      <span className="text-muted">
                        {visibleOffices.length} shown
                      </span>
                    </>
                  ) : null}
                </p>
              ) : (
                <div className="min-w-0">
                  <StateSwitcher
                    states={states}
                    value={stateCode}
                    onChange={chooseState}
                    idSuffix="mobile"
                    title
                  />
                  <div className="flex items-center gap-2" aria-live="polite">
                    <div
                      role="progressbar"
                      aria-label="Stamped post offices"
                      aria-valuemin={0}
                      aria-valuemax={offices.length}
                      aria-valuenow={stampedCount}
                      className="h-1.5 w-24 overflow-hidden rounded-full bg-[#785a1e]/15"
                    >
                      <div
                        className="h-full bg-[#1f8a4d]"
                        style={{
                          width: `${
                            offices.length
                              ? Math.max(
                                  (stampedCount / offices.length) * 100,
                                  stampedCount ? 4 : 0
                                )
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                    <span className="font-mono text-[13px] text-muted">
                      <b className="text-[#1f8a4d]">{stampedCount}</b> of{" "}
                      {offices.length} stamped
                    </span>
                  </div>
                </div>
              )}
              <button
                type="button"
                onClick={() => setSheetOpen(!sheetOpen)}
                className="flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-[#785a1e]/12 px-[18px] text-sm font-bold text-ink"
              >
                {sheetOpen ? "Show map" : "Show list"}
                <svg
                  aria-hidden
                  viewBox="0 0 20 20"
                  className={`size-3.5 ${sheetOpen ? "" : "rotate-180"}`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m5 7.5 5 5 5-5" />
                </svg>
              </button>
            </div>
            {/* Phone, list open: the filters sit right above the list, inside the panel. */}
            {sheetOpen ? (
              <div className="pb-1 md:hidden">
                <FilterChips value={filter} onChange={setFilter} />
              </div>
            ) : null}
          </div>
        </div>
        <div
          className={`min-h-0 flex-1 overflow-y-auto overscroll-contain ${
            sheetOpen ? "" : "max-md:overflow-hidden"
          }`}
        >
          <OfficeList
            offices={visibleOffices}
            selectedId={selectedId}
            onSelect={handleSelectOffice}
          />
        </div>
      </aside>

      <section
        aria-label="Map"
        className="absolute inset-0 isolate md:relative md:inset-auto md:min-h-0 md:flex-1"
      >
        {/* Floating search bar: only shown when the list is collapsed (map view). When the list is
            open the search bar moves into the panel header so it has a solid background behind it. */}
        {!sheetOpen ? (
          <div className="pointer-events-none absolute inset-x-0 top-0 z-[1100] px-4 pt-[calc(1.5rem+env(safe-area-inset-top,0px))] md:hidden">
            <div className="pointer-events-auto space-y-3">
              <ExploreControls
                idSuffix="mobile"
                withAvatar
                hideFilters={false}
                query={query}
                onQueryChange={changeQuery}
                filter={filter}
                onFilterChange={setFilter}
              />
            </div>
          </div>
        ) : null}
        <LazyOfficeMap
          key={stateCode}
          offices={visibleOffices}
          selectedId={selectedId}
          userLocation={userLocation}
          onSelect={handleSelectOffice}
          onReady={() => setMapReady(true)}
          active={active}
          detailOpen={selectedOffice !== null}
        />
        {!selectedOffice && !sheetOpen && dragHeight === null ? (
          <button
            type="button"
            onClick={handleFindNearMe}
            disabled={isLocating}
            data-tour="near-me"
            aria-label="Show post offices near me"
            style={{ bottom: `calc(${sheetStyle.height} + 1rem)` }}
            className="kp-glass absolute right-4 z-[1100] grid size-[52px] place-items-center rounded-full text-postal disabled:opacity-60 md:hidden"
          >
            <LocateIcon
              className={`size-6 ${isLocating ? "animate-pulse" : ""}`}
            />
          </button>
        ) : null}
        {selectedOffice ? (
          <OfficeDetail
            key={selectedOffice.id}
            office={selectedOffice}
            onClose={() => setSelectedId(null)}
            onMarkVisited={handleMarkVisited}
            onEditVisit={setEditingId}
            onCheckDistance={handleFindNearMe}
            collected={
              allOffices.filter((office) => office.status === "visited").length
            }
            total={allOffices.length}
            stateName={stateName(stateCode)}
          />
        ) : null}
      </section>

      <StampedSheet
        office={allOffices.find((office) => office.id === stampedId) ?? null}
        collected={
          allOffices.filter((office) => office.status === "visited").length
        }
        total={allOffices.length}
        onClose={() => setStampedId(null)}
        onAddNote={setEditingId}
      />
      <LocationSheet
        mode={locationSheet}
        native={isNativeApp()}
        onClose={() => setLocationSheet(null)}
        onContinue={() => {
          writeJson(LOCATION_PRIMED_KEY, true);
          setLocationSheet(null);
          requestLocation();
        }}
      />
      <VisitDialog office={editingOffice} onClose={() => setEditingId(null)} />
    </div>
  );
}

/** The grab bar of the phone list sheet: tap to toggle. Dragging is handled by the whole header. */
function SheetHandle({
  open,
  onChange,
}: {
  open: boolean;
  onChange: (open: boolean) => void;
}) {
  return (
    <button
      type="button"
      aria-label={open ? "Collapse the list" : "Expand the list"}
      aria-expanded={open}
      onClick={() => onChange(!open)}
      data-tour="sheet"
      className="grid h-7 w-full shrink-0 place-items-center md:hidden"
    >
      <span className="h-1 w-10 rounded-full bg-[#c7c7cc]" />
    </button>
  );
}

function NearMeButton({
  onClick,
  isLocating,
  className = "",
  tourId,
}: {
  onClick: () => void;
  isLocating: boolean;
  className?: string;
  tourId?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isLocating}
      data-tour={tourId}
      className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-postal disabled:opacity-60 ${className}`}
    >
      <LocateIcon className="size-4" />
      {isLocating ? "Locating…" : "Near me"}
    </button>
  );
}
