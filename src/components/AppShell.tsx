import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { signedUrl } from "@/lib/storage";
import { useNavigate } from "react-router-dom";
import {
  Heart, CalendarDays, Sparkles, User, Link2, LogOut, Users, Gift,
  ListChecks, HelpCircle, Dices, Camera, BarChart3, Trophy,
  HeartHandshake, Share2, MessageSquare, Menu, X, ChevronRight, Clock,
  Bell, PenLine, Map, Repeat2, ScrollText, Brain, Star, Settings,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import DatePlanner from "@/components/DatePlanner";
import GiftPlanner from "@/components/GiftPlanner";
import SharedCalendar from "@/components/SharedCalendar";
import ProfileSetup from "@/components/ProfileSetup";
import PartnerLink from "@/components/PartnerLink";
import PartnerView from "@/components/PartnerView";
import BucketList from "@/components/BucketList";
import ExpertComingSoon from "@/components/ExpertComingSoon";
import OnboardingTour from "@/components/OnboardingTour";
import LocationPermissionPrompt from "@/components/LocationPermissionPrompt";
import TeenPreciseLocationPrompt from "@/components/TeenPreciseLocationPrompt";
import DateRoulette from "@/components/DateRoulette";
import PhotoJournal from "@/components/PhotoJournal";
import DateStats from "@/components/DateStats";
import Achievements from "@/components/Achievements";
import SharedWishlists from "@/components/SharedWishlists";
import CompatibilityQuiz from "@/components/CompatibilityQuiz";
import ReferralSystem from "@/components/ReferralSystem";
import DateReviews from "@/components/DateReviews";
import LoveLetters from "@/components/LoveLetters";
import ThemeToggle from "@/components/ThemeToggle";
import DateStreak from "@/components/DateStreak";
import DateMap from "@/components/DateMap";
import SwipeDates from "@/components/SwipeDates";
import RelationshipTimeline from "@/components/RelationshipTimeline";
import SmartRecommendations from "@/components/SmartRecommendations";
import VisionBoard from "@/components/VisionBoard";
import AppreciationPrompts from "@/components/AppreciationPrompts";
import SettingsPage from "@/components/SettingsPage";
import PremiumGate from "@/components/PremiumGate";
import PremiumBadge from "@/components/PremiumBadge";
import { SubscriptionStatusBanner } from "@/components/SubscriptionStatusBanner";
import { toast } from "sonner";
import { isIOS } from "@/lib/native";
import AuthPage from "@/pages/AuthPage";
import { isAppleUser, needsNameStep, APPLE_FALLBACK_NAME } from "@/lib/apple-profile";

type Tab =
  | "planner" | "roulette" | "gifts" | "calendar"
  | "wishlists" | "quiz" | "stats" | "achievements"
  | "journal" | "bucket" | "reviews" | "expert"
  | "referral" | "partner" | "partner-view" | "profile" | "premium"
  | "date-log" | "letters" | "map" | "swipe" | "timeline" | "smart" | "vision" | "appreciate";

interface NavSection {
  title: string;
  items: { id: Tab; label: string; icon: React.ReactNode }[];
}

const navSections: NavSection[] = [
  {
    title: "Plan",
    items: [
      { id: "planner", label: "Date Ideas", icon: <Sparkles className="h-4 w-4" /> },
      { id: "smart", label: "For You", icon: <Brain className="h-4 w-4" /> },
      { id: "swipe", label: "This or That", icon: <Repeat2 className="h-4 w-4" /> },
      { id: "roulette", label: "Roulette", icon: <Dices className="h-4 w-4" /> },
      { id: "gifts", label: "Gift Ideas", icon: <Gift className="h-4 w-4" /> },
      { id: "calendar", label: "Calendar", icon: <CalendarDays className="h-4 w-4" /> },
    ],
  },
  {
    title: "Together",
    items: [
      { id: "wishlists", label: "Wishlists", icon: <Gift className="h-4 w-4" /> },
      { id: "quiz", label: "Compatibility Quiz", icon: <HeartHandshake className="h-4 w-4" /> },
      { id: "bucket", label: "Bucket List", icon: <ListChecks className="h-4 w-4" /> },
      { id: "journal", label: "Photo Journal", icon: <Camera className="h-4 w-4" /> },
      { id: "letters", label: "Love Letters", icon: <PenLine className="h-4 w-4" /> },
      { id: "appreciate", label: "Appreciation", icon: <Heart className="h-4 w-4" /> },
      { id: "vision", label: "Vision Board", icon: <Star className="h-4 w-4" /> },
    ],
  },
  {
    title: "Discover",
    items: [
      { id: "timeline", label: "Timeline", icon: <ScrollText className="h-4 w-4" /> },
      { id: "map", label: "Date Map", icon: <Map className="h-4 w-4" /> },
      { id: "date-log", label: "Date Log", icon: <Clock className="h-4 w-4" /> },
      { id: "reviews", label: "Date Reviews", icon: <MessageSquare className="h-4 w-4" /> },
      { id: "stats", label: "Date Stats", icon: <BarChart3 className="h-4 w-4" /> },
      { id: "achievements", label: "Badges", icon: <Trophy className="h-4 w-4" /> },
      // Hidden on iOS — Apple App Review rejects unmoderated user-generated advice spaces.
      ...(!isIOS() ? [{ id: "expert" as Tab, label: "Ask an Expert (Soon)", icon: <HelpCircle className="h-4 w-4" /> }] : []),
    ],
  },
  {
    title: "Account",
    items: [
      { id: "partner", label: "Link Partner", icon: <Link2 className="h-4 w-4" /> },
      { id: "partner-view", label: "Partner", icon: <Users className="h-4 w-4" /> },
      { id: "referral", label: "Invite Friends", icon: <Share2 className="h-4 w-4" /> },
      { id: "premium", label: "Premium", icon: <Star className="h-4 w-4" /> },
      { id: "profile", label: "Profile", icon: <User className="h-4 w-4" /> },
    ],
  },
];

const mobileQuickTabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: "planner", label: "Dates", icon: <Sparkles className="h-5 w-5" /> },
  { id: "roulette", label: "Roulette", icon: <Dices className="h-5 w-5" /> },
  { id: "calendar", label: "Calendar", icon: <CalendarDays className="h-5 w-5" /> },
  { id: "letters", label: "Letters", icon: <PenLine className="h-5 w-5" /> },
  { id: "gifts", label: "Gifts", icon: <Gift className="h-5 w-5" /> },
];

