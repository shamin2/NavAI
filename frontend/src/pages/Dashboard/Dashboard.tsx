import { useState } from "react";
import JourneyBanner from "../../components/JourneyBanner/JourneyBanner";
import TripAssistant from "../../components/TripAssistant/TripAssistant";
import MapView from "../../components/MapView/MapView";
import TripSummary from "../../components/TripSummary/TripSummary";
import TripConfirmation from "../../components/TripConfirmation/TripConfirmation";
import ConfirmationModal from "../../components/ConfirmationModal/ConfirmationModal";
import { useTripPlanner } from "../../hooks/useTripPlanner";
import { useLocation } from "../../hooks/useLocation";
import { useNavigation } from "../../hooks/useNavigation";
import styles from "./Dashboard.module.scss";

function Dashboard() {
  const [journeyKey, setJourneyKey] = useState(0);
  const [showDiscardModal, setShowDiscardModal] = useState(false);

  const planner = useTripPlanner();
  const gps = useLocation();
  const plan = planner.result?.plan;

  const navigation = useNavigation(
    planner.savedTrip ? plan : null,
    gps.tracking ? gps.location : null
  );

  const remainingStops = plan?.stops.slice(navigation.completedStops);

  const remainingStopDuration = remainingStops?.reduce(
    (total, stop) => total + stop.durationMinutes * 60,
    0
  ) ?? 0;

  const duration = navigation.route
    ? navigation.route.durationSeconds + remainingStopDuration
    : plan?.totalDurationSeconds;

  function resetJourney() {
    if (planner.resetPlanner()) {
      gps.stopTracking();
      setJourneyKey(previous => previous + 1);
      setShowDiscardModal(false);
    }
  }

  function requestNewJourney() {
    if (planner.confirming) return;

    const hasUnsavedJourney = !planner.savedTrip && (
      !!plan ||
      planner.messages.length > 0 ||
      planner.loading
    );

    if (hasUnsavedJourney) {
      setShowDiscardModal(true);
      return;
    }

    resetJourney();
  }

  function toggleLocation() {
    if (gps.tracking) {
      gps.stopTracking();
    } else {
      gps.startTracking();
    }
  }

  return (
    <main className={styles.dashboard}>
      <JourneyBanner onNewJourney={requestNewJourney} />

      <div className={styles.workspace}>
        <TripAssistant
          key={journeyKey}
          messages={planner.messages}
          loading={planner.loading || planner.confirming}
          error={planner.error}
          onSend={planner.sendMessage}
          onManualPlan={planner.planManually}
        />

        <section className={styles.routeSection}>
          <MapView
            key={journeyKey}
            plan={plan}
            route={navigation.route}
            location={gps.location}
            tracking={gps.tracking}
            recalculating={navigation.recalculating}
            onToggleLocation={toggleLocation}
          />

          <TripSummary
            distanceMeters={navigation.route?.distanceMeters ?? plan?.route.distanceMeters}
            durationSeconds={duration}
            stopCount={remainingStops?.length}
          />

          {(gps.error || navigation.error) && (
            <p className={styles.navigationError} role="alert">
              {gps.error || navigation.error}
            </p>
          )}

          {navigation.arrived && (
            <p className={styles.arrival} role="status">
              You have arrived at your destination.
            </p>
          )}

          {plan && planner.result?.planId && (
            <TripConfirmation
              plan={plan}
              loading={planner.confirming}
              saved={!!planner.savedTrip}
              error={planner.confirmationError}
              onConfirm={planner.confirmTrip}
              onCancel={planner.cancelTrip}
            />
          )}
        </section>
      </div>

      <ConfirmationModal
        open={showDiscardModal}
        title="Discard current journey?"
        description="Your unsaved route and current conversation will be cleared if you start a new journey."
        itemName={plan?.title}
        variant="danger"
        confirmLabel="Discard journey"
        onConfirm={resetJourney}
        onCancel={() => setShowDiscardModal(false)}
      />
    </main>
  );
}

export default Dashboard;