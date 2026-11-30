import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import type { User } from "@supabase/supabase-js";
import AppShell from "@/components/AppShell";
import { persistAppleProfile } from "@/lib/apple-profile-persistence";

const state = vi.hoisted(() => ({
  profile: { name: "", display_name: null as string | null, birthday: null as string | null, avatar_url: null as string | null },
  user: { id: "apple-null-name", app_metadata: { provider: "apple" }, user_metadata: {}, aud: "authenticated", created_at: "2026-11-30" } as User,
}));

vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: state.user, loading: false, signOut: vi.fn() }) }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { updateUser: vi.fn().mockResolvedValue({ data: {}, error: null }) },
    from: (table: string) => {
      if (table === "profiles") {
        return {
          select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { ...state.profile }, error: null }) }) }),
          update: (payload: Record<string, unknown>) => {
            Object.assign(state.profile, payload);
            return {
              eq: () => {
                const done = Promise.resolve({ error: null });
                return Object.assign(done, {
                  select: () => ({ maybeSingle: async () => ({ data: { user_id: state.user.id }, error: null }) }),
                });
              },
            };
          },
        };
      }
      return {
        select: () => ({ or: () => ({ limit: async () => ({ data: [{ id: "link-1" }], error: null }) }) }),
      };
    },
  },
}));
vi.mock("@/lib/storage", () => ({ signedUrl: vi.fn() }));
vi.mock("@/lib/camera", () => ({ pickPhotoNative: vi.fn() }));
vi.mock("@/lib/native", () => ({ isIOS: () => false, isNative: () => false }));
vi.mock("@/components/DatePlanner", () => ({ default: () => <div>Home Date Planner</div> }));
vi.mock("@/components/DateStreak", () => ({ default: () => null }));
vi.mock("@/components/LocationPermissionPrompt", () => ({ default: () => null }));
vi.mock("@/components/TeenPreciseLocationPrompt", () => ({ default: () => null }));
vi.mock("@/components/SubscriptionStatusBanner", () => ({ SubscriptionStatusBanner: () => null }));
vi.mock("@/components/PremiumBadge", () => ({ default: () => null }));
vi.mock("@/components/ThemeToggle", () => ({ default: () => null }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn(), info: vi.fn() } }));

beforeEach(() => {
  state.profile = { name: "", display_name: null, birthday: null, avatar_url: null };
  localStorage.clear();
  localStorage.setItem("onboarding-done", "true");
  localStorage.setItem("partner-onboarding-done", "true");
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });

it("Apple login with a null fullName reaches the home screen without showing a name field", async () => {
  await persistAppleProfile(state.user, null, null);
  expect(state.profile.display_name).toBe("Friend");

  render(<MemoryRouter><AppShell /></MemoryRouter>);

  const birthdayInput = await screen.findByLabelText("Birthday");
  expect(screen.queryByPlaceholderText("Your name")).toBeNull();
  expect(screen.queryByText(/^name$/i)).toBeNull();
  expect(screen.queryByPlaceholderText(/email/i)).toBeNull();

  fireEvent.change(birthdayInput, { target: { value: "2005-02-03" } });
  fireEvent.click(screen.getByRole("button", { name: "Save & Continue" }));

  await waitFor(() => expect(screen.getByText("Home Date Planner")).toBeInTheDocument());
  expect(screen.getByText("Friend")).toBeInTheDocument();
});