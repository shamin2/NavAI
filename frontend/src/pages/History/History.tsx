import { useEffect, useState } from "react";
import {
  History as HistoryIcon,
  MapPin,
  Route,
  Clock3,
  Trash2,
  ChevronDown,
  LoaderCircle
} from "lucide-react";
import ConfirmationModal from "../../components/ConfirmationModal/ConfirmationModal";
import { getTrips, getTrip, deleteTrip } from "../../services/trip.service";
import { getErrorMessage } from "../../utils/error";
import type { Trip, TripDetails } from "../../types/trip";
import styles from "./History.module.scss";

function History() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTrip, setSelectedTrip] = useState<TripDetails | null>(null);
  const [tripToDelete, setTripToDelete] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    let active = true;

    getTrips()
      .then(data => {
        if (active) setTrips(data);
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

  async function viewTrip(id: string) {
    if (busy || deleting) return;

    if (selectedTrip?.id === id) {
      setSelectedTrip(null);
      return;
    }

    setBusy(true);
    setError("");

    try {
      const trip = await getTrip(id);
      setSelectedTrip(trip);
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  function openDeleteModal(trip: Trip) {
    setDeleteError("");
    setTripToDelete(trip);
  }

  function closeDeleteModal() {
    if (deleting) return;

    setTripToDelete(null);
    setDeleteError("");
  }

  async function removeTrip() {
    if (!tripToDelete || deleting) return;

    setDeleting(true);
    setDeleteError("");

    try {
      await deleteTrip(tripToDelete.id);

      setTrips(previous =>
        previous.filter(trip => trip.id !== tripToDelete.id)
      );

      if (selectedTrip?.id === tripToDelete.id) {
        setSelectedTrip(null);
      }

      setTripToDelete(null);
    } catch (error) {
      setDeleteError(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.heading}>
        <h2>Trip history</h2>
        <p>Review and manage your previously saved journeys.</p>
      </div>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <div className={styles.empty}>
          <LoaderCircle size={30} className={styles.spinner} />
          <p>Loading your journeys...</p>
        </div>
      ) : trips.length === 0 && !error ? (
        <div className={styles.empty}>
          <HistoryIcon size={38} />
          <h3>No journeys yet</h3>
          <p>Your confirmed trips will appear here.</p>
        </div>
      ) : (
        <div className={styles.trips}>
          {trips.map(trip => (
            <article className={styles.trip} key={trip.id}>
              <div className={styles.tripHeader}>
                <div className={styles.tripIcon}>
                  <Route size={23} />
                </div>

                <div className={styles.tripTitle}>
                  <h3>{trip.title}</h3>
                  <p>{new Date(trip.created_at).toLocaleDateString()}</p>
                </div>

                <span className={styles.status}>{trip.status}</span>
              </div>

              <div className={styles.statistics}>
                <span>
                  <Route size={15} />
                  {trip.distance_meters === null
                    ? "—"
                    : `${(trip.distance_meters / 1000).toFixed(2)} km`}
                </span>

                <span>
                  <Clock3 size={15} />
                  {trip.duration_seconds === null
                    ? "—"
                    : `${Math.ceil(trip.duration_seconds / 60)} min`}
                </span>
              </div>

              <div className={styles.actions}>
                <button
                  disabled={busy || deleting}
                  aria-expanded={selectedTrip?.id === trip.id}
                  onClick={() => void viewTrip(trip.id)}
                >
                  <ChevronDown size={16} />
                  {selectedTrip?.id === trip.id
                    ? "Hide details"
                    : "View details"}
                </button>

                <button
                  className={styles.delete}
                  disabled={busy || deleting}
                  onClick={() => openDeleteModal(trip)}
                >
                  <Trash2 size={16} />
                  Delete
                </button>
              </div>

              {selectedTrip?.id === trip.id && (
                <div className={styles.details}>
                  <div>
                    <MapPin size={16} />
                    <section>
                      <small>Starting point</small>
                      <p>{selectedTrip.origin}</p>
                    </section>
                  </div>

                  {selectedTrip.stops.map(stop => (
                    <div key={stop.id}>
                      <MapPin size={16} />
                      <section>
                        <small>Stop {stop.stop_order}</small>
                        <p>{stop.place_name}</p>
                        <p>{stop.address}</p>
                        <small>
                          {stop.duration_minutes} min estimated stop
                        </small>
                      </section>
                    </div>
                  ))}

                  <div>
                    <MapPin size={16} />
                    <section>
                      <small>Destination</small>
                      <p>{selectedTrip.destination}</p>
                    </section>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      <ConfirmationModal
        open={!!tripToDelete}
        title="Delete journey?"
        description="Are you sure you want to delete this journey? This action cannot be undone."
        itemName={tripToDelete?.title}
        variant="danger"
        confirmLabel="Delete journey"
        loadingLabel="Deleting..."
        loading={deleting}
        error={deleteError}
        onConfirm={() => void removeTrip()}
        onCancel={closeDeleteModal}
      />
    </main>
  );
}

export default History;