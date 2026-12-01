import {
  FilterChips,
  type StatusFilter,
} from "@/components/explore/FilterChips";
import { AccountAvatar } from "@/components/layout/AccountAvatar";
import { CloseIcon, SearchIcon } from "@/components/ui/icons";

interface ExploreControlsProps {
  /** Distinguishes the input id when the controls are rendered twice (phone and desktop). */
  idSuffix: string;
  query: string;
  onQueryChange: (query: string) => void;
  filter: StatusFilter;
  onFilterChange: (filter: StatusFilter) => void;
  /** Phone layout: the account button lives inside the search bar. */
  withAvatar?: boolean;
  /** Phone layout with the list open: the chips move into the list panel so the panel never covers them. */
  hideFilters?: boolean;
}

/** Search box and status filter chips. */
export function ExploreControls({
  idSuffix,
  query,
  onQueryChange,
  filter,
  onFilterChange,
  withAvatar = false,
  hideFilters = false,
}: ExploreControlsProps) {
  const inputId = `post-office-search-${idSuffix}`;
  return (
    <>
      <div className="relative" data-tour={`search-${idSuffix}`}>
        <label htmlFor={inputId} className="sr-only">
          Search by post office, district or pincode
        </label>
        <SearchIcon className="pointer-events-none absolute left-5 top-4 z-10 size-6 text-muted" />
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && query) onQueryChange("");
          }}
          // Without this the browser refills the box after a reload or Back while the screen's own state is empty.
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
          placeholder={
            withAvatar
              ? "Search post offices"
              : "Search name, district or pincode"
          }
          className={`kp-glass h-14 w-full rounded-full border-0 pl-14 text-base placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink [&::-webkit-search-cancel-button]:hidden ${
            withAvatar ? (query ? "pr-28" : "pr-14") : query ? "pr-14" : "pr-4"
          }`}
        />
        {query ? (
          <button
            type="button"
            onClick={() => onQueryChange("")}
            aria-label="Clear search"
            className={`absolute top-2 z-10 grid size-10 place-items-center rounded-full text-muted ${
              withAvatar ? "right-14" : "right-2"
            }`}
          >
            <CloseIcon className="size-3.5" strokeWidth={2.8} />
          </button>
        ) : null}
        {withAvatar ? (
          <div className="absolute right-2 top-2">
            <AccountAvatar />
          </div>
        ) : null}
      </div>
      {hideFilters ? null : (
        <div className="mt-3">
          <FilterChips
            value={filter}
            onChange={onFilterChange}
            tourId={`filters-${idSuffix}`}
          />
        </div>
      )}
    </>
  );
}
