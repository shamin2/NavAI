import { useEffect, useState } from "react";
import {
  Settings2,
  Fuel,
  Accessibility,
  Route,
  MapPin,
  ShieldCheck,
  Save,
  Trash2,
  LoaderCircle
} from "lucide-react";
import ConfirmationModal from "../../components/ConfirmationModal/ConfirmationModal";
import {
  getPreferences,
  savePreference,
  deletePreference
} from "../../services/preference.service";
import { getErrorMessage } from "../../utils/error";
import type {
  Preference,
  PreferenceKey,
  PreferenceValue,
  FuelType
} from "../../types/preference";
import styles from "./Preferences.module.scss";

const fuelTypes: FuelType[] = [
  "gasoline",
  "diesel",
  "electric",
  "hybrid"
];

const preferenceLabels: Record<PreferenceKey, string> = {
  avoid_tolls: "Avoid tolls",
  accessibility: "Accessibility",
  fuel_type: "Fuel type",
  usual_destination: "Usual destination"
};

function Preferences() {
  const [preferences, setPreferences] = useState<Preference[]>([]);
  const [destination, setDestination] = useState("");
  const [preferenceToDelete, setPreferenceToDelete] = useState<PreferenceKey | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    getPreferences()
      .then(data => {
        if (!active) return;

        setPreferences(data);

        const usualDestination = data.find(
          preference => preference.preference_key === "usual_destination"
        );

        if (typeof usualDestination?.preference_value === "string") {
          setDestination(usualDestination.preference_value);
        }
      })
      .catch(error => {
        if (active) setError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function getValue(key: PreferenceKey) {
    return preferences.find(
      preference => preference.preference_key === key
    )?.preference_value;
  }

  async function updatePreference(key: PreferenceKey, value: PreferenceValue) {
    if (busy || deleting) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      await savePreference(key, value);
      setPreferences(await getPreferences());
      setNotice("Preference saved successfully.");
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  function openDeleteModal(key: PreferenceKey) {
    setDeleteError("");
    setPreferenceToDelete(key);
  }

  function closeDeleteModal() {
    if (deleting) return;

    setPreferenceToDelete(null);
    setDeleteError("");
  }

  async function removePreference() {
    if (!preferenceToDelete || busy || deleting) return;

    setDeleting(true);
    setDeleteError("");
    setNotice("");

    try {
      await deletePreference(preferenceToDelete);

      setPreferences(previous =>
        previous.filter(
          preference => preference.preference_key !== preferenceToDelete
        )
      );

      if (preferenceToDelete === "usual_destination") {
        setDestination("");
      }

      setPreferenceToDelete(null);
      setNotice("Preference removed.");
    } catch (error) {
      setDeleteError(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.heading}>
        <h2>Preferences</h2>
        <p>Personalize your journeys and manage what NavAI remembers.</p>
      </div>

      <div className={styles.privacy}>
        <ShieldCheck size={23} />
        <div>
          <h3>You control your preferences</h3>
          <p>
            Your saved preferences can help NavAI personalize future journeys.
            You can update or remove them at any time.
            Live GPS history is not stored as a preference.
          </p>
        </div>
      </div>

      {error && <p className={styles.error} role="alert">{error}</p>}
      {notice && <p className={styles.notice} role="status">{notice}</p>}

      {loading ? (
        <div className={styles.loading}>
          <LoaderCircle size={24} />
          Loading preferences...
        </div>
      ) : (
        <div className={styles.settings}>
          <section className={styles.setting}>
            <div className={styles.settingHeader}>
              <Route size={21} />
              <div>
                <h3>Avoid tolls</h3>
                <p>Prefer routes without toll roads when supported.</p>
              </div>
            </div>

            <div className={styles.controls}>
              <button
                className={getValue("avoid_tolls") === true ? styles.active : ""}
                disabled={busy || deleting}
                aria-pressed={getValue("avoid_tolls") === true}
                onClick={() => void updatePreference("avoid_tolls", true)}
              >
                Enabled
              </button>

              <button
                className={getValue("avoid_tolls") === false ? styles.active : ""}
                disabled={busy || deleting}
                aria-pressed={getValue("avoid_tolls") === false}
                onClick={() => void updatePreference("avoid_tolls", false)}
              >
                Disabled
              </button>

              <button
                className={styles.remove}
                disabled={busy || deleting || getValue("avoid_tolls") === undefined}
                aria-label="Remove toll preference"
                onClick={() => openDeleteModal("avoid_tolls")}
              >
                <Trash2 size={16} />
              </button>
            </div>
          </section>

          <section className={styles.setting}>
            <div className={styles.settingHeader}>
              <Accessibility size={21} />
              <div>
                <h3>Accessibility</h3>
                <p>Prefer accessible locations when verified information is available.</p>
              </div>
            </div>

            <div className={styles.controls}>
              <button
                className={getValue("accessibility") === true ? styles.active : ""}
                disabled={busy || deleting}
                aria-pressed={getValue("accessibility") === true}
                onClick={() => void updatePreference("accessibility", true)}
              >
                Enabled
              </button>

              <button
                className={getValue("accessibility") === false ? styles.active : ""}
                disabled={busy || deleting}
                aria-pressed={getValue("accessibility") === false}
                onClick={() => void updatePreference("accessibility", false)}
              >
                Disabled
              </button>

              <button
                className={styles.remove}
                disabled={busy || deleting || getValue("accessibility") === undefined}
                aria-label="Remove accessibility preference"
                onClick={() => openDeleteModal("accessibility")}
              >
                <Trash2 size={16} />
              </button>
            </div>
          </section>

          <section className={styles.setting}>
            <div className={styles.settingHeader}>
              <Fuel size={21} />
              <div>
                <h3>Fuel type</h3>
                <p>Help NavAI suggest relevant fuel or charging stops.</p>
              </div>
            </div>

            <div className={styles.controls}>
              <select
                aria-label="Fuel type"
                value={String(getValue("fuel_type") ?? "")}
                disabled={busy || deleting}
                onChange={event => {
                  if (event.target.value) {
                    void updatePreference("fuel_type", event.target.value);
                  }
                }}
              >
                <option value="" disabled>Select fuel type</option>

                {fuelTypes.map(fuel => (
                  <option value={fuel} key={fuel}>
                    {fuel.charAt(0).toUpperCase() + fuel.slice(1)}
                  </option>
                ))}
              </select>

              <button
                className={styles.remove}
                disabled={busy || deleting || getValue("fuel_type") === undefined}
                aria-label="Remove fuel preference"
                onClick={() => openDeleteModal("fuel_type")}
              >
                <Trash2 size={16} />
              </button>
            </div>
          </section>

          <section className={styles.setting}>
            <div className={styles.settingHeader}>
              <MapPin size={21} />
              <div>
                <h3>Usual destination</h3>
                <p>Save a frequently visited destination for future planning.</p>
              </div>
            </div>

            <div className={styles.controls}>
              <input
                aria-label="Usual destination"
                value={destination}
                maxLength={200}
                disabled={busy || deleting}
                placeholder="e.g. Memorial University"
                onChange={event => setDestination(event.target.value)}
              />

              <button
                className={styles.save}
                disabled={busy || deleting || !destination.trim()}
                onClick={() => void updatePreference("usual_destination", destination.trim())}
              >
                <Save size={15} />
                Save
              </button>

              <button
                className={styles.remove}
                disabled={busy || deleting || getValue("usual_destination") === undefined}
                aria-label="Remove usual destination"
                onClick={() => openDeleteModal("usual_destination")}
              >
                <Trash2 size={16} />
              </button>
            </div>
          </section>
        </div>
      )}

      <section className={styles.memory}>
        <div className={styles.memoryHeader}>
          <Settings2 size={20} />
          <h3>Saved memory</h3>
          <span>{preferences.length} saved</span>
        </div>

        {preferences.length === 0 ? (
          <p>No preferences are currently saved.</p>
        ) : (
          preferences.map(preference => (
            <div className={styles.memoryItem} key={preference.id}>
              <div>
                <strong>{preferenceLabels[preference.preference_key]}</strong>
                <p>{String(preference.preference_value)}</p>
              </div>

              <button
                disabled={busy || deleting}
                aria-label={`Remove ${preferenceLabels[preference.preference_key]}`}
                onClick={() => openDeleteModal(preference.preference_key)}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))
        )}
      </section>

      <ConfirmationModal
        open={!!preferenceToDelete}
        title="Remove preference?"
        description="NavAI will no longer remember this preference for future journeys."
        itemName={preferenceToDelete
          ? `${preferenceLabels[preferenceToDelete]}: ${String(getValue(preferenceToDelete))}`
          : undefined}
        variant="danger"
        confirmLabel="Remove preference"
        loadingLabel="Removing..."
        loading={deleting}
        error={deleteError}
        onConfirm={() => void removePreference()}
        onCancel={closeDeleteModal}
      />
    </main>
  );
}

export default Preferences;