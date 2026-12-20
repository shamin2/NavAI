import { useState } from "react";
import { Search, LoaderCircle, MapPin, CheckCircle2, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { geocodePlace } from "../../services/maps.service";
import { getErrorMessage } from "../../utils/error";
import type { Location } from "../../types/maps";
import styles from "./LocationSearch.module.scss";

interface LocationSearchProps {
  id: string;
  label: string;
  placeholder: string;
  icon: LucideIcon;
  query: string;
  selectedLocation: Location | null;
  disabled: boolean;
  searching: boolean;
  onQueryChange: (query: string) => void;
  onSelect: (location: Location | null) => void;
  onSearchingChange: (searching: boolean) => void;
}

function LocationSearch({
  id,
  label,
  placeholder,
  icon: Icon,
  query,
  selectedLocation,
  disabled,
  searching,
  onQueryChange,
  onSelect,
  onSearchingChange
}: LocationSearchProps) {
  const [results, setResults] = useState<Location[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function handleChange(value: string) {
    onQueryChange(value);
    onSelect(null);
    setResults([]);
    setError("");
  }

  function selectLocation(location: Location) {
    onSelect(location);
    setResults([]);
    setError("");
  }

  async function searchLocation() {
    if (!query.trim() || disabled || searching || loading) return;

    setLoading(true);
    onSearchingChange(true);
    setError("");
    setResults([]);
    onSelect(null);

    try {
      const locations = await geocodePlace(query.trim());

      if (locations.length === 0) {
        setError("No locations found. Try adding a city or street name.");
      } else if (locations.length === 1) {
        selectLocation(locations[0]);
      } else {
        setResults(locations);
      }
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setLoading(false);
      onSearchingChange(false);
    }
  }

  return (
    <div className={styles.locationSearch}>
      <label htmlFor={id}>
        <Icon size={16} />
        {label}
      </label>

      <div className={styles.searchInput}>
        <input
          id={id}
          value={query}
          placeholder={placeholder}
          maxLength={200}
          disabled={disabled || searching}
          onChange={event => handleChange(event.target.value)}
          onKeyDown={event => {
            if (event.key === "Enter") {
              event.preventDefault();
              void searchLocation();
            }
          }}
        />

        {query && (
          <button
            type="button"
            className={styles.clearButton}
            aria-label={`Clear ${label.toLowerCase()}`}
            disabled={disabled || searching}
            onClick={() => handleChange("")}
          >
            <X size={15} />
          </button>
        )}

        <button
          type="button"
          className={styles.searchButton}
          aria-label={`Search ${label.toLowerCase()}`}
          disabled={!query.trim() || disabled || searching}
          onClick={() => void searchLocation()}
        >
          {loading ? (
            <LoaderCircle className={styles.spinner} size={17} />
          ) : (
            <Search size={17} />
          )}
        </button>
      </div>

      {loading && (
        <p className={styles.hint} role="status">
          Searching for locations...
        </p>
      )}

      {results.length > 0 && (
        <div className={styles.results}>
          <p className={styles.hint}>Select a matching location</p>

          {results.map(location => (
            <button
              key={location.placeId}
              type="button"
              disabled={disabled || searching}
              onClick={() => selectLocation(location)}
            >
              <MapPin size={17} />

              <div>
                <strong>{location.name}</strong>
                <small>{location.address}</small>
              </div>
            </button>
          ))}
        </div>
      )}

      {selectedLocation && (
        <div className={styles.selectedLocation}>
          <CheckCircle2 size={18} />

          <div>
            <strong>{selectedLocation.name}</strong>
            <small>{selectedLocation.address}</small>
          </div>
        </div>
      )}

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default LocationSearch;