const AppShell = () => {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const [profileComplete, setProfileComplete] = useState<boolean | null>(null);
  const [needsPartnerStep, setNeedsPartnerStep] = useState<boolean | null>(null);
  const [profileName, setProfileName] = useState<string>("");
  const [profileAvatar, setProfileAvatar] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>(() => new URLSearchParams(window.location.search).get("tab") === "calendar" ? "calendar" : "planner");
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const fetchProfile = () => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("name, display_name, birthday, avatar_url")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(async ({ data }) => {
        const provider = isAppleUser(user) ? "apple" : user.app_metadata.provider;
        const resolvedName = ((data as any)?.display_name || data?.name || "").trim();
        const isComplete = !needsNameStep(!!resolvedName, provider) && !!data?.birthday;
        setProfileComplete(isComplete);
        setProfileName(resolvedName || (provider === "apple" ? APPLE_FALLBACK_NAME : ""));
        if ((data as any)?.avatar_url) {
          setProfileAvatar(await signedUrl("avatars", (data as any).avatar_url));
        }
        if (isComplete && !localStorage.getItem("onboarding-done")) {
          setShowOnboarding(true);
        }
        if (isComplete) {
          // Check if user needs the partner-link onboarding step
          if (localStorage.getItem("partner-onboarding-done")) {
            setNeedsPartnerStep(false);
          } else {
            const { data: links } = await supabase
              .from("partner_links")
              .select("id")
              .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
              .limit(1);
            if (links && links.length > 0) {
              localStorage.setItem("partner-onboarding-done", "true");
              setNeedsPartnerStep(false);
            } else {
              setNeedsPartnerStep(true);
            }
          }
        }
      });
  };

  useEffect(() => {
    fetchProfile();
  }, [user]);

  // If user signed in via /link/:code flow, finish linking now
  useEffect(() => {
    if (!user) return;
    // Don't redirect if we're already on a /link/ route — LinkPartner handles it
    if (window.location.pathname.startsWith("/link/")) return;
    const pendingCode = localStorage.getItem("pending-partner-code");
    if (pendingCode) {
      localStorage.removeItem("pending-partner-code");
      navigate(`/link/${pendingCode}`, { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    const handler = () => fetchProfile();
    window.addEventListener("profile-updated", handler);
    return () => window.removeEventListener("profile-updated", handler);
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center animate-pulse">
          <Heart className="h-5 w-5 text-primary" />
        </div>
      </div>
    );
  }

  if (!user) return <AuthPage />;
  if (profileComplete === null) return null;
  if (!profileComplete) return <ProfileSetup onboarding onComplete={() => setProfileComplete(true)} />;

  if (needsPartnerStep) {
    const finishPartnerStep = () => {
      localStorage.setItem("partner-onboarding-done", "true");
      setNeedsPartnerStep(false);
    };
    return (
      <div className="min-h-screen bg-background px-4 py-8 overflow-y-auto">
        <div className="max-w-md mx-auto space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-2xl font-display italic text-primary">Link your partner</h2>
            <p className="text-sm text-muted-foreground">
              Share your code or enter theirs to unlock shared calendars, wishlists, and more. You can always do this later.
            </p>
          </div>
          <PartnerLink onLinked={finishPartnerStep} />
          <Button
            variant="ghost"
            onClick={finishPartnerStep}
            className="w-full text-muted-foreground hover:text-foreground"
          >
            Skip for now
          </Button>
        </div>
      </div>
    );
  }

  if (showSettings) return <SettingsPage onBack={() => setShowSettings(false)} />;

  const handleOnboardingComplete = () => {
    localStorage.setItem("onboarding-done", "true");
    setShowOnboarding(false);
  };

  const handleTabChange = (tab: Tab) => {
    if (tab === "date-log") {
      navigate("/date-log");
      setSidebarOpen(false);
      return;
    }
    if (tab === "premium") {
      navigate("/pricing");
      setSidebarOpen(false);
      return;
    }
    setActiveTab(tab);
    setSidebarOpen(false);
  };

  const renderNav = () => (
    <div className="space-y-7 py-4">
      {navSections.map((section) => (
        <div key={section.title} className="space-y-0.5">
          <h3 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground/70 px-4 mb-2 font-sans">
            {section.title}
          </h3>
          {section.items.map((item) => (
            <button
              key={item.id}
              onClick={() => handleTabChange(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 min-h-[44px] rounded-xl text-sm font-medium transition-all duration-200 ${
                activeTab === item.id
                  ? "bg-primary/12 text-primary glow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
              }`}
            >
              {item.icon}
              <span className="font-sans">{item.label}</span>
              {activeTab === item.id && (
                <ChevronRight className="h-3 w-3 ml-auto text-primary/60" />
              )}
            </button>
          ))}
        </div>
      ))}
    </div>
  );

  const SidebarProfile = () => (
    <div className="px-5 py-6 border-b border-border">
      <div className="flex items-center gap-3">
        <div className="h-11 w-11 rounded-full bg-secondary flex items-center justify-center text-sm font-semibold text-foreground ring-2 ring-primary/20 overflow-hidden">
          {profileAvatar ? (
            <img src={profileAvatar} alt="Profile" className="h-full w-full object-cover" />
          ) : (
            profileName ? profileName.charAt(0).toUpperCase() : "?"
          )}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground truncate">{profileName || "Your Name"}</p>
          <PremiumBadge minTier={1} className="mt-0.5" />
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex">
      {showOnboarding && <OnboardingTour onComplete={handleOnboardingComplete} />}
      


      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-60 border-r border-border bg-card/40 flex-shrink-0">
        <div className="px-5 py-5 flex items-center gap-3 border-b border-border">
          <h1 className="text-lg font-display italic text-primary tracking-tight">Teen Effort</h1>
        </div>
        <SidebarProfile />
        <div className="flex-1 overflow-y-auto px-2">
          {renderNav()}
        </div>
        <div className="border-t border-border p-3 flex items-center justify-between gap-1">
          <Button variant="ghost" size="sm" onClick={signOut} className="justify-start gap-2 text-muted-foreground font-sans text-xs flex-1">
            <LogOut className="h-4 w-4" /> Sign Out
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setShowSettings(true)} className="h-8 w-8 text-muted-foreground" title="Settings">
            <Settings className="h-4 w-4" />
          </Button>
          <ThemeToggle />
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-background/85 backdrop-blur-md" onClick={() => setSidebarOpen(false)} />
          <aside
            className="absolute left-0 top-0 bottom-0 w-72 bg-card border-r border-border shadow-2xl flex flex-col"
            style={{ animationName: "slideInLeft" }}
          >
            <div className="px-5 py-5 flex items-center justify-between border-b border-border">
              <h1 className="text-lg font-display italic text-primary tracking-tight">Teen Effort</h1>
              <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(false)} className="h-8 w-8 text-muted-foreground">
                <X className="h-4 w-4" />
              </Button>
            </div>
            <SidebarProfile />
            <div className="flex-1 overflow-y-auto px-2">
              {renderNav()}
            </div>
            <div className="border-t border-border p-3 flex items-center justify-between">
              <Button variant="ghost" size="sm" onClick={signOut} className="justify-start gap-2 text-muted-foreground font-sans text-xs">
                <LogOut className="h-4 w-4" /> Sign Out
              </Button>
              <ThemeToggle />
            </div>
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">
        <SubscriptionStatusBanner />
        {/* Mobile header */}
        <header className="lg:hidden border-b border-border px-4 py-3 flex items-center justify-between bg-background/95 backdrop-blur-md sticky top-0 z-40">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(true)} className="h-8 w-8 text-muted-foreground">
              <Menu className="h-5 w-5" />
            </Button>
            <h1 className="text-base font-display italic text-primary">Teen Effort</h1>
          </div>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Button variant="ghost" size="icon" onClick={() => setShowSettings(true)} className="h-8 w-8 text-muted-foreground">
              <Settings className="h-4 w-4" />
            </Button>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto pb-20 lg:pb-0">
          <LocationPermissionPrompt />
          <TeenPreciseLocationPrompt />
          <div className="mx-auto max-w-3xl px-4 sm:px-6 py-6 sm:py-8">
            {activeTab === "planner" && <><DateStreak /><DatePlanner /></>}
            {activeTab === "smart" && <PremiumGate feature="Smart Recommendations" minTier={2} description="Get personalized date ideas based on your history and preferences."><SmartRecommendations /></PremiumGate>}
            {activeTab === "swipe" && <SwipeDates />}
            {activeTab === "roulette" && <PremiumGate feature="Date Roulette" minTier={2} description="Spin the wheel for surprise date ideas — unlimited spins with Romance and above."><DateRoulette /></PremiumGate>}
            {activeTab === "gifts" && <GiftPlanner />}
            {activeTab === "bucket" && <BucketList />}
            {activeTab === "expert" && !isIOS() && <ExpertComingSoon />}
            {activeTab === "journal" && <PhotoJournal />}
            {activeTab === "stats" && <DateStats />}
            {activeTab === "achievements" && <Achievements />}
            {activeTab === "wishlists" && <SharedWishlists />}
            {activeTab === "quiz" && <CompatibilityQuiz />}
            {activeTab === "reviews" && <DateReviews />}
            {activeTab === "letters" && <LoveLetters />}
            {activeTab === "timeline" && <RelationshipTimeline />}
            {activeTab === "map" && <DateMap />}
            {activeTab === "vision" && <VisionBoard />}
            {activeTab === "appreciate" && <AppreciationPrompts />}
            {activeTab === "referral" && <ReferralSystem />}
            {activeTab === "calendar" && (
              <SharedCalendar
                onPlanDate={(title, date) => {
                  toast.info(`Plan a date for "${title}" on ${date} — use the filters below!`);
                  setActiveTab("planner");
                }}
              />
            )}
            {activeTab === "partner" && <PartnerLink onLinked={() => setActiveTab("partner-view")} />}
            {activeTab === "partner-view" && <PartnerView onUnlinked={() => setActiveTab("partner")} />}
            {activeTab === "profile" && <ProfileSetup onComplete={() => {}} />}
          </div>
        </main>

        {/* Mobile Bottom Navigation */}
        <nav className="mobile-bottom-navigation fixed bottom-0 inset-x-0 border-t border-border bg-background/95 backdrop-blur-md lg:hidden z-40 safe-area-bottom">
          <div className="flex items-center justify-around px-1 py-1">
            {mobileQuickTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center gap-0.5 min-w-[44px] min-h-[44px] px-1.5 py-1 rounded-xl transition-all ${
                  activeTab === tab.id ? "text-primary" : "text-muted-foreground"
                }`}
              >
                {tab.icon}
                <span className="text-[9px] font-medium truncate font-sans max-w-[48px]">{tab.label}</span>
              </button>
            ))}
            <button
              onClick={() => setSidebarOpen(true)}
              className={`flex flex-col items-center justify-center gap-0.5 min-w-[44px] min-h-[44px] px-1.5 py-1 rounded-xl transition-all ${
                !mobileQuickTabs.some(t => t.id === activeTab) ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <Menu className="h-5 w-5" />
              <span className="text-[9px] font-medium font-sans">More</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
};

export default AppShell;
