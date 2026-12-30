import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import * as Crypto from 'expo-crypto';
import { getLocales } from 'expo-localization';

import OrchardMap, {
  type Coordinates,
  type OrchardMapHandle,
} from './components/iPlanted';
import PlacementControls from './components/PlacementControls';
import PlantDetailModal from './components/PlantDetailModal';
import PlantNameCard from './components/PlantNameCard';
import PlantListView from './components/PlantListView';
import ExploreModal from './components/ExploreModal';
import QuickGuideView from './components/QuickGuideView';
import SettingsModal from './components/SettingsModal';
import DesignSystemPreview from './components/DesignSystemPreview';
import PlantFormModal, {
  type PlantFormValues,
} from './components/PlantFormModal';
import {
  getDetailTitle,
  resolveSelectedPlant,
  type PlantCandidate,
  type PlantRecord,
} from './domain/plant';
import { openAppDatabase } from './db/database';
import {
  createPlantsRepository,
  type PlantsRepository,
} from './db/plantsRepository';
import {
  getOneTimeLocation,
  openLocationSettings,
  type LocationOutcome,
} from './features/locationService';
import { exportPlantsCsv } from './features/csvExport';
import { pickImportCsv } from './features/csvImport';
import {
  createExploreFilter,
  filterPlants,
  isExploreFilterActive,
  plantMatchesExploreFilter,
  resolveFilterMonth,
  type ExploreFilter,
} from './domain/exploreFilter';
import {
  ACTIVITY_LABELS,
  MONTH_SHORT_LABELS,
} from './domain/activities';
import { getInitialMapRegion } from './domain/starterRegion';
import type { ListSortMode } from './domain/plantList';
import {
  loadQuickGuideSeen,
  saveQuickGuideSeen,
} from './features/quickGuidePreference';
import ModalScreen from './components/ui/ModalScreen';
import {
  ThemeProvider,
  useTheme,
  useThemedStyles,
  type Theme,
} from './theme/ThemeProvider';
import { useTextScale } from './theme/useTextScale';
import {
  MIN_TOUCH_TARGET,
  PRESSED_OPACITY,
  radii,
  spacing,
  tabularNums,
  typography,
} from './theme/tokens';

type UiState =
  | { kind: 'idle' }
  | { kind: 'placing'; candidate: PlantCandidate | null }
  | { kind: 'creating'; candidate: PlantCandidate }
  | { kind: 'viewing'; plantId: string }
  | { kind: 'editing'; plantId: string }
  | { kind: 'adjusting'; plantId: string; candidate: PlantCandidate | null }
  | { kind: 'exploring' }
  | { kind: 'settings' }
  | { kind: 'quickGuide' }
  | { kind: 'designPreview' };

const SORT_LABELS: Record<ListSortMode, string> = {
  alpha: 'A-Z',
  recent: 'Added',
  planted: 'Planted',
};

type BootState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | {
      kind: 'ready';
      repository: PlantsRepository;
      plants: PlantRecord[];
      /** The first run shows the Quick guide before the map. */
      showQuickGuide: boolean;
    };

function LoadingScreen() {
  const { colors, statusBarStyle } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.centre}>
      <ActivityIndicator color={colors.primary} />
      <Text style={[styles.centreText, { color: colors.textPrimary }]}>
        Opening your plant records...
      </Text>
      <StatusBar style={statusBarStyle} />
    </View>
  );
}

function ErrorScreen({ message }: { message: string }) {
  const insets = useSafeAreaInsets();
  const { colors, statusBarStyle } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.errorContent,
          {
            paddingTop: insets.top + spacing[16],
            paddingBottom: insets.bottom + spacing[16],
          },
        ]}
      >
        <Text style={[styles.errorTitle, { color: colors.destructive }]}>
          iPlanted could not open its records
        </Text>
        <Text style={[styles.errorText, { color: colors.textSecondary }]}>
          {message}
        </Text>
        <Text style={[styles.errorText, { color: colors.textSecondary }]}>
          Close the app and open it again. If the problem stays, tell the owner
          of the project what this message says.
        </Text>
      </ScrollView>
      <StatusBar style={statusBarStyle} />
    </View>
  );
}

