import { useState, useEffect, useCallback } from "react";
import { Loader2, Sparkles, MapPin } from "lucide-react";
import WeatherWidget from "@/components/WeatherWidget";
import TimeTogether from "@/components/TimeTogether";
import DistanceWidget from "@/components/DistanceWidget";
import { Button } from "@/components/ui/button";
import DateFilters from "@/components/date-planner/DateFilters";
import DateResults from "@/components/date-planner/DateResults";
import DatePickerDialog from "@/components/date-planner/DatePickerDialog";
import MoodSelector from "@/components/MoodSelector";
import DateCountdown from "@/components/DateCountdown";
import SavedDateIdeas from "@/components/SavedDateIdeas";
import { generateDateIdeas, UsageLimitError, type DateFilters as DateFiltersType, type DateIdea } from "@/lib/date-planner";
import { UsageMeter } from "@/components/UsageMeter";
import { notifyUsageUpdated } from "@/hooks/useUsage";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { isNative, purchasesBlocked } from "@/lib/native";
import {
  checkLocationPermission,
  getCurrentCoords,
  LOCATION_READY_EVENT,
  requestLocationAccess,
} from "@/lib/geo";

import { toast } from "sonner";
import { format } from "date-fns";

const DatePlanner = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [filters, setFilters] = useState<DateFiltersType>({
    cost: null, location: null, activity: null, distance: null,
    timeRange: null, cuisine: null, latitude: null, longitude: null, funActivity: null, mood: null,
  });

  type FilterValue = string | string[] | null;

  const [ideas, setIdeas] = useState<DateIdea[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [partnerLinkId, setPartnerLinkId] = useState<string | null>(null);
  const [savingIndex, setSavingIndex] = useState<number | null>(null);
  const [locationStatus, setLocationStatus] = useState<"idle" | "loading" | "granted" | "needed" | "unavailable">("idle");
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [selectedIdea, setSelectedIdea] = useState<DateIdea | null>(null);
  const [selectedIdeaIndex, setSelectedIdeaIndex] = useState<number | null>(null);
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<Date | undefined>(undefined);
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [savingForLaterIndex, setSavingForLaterIndex] = useState<number | null>(null);
  const [savedRefreshKey, setSavedRefreshKey] = useState(0);

  const fetchPartnerLink = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("partner_links").select("id").eq("status", "accepted")
      .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`).maybeSingle();
    if (data) setPartnerLinkId(data.id);
  }, [user]);

  useEffect(() => { fetchPartnerLink(); }, [fetchPartnerLink]);

  const loadLocation = useCallback(async () => {
    setLocationStatus("loading");
    try {
      const coords = await getCurrentCoords({ enableHighAccuracy: false, timeout: 12000 });
      // Respect the user's Precise Location setting: when off, round to ~1 km
      // on-device so exact coordinates never leave the phone.
      let precise = true;
      if (user) {
        const { data } = await supabase.from("profiles").select("privacy_settings").eq("user_id", user.id).maybeSingle();
        precise = ((data as any)?.privacy_settings?.location_precision ?? "precise") === "precise";
      }
      const round = (n: number) => (precise ? n : Math.round(n * 100) / 100);
      setFilters(prev => ({ ...prev, latitude: round(coords.latitude), longitude: round(coords.longitude) }));
      setLocationStatus("granted");
    } catch {
      const permission = await checkLocationPermission();
      setLocationStatus(permission === "granted" ? "unavailable" : "needed");
    }
  }, [user]);

  useEffect(() => {
    const initializeLocation = async () => {
      if (isNative() && await checkLocationPermission() !== "granted") {
        setLocationStatus("needed");
        return;
      }
      await loadLocation();
    };
    initializeLocation();
    window.addEventListener(LOCATION_READY_EVENT, loadLocation);
    return () => window.removeEventListener(LOCATION_READY_EVENT, loadLocation);
  }, [loadLocation]);

  const retryLocation = async () => {
    setLocationStatus("loading");
    // On web (Safari especially) the browser prompt only appears from a user
    // gesture, so always go through requestLocationAccess on this click.
    if (await checkLocationPermission() !== "granted") {
      const granted = await requestLocationAccess();
      if (!granted) {
        const permission = await checkLocationPermission();
        setLocationStatus(permission === "granted" ? "unavailable" : "needed");
        return;
      }
    }
    await loadLocation();
  };


  const updateFilter = (key: keyof DateFiltersType) => (value: FilterValue) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const hasAnyFilter = filters.dateOptions?.length || filters.cost?.length || filters.location?.length || filters.activity?.length || filters.distance?.length || filters.timeRange || filters.cuisine?.length;

  const handleGenerate = async () => {
    setIsLoading(true);
    setHasGenerated(false);
    setIdeas([]);
    setGenerationError(null);
    try {
      setIdeas(await generateDateIdeas(filters));
      setHasGenerated(true);
      notifyUsageUpdated("date_ideas");
    } catch (err) {
      if (err instanceof UsageLimitError) {
        toast.error(err.message, {
          action: purchasesBlocked() ? undefined : { label: "Upgrade", onClick: () => navigate("/pricing") },
          duration: 8000,
        });
      } else {
        const message = err instanceof Error ? err.message : "Failed to generate ideas";
        setGenerationError(message);
        toast.error(message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenDatePicker = (idea: DateIdea, index: number) => {
    if (!user || !partnerLinkId) { toast.error("Link with a partner first to save dates!"); return; }
    setSelectedIdea(idea);
    setSelectedIdeaIndex(index);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setSelectedCalendarDate(tomorrow);
    setDatePickerOpen(true);
  };

  const handleConfirmDate = async () => {
    if (!selectedCalendarDate || !selectedIdea || selectedIdeaIndex === null || !user || !partnerLinkId) return;
    setSavingIndex(selectedIdeaIndex);
    setDatePickerOpen(false);
    const { error } = await supabase.from("calendar_entries").insert({
      partner_link_id: partnerLinkId, added_by: user.id,
      date: format(selectedCalendarDate, "yyyy-MM-dd"),
      event_time: selectedTime || null, title: selectedIdea.title,
      description: selectedIdea.description, estimated_cost: selectedIdea.estimated_cost,
      duration: selectedIdea.duration, vibe: selectedIdea.vibe,
      at_home: selectedIdea.at_home ?? false, season: selectedIdea.season ?? "year_round",
      yelp_url: selectedIdea.url || null, yelp_rating: selectedIdea.rating || null,
      yelp_review_count: selectedIdea.review_count || null,
      latitude: selectedIdea.at_home ? null : filters.latitude, longitude: selectedIdea.at_home ? null : filters.longitude,
    });
    if (error) toast.error("Failed to save to calendar");
    else {
      toast.success(`"${selectedIdea.title}" added to calendar!`);
      window.dispatchEvent(new CustomEvent("calendar-updated"));
    }
    setSavingIndex(null); setSelectedIdea(null); setSelectedIdeaIndex(null);
    setSelectedCalendarDate(undefined); setSelectedTime("");
  };

  const handleCancelDatePicker = () => {
    setDatePickerOpen(false); setSelectedIdea(null); setSelectedIdeaIndex(null);
    setSelectedCalendarDate(undefined); setSelectedTime("");
  };

  const handleSaveForLater = async (idea: DateIdea, index: number) => {
    if (!user) { toast.error("You must be logged in"); return; }
    setSavingForLaterIndex(index);
    const { error } = await supabase.from("saved_date_ideas").insert({
      user_id: user.id,
      title: idea.title,
      description: idea.description,
      estimated_cost: idea.estimated_cost,
      duration: idea.duration,
      vibe: idea.vibe,
      at_home: idea.at_home ?? false, season: idea.season ?? "year_round",
      distance_miles: idea.distance_miles,
      yelp_rating: idea.rating || null,
      yelp_review_count: idea.review_count || null,
      yelp_url: idea.url || null,
    });
    if (error) toast.error("Failed to save idea");
    else {
      toast.success(`"${idea.title}" saved for later!`);
      setSavedRefreshKey(k => k + 1);
    }
    setSavingForLaterIndex(null);
  };

  return (
    <div className="space-y-10">
      {/* Hero section */}
      <div className="space-y-3 animate-fade-in-up">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-primary/70 font-sans">Curated Planning</p>
        <h1 className="text-4xl sm:text-5xl font-display font-semibold text-foreground leading-[1.1]">
          The Perfect Date
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed max-w-md font-sans">
          Refine the atmosphere of your evening to let us uncover the ideal destination.
        </p>
      </div>

      <div className="flex min-h-9 items-center gap-2 text-xs text-muted-foreground font-sans">
        <MapPin className="h-3.5 w-3.5" />
        {locationStatus === "loading" && "Detecting location..."}
        {locationStatus === "granted" && <span className="text-primary">Location detected — dates will be nearby</span>}
        {locationStatus === "needed" && <span>Location access is needed for nearby suggestions</span>}
        {locationStatus === "unavailable" && <span>Couldn’t determine your location</span>}
        {locationStatus === "idle" && "Waiting for location..."}
        {(locationStatus === "needed" || locationStatus === "unavailable") && (
          <Button variant="ghost" size="sm" className="ml-auto h-9 px-3" onClick={retryLocation}>
            {locationStatus === "needed" ? "Allow" : "Retry"}
          </Button>
        )}
      </div>

      <TimeTogether />

      <DistanceWidget />

      <WeatherWidget />

      <DateCountdown />

      <MoodSelector selected={filters.mood} onSelect={(mood) => setFilters(prev => ({ ...prev, mood }))} />

      <DateFilters filters={filters} onFilterChange={updateFilter} />

      <UsageMeter feature="date_ideas" label="date generations" />

      {/* Sticky generate button on mobile */}
      <div className="sticky bottom-20 lg:bottom-0 z-30">
        <Button
          onClick={handleGenerate}
          disabled={isLoading}
          size="lg"
          className="w-full rounded-2xl text-base font-semibold h-14 bg-primary hover:bg-primary/90 text-primary-foreground font-sans transition-all duration-200 active:scale-[0.98] shadow-lg"
        >
          {isLoading ? (
            <><Loader2 className="h-4 w-4 animate-spin" />Curating your evening...</>
          ) : (
            <><Sparkles className="h-4 w-4" />{hasAnyFilter ? "Discover Dates" : "Surprise Me"}</>
          )}
        </Button>
      </div>

      {generationError && <p role="alert" className="text-sm text-destructive">{generationError}</p>}

      {hasGenerated && !isLoading && (
        <DateResults
          ideas={ideas} partnerLinkId={partnerLinkId} savingIndex={savingIndex} savingForLaterIndex={savingForLaterIndex}
          onAddToCalendar={handleOpenDatePicker} onSaveForLater={handleSaveForLater} onGenerateMore={handleGenerate}
        />
      )}

      <SavedDateIdeas
        onAddToCalendar={handleOpenDatePicker}
        refreshKey={savedRefreshKey}
      />

      <DatePickerDialog
        open={datePickerOpen} onOpenChange={setDatePickerOpen}
        selectedIdea={selectedIdea} selectedDate={selectedCalendarDate}
        onDateSelect={setSelectedCalendarDate} selectedTime={selectedTime}
        onTimeChange={setSelectedTime} onConfirm={handleConfirmDate}
        onCancel={handleCancelDatePicker}
      />
    </div>
  );
};

export default DatePlanner;