function OrchardScreen({
  repository,
  initialPlants,
  initialShowQuickGuide,
}: {
  repository: PlantsRepository;
  initialPlants: PlantRecord[];
  initialShowQuickGuide: boolean;
}) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { colors, overlay } = theme;
  const styles = useThemedStyles(createStyles);
  const { isAccessibilityText, isLargeText, isXXLText } = useTextScale();
  const mapRef = useRef<OrchardMapHandle | null>(null);
  const gpsRequestId = useRef(0);

  const [plants, setPlants] = useState<PlantRecord[]>(initialPlants);
  // The first run opens on the guide, so the map never flashes behind it.
  const [ui, setUi] = useState<UiState>(
    initialShowQuickGuide ? { kind: 'quickGuide' } : { kind: 'idle' },
  );
  // Start on the most recent plant, or on the country in the phone's locale.
  const [initialRegion] = useState(() =>
    getInitialMapRegion(initialPlants, getLocales()[0]?.regionCode),
  );
  const [myLocationEnabled, setMyLocationEnabled] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [exploreFilter, setExploreFilter] = useState<ExploreFilter>(() =>
    createExploreFilter(),
  );
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // The pin whose floating name card is open while the map is idle.
  const [selectedPlantId, setSelectedPlantId] = useState<string | null>(null);
  // Mirrors selectedPlantId, so a fast second tap on a pin sees the current
  // selection before React has re-rendered.
  const selectedPlantIdRef = useRef<string | null>(null);
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
  const [listSortMode, setListSortMode] = useState<ListSortMode>('alpha');
  // Where Add started, so Cancel and Save return to the same view.
  const addReturnViewRef = useRef<'map' | 'list'>('map');

  function selectPlant(plantId: string | null) {
    selectedPlantIdRef.current = plantId;
    setSelectedPlantId(plantId);
  }

  function handleShowMap() {
    if (viewMode === 'map') {
      return;
    }
    selectPlant(null);
    setViewMode('map');
  }

  function handleShowList() {
    if (viewMode === 'list') {
      return;
    }
    // The name card never floats over the list, and the list opens A-Z.
    selectPlant(null);
    setListSortMode('alpha');
    setViewMode('list');
  }

  function handleCycleSort() {
    setListSortMode((current) =>
      current === 'alpha' ? 'recent' : current === 'recent' ? 'planted' : 'alpha',
    );
  }

  function handleOpenPlantFromList(plantId: string) {
    setUi({ kind: 'viewing', plantId });
  }

  // Cold-start location. Separate from gpsRequestId and isLocating, so it
  // never cancels, or is cancelled by, Locate me and Use my location.
  const startupAttempted = useRef(false);
  const mapReady = useRef(false);
  const startupCanMoveCamera = useRef(true);
  // Only the first start with no saved plants moves the camera to the fix.
  const startupMayZoom = useRef(initialPlants.length === 0);
  const uiKind = useRef(ui.kind);
  uiKind.current = ui.kind;

  useEffect(() => {
    if (notice === null) {
      return;
    }
    AccessibilityInfo.announceForAccessibility(notice);
    const timer = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  async function runStartupLocation() {
    const outcome = await getOneTimeLocation('balanced');
    if (outcome.kind !== 'ok') {
      // Stay quiet: the map already shows a sensible place.
      return;
    }
    setMyLocationEnabled(true);
    if (!startupCanMoveCamera.current || !startupMayZoom.current) {
      return;
    }
    if (uiKind.current !== 'idle') {
      return;
    }
    mapRef.current?.centerOn(
      outcome.coordinates,
      outcome.isReduced ? 'reduced' : 'orchard',
    );
  }

  /**
   * The cold-start fix waits for a ready map and an idle screen, so it never
   * moves the camera while the first-run guide is still open.
   */
  function runStartupLocationWhenReady() {
    if (startupAttempted.current || !mapReady.current) {
      return;
    }
    if (uiKind.current !== 'idle') {
      return;
    }
    startupAttempted.current = true;
    void runStartupLocation();
  }

  function handleMapReady() {
    mapReady.current = true;
    runStartupLocationWhenReady();
  }

  function handleDismissQuickGuide() {
    void saveQuickGuideSeen();
    uiKind.current = 'idle';
    setUi({ kind: 'idle' });
    runStartupLocationWhenReady();
  }

  function handleMapInteract() {
    startupCanMoveCamera.current = false;
  }

  function cancelPendingGps() {
    gpsRequestId.current += 1;
    setIsLocating(false);
  }

  function showLocationFailure(
    outcome: Exclude<LocationOutcome, { kind: 'ok' }>,
  ) {
    if (outcome.kind === 'denied') {
      if (outcome.canAskAgain) {
        Alert.alert(
          'Location is off',
          'Allow location access when iPhone asks. You can still tap the map to place a plant.',
        );
      } else {
        Alert.alert(
          'Location is off',
          'Location access is off for Expo Go. Open Settings and turn on Location to use this feature. You can still tap the map to place a plant.',
          [
            { text: 'Not now', style: 'cancel' },
            {
              text: 'Open Settings',
              onPress: () => {
                void openLocationSettings();
              },
            },
          ],
        );
      }
      return;
    }
    if (outcome.kind === 'timeout') {
      setNotice(
        'Location took too long. Tap the map to place the plant, or try again.',
      );
      return;
    }
    setNotice(outcome.message);
  }

  async function handleLocateMe() {
    const requestId = ++gpsRequestId.current;
    setIsLocating(true);
    const outcome = await getOneTimeLocation('balanced');
    if (requestId !== gpsRequestId.current) {
      return;
    }
    setIsLocating(false);

    if (outcome.kind !== 'ok') {
      showLocationFailure(outcome);
      return;
    }

    setMyLocationEnabled(true);
    // Locate me always returns the map to north-up, even after a rotation.
    mapRef.current?.centerOn(outcome.coordinates, 'orchard', {
      resetHeading: true,
    });
    if (outcome.isReduced) {
      setNotice(
        'Location is approximate. Turn on Precise Location in Settings for a closer fix.',
      );
    }
  }

  async function handleUseMyLocation() {
    const active = ui;
    if (active.kind !== 'placing' && active.kind !== 'adjusting') {
      return;
    }

    const requestId = ++gpsRequestId.current;
    setIsLocating(true);
    const outcome = await getOneTimeLocation('highest');
    if (requestId !== gpsRequestId.current) {
      return;
    }
    setIsLocating(false);

    if (outcome.kind !== 'ok') {
      showLocationFailure(outcome);
      return;
    }

    setMyLocationEnabled(true);

    if (outcome.isReduced) {
      setNotice(
        'Precise Location is turned off. Turn it on in iOS Settings for Expo Go, or tap the map to place the plant.',
      );
      return;
    }

    const candidate: PlantCandidate = {
      ...outcome.coordinates,
      location_source: 'gps',
      accuracy_m: outcome.accuracy,
    };
    setUi(
      active.kind === 'adjusting'
        ? { kind: 'adjusting', plantId: active.plantId, candidate }
        : { kind: 'placing', candidate },
    );
    mapRef.current?.centerOn(outcome.coordinates, 'orchard');
  }

  function handleAddPlacing() {
    addReturnViewRef.current = viewMode;
    cancelPendingGps();
    selectPlant(null);
    setNotice(null);
    setUi({ kind: 'placing', candidate: null });
  }

  function handleMapPress(coords: Coordinates) {
    if (ui.kind === 'placing') {
      cancelPendingGps();
      setUi({
        kind: 'placing',
        candidate: {
          ...coords,
          location_source: 'manual',
          accuracy_m: null,
        },
      });
    } else if (ui.kind === 'idle') {
      // A tap on empty map closes the name card.
      selectPlant(null);
    } else if (ui.kind === 'adjusting') {
      cancelPendingGps();
      setUi({
        kind: 'adjusting',
        plantId: ui.plantId,
        candidate: {
          ...coords,
          location_source: 'manual',
          accuracy_m: null,
        },
      });
    }
  }

  function handleCancelPlacing() {
    cancelPendingGps();
    setViewMode(addReturnViewRef.current);
    setUi({ kind: 'idle' });
  }

  function handleContinueToCreate() {
    if (ui.kind !== 'placing' || ui.candidate === null) {
      return;
    }
    cancelPendingGps();
    setUi({ kind: 'creating', candidate: ui.candidate });
  }

  function handleBackFromCreate() {
    if (ui.kind !== 'creating') {
      return;
    }
    setUi({ kind: 'placing', candidate: ui.candidate });
  }

  async function refreshPlants() {
    setPlants(await repository.getAllPlants());
  }

  async function handleSavePlant(values: PlantFormValues) {
    const active = ui;

    if (active.kind === 'creating') {
      const candidate = active.candidate;
      const saved = await repository.createPlant({
        ...values,
        latitude: candidate.latitude,
        longitude: candidate.longitude,
        location_source: candidate.location_source,
        accuracy_m: candidate.accuracy_m,
      });
      await refreshPlants();
      const filterCleared =
        isExploreFilterActive(exploreFilter) &&
        !plantMatchesExploreFilter(saved, exploreFilter);
      if (filterCleared) {
        setExploreFilter(createExploreFilter());
      }
      setViewMode(addReturnViewRef.current);
      setUi({ kind: 'idle' });
      setNotice(
        filterCleared
          ? 'Filter cleared so you can see your saved plant'
          : 'Plant saved.',
      );
      return;
    }

    if (active.kind === 'editing') {
      const plant = plants.find((item) => item.id === active.plantId);
      if (!plant) {
        throw new Error('This plant is no longer in the list.');
      }
      const updated = await repository.updatePlant(active.plantId, {
        ...values,
        latitude: plant.latitude,
        longitude: plant.longitude,
        location_source: plant.location_source,
        accuracy_m: plant.accuracy_m,
      });
      if (updated === null) {
        throw new Error('This plant is no longer in the list.');
      }
      await refreshPlants();
      const filterCleared =
        isExploreFilterActive(exploreFilter) &&
        !plantMatchesExploreFilter(updated, exploreFilter);
      if (filterCleared) {
        setExploreFilter(createExploreFilter());
      }
      setUi({ kind: 'viewing', plantId: active.plantId });
      setNotice(
        filterCleared
          ? 'Filter cleared so you can see your saved plant'
          : 'Plant updated.',
      );
      return;
    }

    throw new Error('No plant form is open.');
  }

  function handleMarkerPress(plantId: string) {
    setNotice(null);
    // The first tap selects the pin and shows its name card. A second tap on
    // the same pin, including a fast double tap, opens the full detail.
    if (selectedPlantIdRef.current === plantId) {
      setUi({ kind: 'viewing', plantId });
      return;
    }
    selectPlant(plantId);
  }

  function handleOpenSelectedPlant() {
    const plantId = selectedPlantIdRef.current;
    if (plantId === null) {
      return;
    }
    setUi({ kind: 'viewing', plantId });
  }

  function handleCloseDetail() {
    selectPlant(null);
    setUi({ kind: 'idle' });
  }

  function handleEditPlant(plantId: string) {
    setUi({ kind: 'editing', plantId });
  }

  function handleCancelEdit() {
    if (ui.kind !== 'editing') {
      return;
    }
    setUi({ kind: 'viewing', plantId: ui.plantId });
  }

  function handleDeletePlant(plant: PlantRecord) {
    Alert.alert(
      'Delete this plant?',
      `"${getDetailTitle(plant)}" will be permanently removed. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            void deletePlant(plant.id);
          },
        },
      ],
    );
  }

  async function deletePlant(plantId: string) {
    try {
      await repository.deletePlant(plantId);
      const remaining = await repository.getAllPlants();
      setPlants(remaining);
      if (
        isExploreFilterActive(exploreFilter) &&
        filterPlants(remaining, exploreFilter).length === 0
      ) {
        setExploreFilter(createExploreFilter());
      }
      selectPlant(null);
      setUi({ kind: 'idle' });
      setNotice('Plant deleted.');
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : 'Could not delete this plant. Try again.',
      );
    }
  }

  function handleOpenExplore() {
    selectPlant(null);
    setNotice(null);
    setUi({ kind: 'exploring' });
  }

  function handleOpenSettings() {
    selectPlant(null);
    setNotice(null);
    setUi({ kind: 'settings' });
  }

  function handleCloseSettings() {
    setUi({ kind: 'idle' });
  }

  function handleApplyExploreFilter(next: ExploreFilter) {
    setExploreFilter(next);
    setUi({ kind: 'idle' });
    setNotice(null);
  }

  function handleClearFilter() {
    setExploreFilter(createExploreFilter());
  }

  async function handleExportCsv() {
    if (isExporting) {
      return;
    }
    setIsExporting(true);
    try {
      const allPlants = await repository.getAllPlants();
      await exportPlantsCsv(allPlants);
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : 'Could not export the CSV. Try again.',
      );
    } finally {
      setIsExporting(false);
    }
  }

  async function runImport(records: PlantRecord[], count: number) {
    setIsImporting(true);
    try {
      await repository.replaceAllPlants(records);
      const reloaded = await repository.getAllPlants();
      setPlants(reloaded);
      setExploreFilter(createExploreFilter());
      setUi({ kind: 'idle' });
      setNotice(`Imported ${count} ${count === 1 ? 'plant' : 'plants'}.`);
    } catch {
      setNotice(
        'The import did not finish. Your old plant records are still here.',
      );
    } finally {
      setIsImporting(false);
    }
  }

  async function handleImportCsv() {
    if (isImporting) {
      return;
    }
    setIsImporting(true);
    try {
      const outcome = await pickImportCsv();
      if (outcome.kind === 'invalid') {
        Alert.alert(
          "Can't import this file",
          [outcome.message, ...outcome.hints].join('\n'),
        );
        return;
      }
      if (outcome.kind === 'cancelled') {
        return;
      }

      const incoming = outcome.plants.length;
      const current = plants.length;
      const message =
        incoming === 0
          ? `This file has no plants. Importing it will permanently delete all ${current} ${
              current === 1 ? 'plant' : 'plants'
            } on this device.`
          : `Replace all current records with ${incoming} ${
              incoming === 1 ? 'plant' : 'plants'
            } (and ${outcome.activityCount} seasonal ${
              outcome.activityCount === 1 ? 'activity' : 'activities'
            }) from this CSV? This will permanently replace your current ${current} ${
              current === 1 ? 'plant' : 'plants'
            }.`;

      Alert.alert('Replace all plant records?', message, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Replace everything',
          style: 'destructive',
          onPress: () => {
            void runImport(outcome.plants, incoming);
          },
        },
      ]);
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : 'Could not read that file. Try again.',
      );
    } finally {
      setIsImporting(false);
    }
  }

  function handleAdjustLocation(plantId: string) {
    const plant = plants.find((item) => item.id === plantId);
    cancelPendingGps();
    setNotice(null);
    setUi({ kind: 'adjusting', plantId, candidate: null });
    if (plant) {
      mapRef.current?.centerOn(
        { latitude: plant.latitude, longitude: plant.longitude },
        'orchard',
      );
    }
  }

  function handleCancelAdjust() {
    if (ui.kind !== 'adjusting') {
      return;
    }
    const plantId = ui.plantId;
    cancelPendingGps();
    setUi({ kind: 'viewing', plantId });
  }

  async function handleSaveLocation() {
    if (ui.kind !== 'adjusting' || ui.candidate === null) {
      return;
    }
    const plantId = ui.plantId;
    const candidate = ui.candidate;
    cancelPendingGps();

    try {
      const updated = await repository.updatePlantLocation(plantId, {
        latitude: candidate.latitude,
        longitude: candidate.longitude,
        location_source: candidate.location_source,
        accuracy_m: candidate.accuracy_m,
      });
      if (updated === null) {
        setPlants(await repository.getAllPlants());
        setUi({ kind: 'idle' });
        setNotice('That plant no longer exists.');
        return;
      }
      setPlants(await repository.getAllPlants());
      setUi({ kind: 'viewing', plantId });
      setNotice('Location saved.');
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : 'Could not save the new location. Try again.',
      );
    }
  }

  const mapMode: 'idle' | 'placing' | 'adjusting' =
    ui.kind === 'placing' || ui.kind === 'creating'
      ? 'placing'
      : ui.kind === 'adjusting'
        ? 'adjusting'
        : 'idle';

  const candidate: PlantCandidate | null =
    ui.kind === 'placing' || ui.kind === 'creating' || ui.kind === 'adjusting'
      ? ui.candidate
      : null;

  const viewingPlant =
    ui.kind === 'viewing'
      ? (plants.find((item) => item.id === ui.plantId) ?? null)
      : null;

  const editingPlant =
    ui.kind === 'editing'
      ? (plants.find((item) => item.id === ui.plantId) ?? null)
      : null;

  const visiblePlants = filterPlants(plants, exploreFilter);
  const selectedPlant =
    ui.kind === 'idle'
      ? resolveSelectedPlant(visiblePlants, selectedPlantId)
      : null;
  const filterActive = isExploreFilterActive(exploreFilter);
  const placingMode = ui.kind === 'placing' || ui.kind === 'adjusting';

  /** A short summary of the active filter, for the idle pill. */
  function filterSummary(): string {
    if (visiblePlants.length === 0) {
      return 'No matches';
    }
    const parts: string[] = [];
    const month =
      exploreFilter.monthChoice === null
        ? null
        : (MONTH_SHORT_LABELS[resolveFilterMonth(exploreFilter) - 1] ?? null);

    if (exploreFilter.activities.length > 0) {
      const labels = exploreFilter.activities
        .map((type) => ACTIVITY_LABELS[type])
        .join(', ');
      parts.push(month === null ? labels : `${labels} (${month})`);
    } else if (month !== null) {
      parts.push(`Any activity (${month})`);
    }
    if (exploreFilter.category !== null) {
      parts.push(exploreFilter.category);
    }
    if (exploreFilter.speciesCommon !== null) {
      parts.push(exploreFilter.speciesCommon);
    }
    return parts.length > 0 ? parts.join(' · ') : 'Filters on';
  }

  function placementPill() {
    if (candidate === null) {
      return (
        <View style={styles.placementPill} pointerEvents="none">
          <View style={styles.pillIconWell}>
            <SymbolView
              name="mappin.and.ellipse"
              size={20}
              tintColor={overlay.accent}
              accessibilityElementsHidden
              importantForAccessibility="no"
            />
          </View>
          <View style={styles.pillTextColumn}>
            <Text style={styles.pillTitle}>Tap anywhere on the map</Text>
            <Text style={styles.pillSubtitle}>
              {ui.kind === 'adjusting'
                ? 'Choose where this plant is growing'
                : 'Choose where your plant is growing'}
            </Text>
          </View>
        </View>
      );
    }

    const line =
      candidate.location_source === 'gps'
        ? candidate.accuracy_m === null
          ? 'GPS position · tap the map to refine'
          : `Accuracy ~${Math.round(candidate.accuracy_m)} m · tap the map to refine`
        : 'Tap elsewhere to move the pin';

    return (
      <View style={styles.placementPill} pointerEvents="none">
        <Text style={[styles.pillLine, tabularNums]}>{line}</Text>
      </View>
    );
  }

  const isList = viewMode === 'list';

  function locateButton() {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Locate me on the map"
        accessibilityState={{ disabled: isLocating, busy: isLocating }}
        disabled={isLocating}
        onPress={() => void handleLocateMe()}
        style={({ pressed }) => [
          styles.locateButton,
          (pressed || isLocating) && styles.pressed,
        ]}
      >
        {isLocating ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <SymbolView
            name="location.fill"
            size={20}
            tintColor={colors.primary}
            accessibilityElementsHidden
            importantForAccessibility="no"
          />
        )}
      </Pressable>
    );
  }

  function viewToggle() {
    return (
      <View
        style={[
          styles.viewToggle,
          {
            backgroundColor: isList ? colors.surfaceTrack : colors.idleDockBg,
            borderColor: isList ? colors.borderHairline : colors.idleDockBorder,
            shadowColor: overlay.shadow,
          },
          !isList && styles.mapChromeShadow,
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: !isList }}
          onPress={handleShowMap}
          hitSlop={{ top: spacing[4], bottom: spacing[4] }}
          style={({ pressed }) => [
            styles.viewToggleSegment,
            !isList && { backgroundColor: colors.segActive },
            pressed && styles.pressed,
          ]}
        >
          <Text
            numberOfLines={1}
            style={[
              styles.viewToggleLabel,
              { color: !isList ? colors.textHeading : colors.textSecondary },
            ]}
          >
            Map
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: isList }}
          onPress={handleShowList}
          hitSlop={{ top: spacing[4], bottom: spacing[4] }}
          style={({ pressed }) => [
            styles.viewToggleSegment,
            isList && { backgroundColor: colors.segActive },
            pressed && styles.pressed,
          ]}
        >
          <Text
            numberOfLines={1}
            style={[
              styles.viewToggleLabel,
              { color: isList ? colors.textHeading : colors.textSecondary },
            ]}
          >
            List
          </Text>
        </Pressable>
      </View>
    );
  }

  function sortButton() {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Sort: ${SORT_LABELS[listSortMode]}`}
        accessibilityHint="Changes the list order"
        onPress={handleCycleSort}
        style={({ pressed }) => [
          styles.sortButton,
          {
            backgroundColor: colors.surface,
            borderColor: colors.borderHairline,
            shadowColor: overlay.shadow,
          },
          pressed && styles.pressed,
        ]}
      >
        <SymbolView
          name="arrow.up.arrow.down"
          size={13}
          weight="semibold"
          tintColor={colors.primary}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
        <Text
          numberOfLines={1}
          style={[styles.sortLabel, { color: colors.primary }]}
        >
          {SORT_LABELS[listSortMode]}
        </Text>
      </Pressable>
    );
  }

  function renderTopRow() {
    if (isList && isXXLText) {
      // Extreme text: the sort button wraps beneath the toggle.
      return (
        <View style={styles.topColumn} pointerEvents="box-none">
          <View style={styles.topRowStart} pointerEvents="box-none">
            {viewToggle()}
          </View>
          <View style={styles.sortBelow} pointerEvents="box-none">
            {sortButton()}
          </View>
        </View>
      );
    }
    if (isLargeText) {
      // Enlarged text: no empty spacer, so both controls stay on one row.
      return (
        <View style={styles.topRowStart} pointerEvents="box-none">
          {isList ? viewToggle() : locateButton()}
          {isList ? (
            <View style={styles.topSpacer} pointerEvents="none" />
          ) : (
            viewToggle()
          )}
          {isList ? (
            sortButton()
          ) : (
            <View style={styles.topSpacer} pointerEvents="none" />
          )}
        </View>
      );
    }
    return (
      <View style={styles.topRow} pointerEvents="box-none">
        <View style={styles.topSide} pointerEvents="box-none">
          {isList ? null : locateButton()}
        </View>
        {viewToggle()}
        <View
          style={[styles.topSide, styles.topSideEnd]}
          pointerEvents="box-none"
        >
          {isList ? sortButton() : null}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <OrchardMap
        ref={mapRef}
        plants={visiblePlants}
        mode={mapMode}
        candidate={candidate}
        adjustingPlantId={ui.kind === 'adjusting' ? ui.plantId : null}
        isMyLocationEnabled={myLocationEnabled}
        selectedPlantId={selectedPlant?.id ?? null}
        initialRegion={initialRegion}
        onMapPress={handleMapPress}
        onMarkerPress={handleMarkerPress}
        onMapReady={handleMapReady}
        onUserInteract={handleMapInteract}
      />

      {viewMode === 'list' && ui.kind === 'idle' ? (
        <PlantListView
          plants={plants}
          visiblePlants={visiblePlants}
          filter={exploreFilter}
          sortMode={listSortMode}
          onOpenPlant={handleOpenPlantFromList}
          onClearFilters={handleClearFilter}
        />
      ) : null}

      <View
        style={[styles.topStack, { paddingTop: insets.top + spacing[16] }]}
        pointerEvents="box-none"
      >
        {ui.kind === 'idle' ? renderTopRow() : null}

        <View style={styles.topBanners} pointerEvents="box-none">
          {placingMode ? placementPill() : null}

          {notice !== null ? (
            <View style={styles.notice} pointerEvents="none">
              <Text style={[styles.noticeText, tabularNums]}>{notice}</Text>
            </View>
          ) : null}

          {plants.length === 0 &&
          ui.kind === 'idle' &&
          notice === null &&
          viewMode === 'map' ? (
            <View style={styles.notice} pointerEvents="none">
              <Text style={styles.noticeText}>
                No plants yet — tap Add to place your first plant
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      <PlacementControls
        mode={mapMode}
        hasCandidate={candidate !== null}
        isLocating={isLocating}
        banner={
          ui.kind === 'idle' && filterActive && plants.length > 0 ? (
            <View style={styles.filterPill}>
              <Text
                style={[styles.filterPillText, tabularNums]}
                numberOfLines={isAccessibilityText ? undefined : 1}
              >
                {filterSummary()}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear filters"
                hitSlop={8}
                onPress={handleClearFilter}
                style={({ pressed }) => [
                  styles.filterPillButton,
                  pressed && styles.pressed,
                ]}
              >
                <SymbolView
                  name="xmark"
                  size={15}
                  weight="semibold"
                  tintColor={colors.primary}
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                />
              </Pressable>
            </View>
          ) : null
        }
        aboveDock={
          selectedPlant !== null ? (
            <PlantNameCard
              plant={selectedPlant}
              onPress={handleOpenSelectedPlant}
            />
          ) : null
        }
        onAdd={handleAddPlacing}
        onExplore={handleOpenExplore}
        onSettings={handleOpenSettings}
        onUseMyLocation={() => void handleUseMyLocation()}
        onCancel={
          mapMode === 'adjusting' ? handleCancelAdjust : handleCancelPlacing
        }
        onContinue={handleContinueToCreate}
        onSaveLocation={() => void handleSaveLocation()}
      />

      {ui.kind === 'creating' ||
      (ui.kind === 'editing' && editingPlant !== null) ? (
        <PlantFormModal
          key={ui.kind === 'creating' ? 'create' : ui.plantId}
          mode={ui.kind === 'creating' ? 'create' : 'edit'}
          candidate={ui.kind === 'creating' ? ui.candidate : null}
          plant={ui.kind === 'editing' ? editingPlant : null}
          onClose={
            ui.kind === 'creating' ? handleBackFromCreate : handleCancelEdit
          }
          onSave={handleSavePlant}
        />
      ) : null}

      {ui.kind === 'exploring' ? (
        <ExploreModal
          activeView={viewMode}
          filter={exploreFilter}
          plants={plants}
          onApply={handleApplyExploreFilter}
          onClose={() => setUi({ kind: 'idle' })}
        />
      ) : null}

      {ui.kind === 'quickGuide' ? (
        <ModalScreen
          onRequestClose={handleDismissQuickGuide}
          topSpacing={spacing[8]}
        >
          <QuickGuideView mode="onboarding" onDone={handleDismissQuickGuide} />
        </ModalScreen>
      ) : null}

      {ui.kind === 'settings' ? (
        <SettingsModal
          plantCount={plants.length}
          isExporting={isExporting}
          isImporting={isImporting}
          onExport={() => void handleExportCsv()}
          onImport={() => void handleImportCsv()}
          onOpenDesignPreview={() => setUi({ kind: 'designPreview' })}
          onClose={handleCloseSettings}
        />
      ) : null}

      {__DEV__ && ui.kind === 'designPreview' ? (
        <DesignSystemPreview onClose={() => setUi({ kind: 'settings' })} />
      ) : null}

      {ui.kind === 'viewing' && viewingPlant !== null ? (
        <PlantDetailModal
          plant={viewingPlant}
          backLabel={viewMode === 'list' ? 'List' : 'Map'}
          onClose={handleCloseDetail}
          onEdit={handleEditPlant}
          onAdjustLocation={handleAdjustLocation}
          onDelete={handleDeletePlant}
        />
      ) : null}

      <StatusBar
        style={
          ui.kind === 'idle' && viewMode === 'list'
            ? theme.statusBarStyle
            : ui.kind === 'idle' ||
                ui.kind === 'placing' ||
                ui.kind === 'adjusting'
              ? 'light'
              : theme.statusBarStyle
        }
      />
    </View>
  );
}

function RootScreen() {
  const [boot, setBoot] = useState<BootState>({ kind: 'loading' });

  useEffect(() => {
    let active = true;

    async function start() {
      try {
        const db = await openAppDatabase();
        const repository = createPlantsRepository(db, {
          newId: () => Crypto.randomUUID(),
        });
        const [plants, quickGuideSeen] = await Promise.all([
          repository.getAllPlants(),
          loadQuickGuideSeen(),
        ]);
        if (active) {
          setBoot({
            kind: 'ready',
            repository,
            plants,
            showQuickGuide: !quickGuideSeen,
          });
        }
      } catch (error) {
        if (active) {
          setBoot({
            kind: 'error',
            message:
              error instanceof Error ? error.message : 'Unknown database error',
          });
        }
      }
    }

    void start();
    return () => {
      active = false;
    };
  }, []);

  if (boot.kind === 'loading') {
    return <LoadingScreen />;
  }

  if (boot.kind === 'error') {
    return <ErrorScreen message={boot.message} />;
  }

  return (
    <OrchardScreen
      repository={boot.repository}
      initialPlants={boot.plants}
      initialShowQuickGuide={boot.showQuickGuide}
    />
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <RootScreen />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function createStyles(theme: Theme) {
  const { colors, overlay } = theme;
  return StyleSheet.create({
    container: {
      flex: 1,
    },
    centre: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.background,
      paddingHorizontal: spacing[32],
    },
    centreText: {
      marginTop: spacing[12],
      ...typography.body,
    },
    errorContent: {
      flexGrow: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: spacing[32],
    },
    errorTitle: {
      ...typography.title2,
      textAlign: 'center',
    },
    errorText: {
      marginTop: spacing[12],
      ...typography.body,
      textAlign: 'center',
    },
    topStack: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      gap: spacing[8],
      paddingLeft: spacing[16],
      paddingRight: spacing[16],
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing[8],
    },
    topRowStart: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing[8],
    },
    topColumn: {
      gap: spacing[8],
    },
    topSide: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
    },
    topSideEnd: {
      justifyContent: 'flex-end',
    },
    topSpacer: {
      flex: 1,
    },
    sortBelow: {
      alignItems: 'center',
    },
    topBanners: {
      gap: spacing[8],
    },
    mapChromeShadow: {
      shadowColor: overlay.shadow,
      shadowOpacity: 0.18,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 3 },
      elevation: 3,
    },
    viewToggle: {
      flexDirection: 'row',
      alignItems: 'center',
      height: 46,
      borderRadius: radii.pill,
      borderWidth: StyleSheet.hairlineWidth,
      padding: spacing[4],
      gap: spacing[4],
    },
    viewToggleSegment: {
      minHeight: 38,
      minWidth: 58,
      paddingHorizontal: spacing[12],
      borderRadius: radii.pill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    viewToggleLabel: {
      ...typography.subheadStrong,
    },
    sortButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing[4],
      height: 46,
      paddingHorizontal: spacing[12],
      borderRadius: radii.pill,
      borderWidth: StyleSheet.hairlineWidth,
      shadowOpacity: 0.12,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 2 },
      elevation: 2,
    },
    sortLabel: {
      ...typography.footnoteStrong,
    },
    locateButton: {
      width: 46,
      height: 46,
      borderRadius: radii.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.idleDockBg,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.idleDockBorder,
      shadowColor: overlay.shadow,
      shadowOpacity: 0.18,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 3 },
      elevation: 3,
    },
    placementPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing[12],
      backgroundColor: overlay.pill,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: overlay.border,
      borderRadius: radii.card,
      paddingHorizontal: spacing[16],
      paddingVertical: spacing[12],
    },
    pillIconWell: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      // Intentional: a soft green halo behind the pin, fixed in both modes.
      backgroundColor: overlay.accentTint,
    },
    pillTextColumn: {
      flex: 1,
      gap: spacing[4],
    },
    pillTitle: {
      ...typography.bodyStrong,
      color: overlay.text,
    },
    pillSubtitle: {
      ...typography.footnote,
      color: overlay.textMuted,
    },
    pillLine: {
      ...typography.footnoteStrong,
      color: overlay.text,
      flex: 1,
    },
    notice: {
      backgroundColor: overlay.pill,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: overlay.border,
      borderRadius: radii.card,
      paddingHorizontal: spacing[16],
      paddingVertical: spacing[12],
    },
    noticeText: {
      ...typography.footnote,
      color: overlay.text,
      textAlign: 'center',
    },
    filterPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing[4],
      marginBottom: spacing[8],
      backgroundColor: colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.borderHairline,
      borderRadius: radii.pill,
      paddingLeft: spacing[16],
    },
    filterPillText: {
      flex: 1,
      ...typography.subheadStrong,
      color: colors.primary,
    },
    filterPillButton: {
      minWidth: MIN_TOUCH_TARGET,
      minHeight: MIN_TOUCH_TARGET,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: {
      opacity: PRESSED_OPACITY,
    },
  });
}
