import { shuffleVenues } from "./venue-variety.ts";

export type Season = "fall" | "winter" | "spring" | "summer" | "year_round";
export function normalizeSeason(value: unknown): Season {
  return value === "fall" || value === "winter" || value === "spring" || value === "summer" ? value : "year_round";
}

/** Northern-hemisphere meteorological seasons; ISO dates remain local strings. */
export function currentSeason(localDate: string): Exclude<Season, "year_round"> {
  const month = Number(localDate.slice(5, 7));
  if (month >= 3 && month <= 5) return "spring";
  if (month >= 6 && month <= 8) return "summer";
  if (month >= 9 && month <= 11) return "fall";
  return "winter";
}

export function trustedLocalDate(value: unknown, now = new Date()): string {
  const utc = now.toISOString().slice(0, 10);
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return utc;
  // A device's local calendar date can differ from UTC by at most one day.
  const parsed = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(parsed) && new Date(parsed).toISOString().slice(0, 10) === value &&
    Math.abs(parsed - Date.parse(`${utc}T00:00:00Z`)) <= 86400000 ? value : utc;
}

export function dateTags(title: string, description = "", hasVenue = false): { at_home: boolean; season: Season } {
  const text = `${title} ${description}`.toLowerCase();
  const season: Season = /gingerbread|christmas|ornament|winter|holiday lights|pajama/.test(text) ? "winter"
    : /pumpkin|autumn|fall leaves/.test(text) ? "fall"
    : /spring|blossom|seed planting/.test(text) ? "spring"
    : /summer|sunflower|water balloon/.test(text) ? "summer" : "year_round";
  const at_home = !hasVenue && /at home|at-home|backyard|residence/.test(text) &&
    !/drive|driving|tickets?|visit|buying|shop|travel/.test(text);
  return { at_home, season };
}

export interface ActivityOption {
  id: string; title: string; description: string; at_home: boolean; season: Season;
  cost: number; minutes: number; setting: "Indoor" | "Outdoor"; styles: string[]; cuisine?: string;
}
const relaxed = ["Relaxed & laid-back", "Romantic & intimate"];
const creative = ["Creative & artistic", "Fun activity"];
const make = (id: string, title: string, description: string, season: Season, cost: number,
  styles: string[], minutes = 60, at_home = true, setting: "Indoor" | "Outdoor" = "Indoor", cuisine?: string): ActivityOption =>
  ({ id, title, description, season, cost, styles, minutes, at_home, setting, cuisine });

export const DATE_ACTIVITIES: ActivityOption[] = [
  make("movie", "Movie night at home", "Pick an age-appropriate movie from your existing collection and share homemade popcorn at home.", "year_round", 0, relaxed, 120),
  make("games", "Board games at home", "Bring out board games you already own and play a friendly tournament at home.", "year_round", 0, [...relaxed, "Fun activity"], 60),
  make("crafts", "Paper crafts at home", "Use paper and supplies you already have to make matching bookmarks at home.", "year_round", 0, creative),
  make("baking", "Cookie baking at home", "Bake a small batch of cookies at home with ingredients on hand; keep any optional extras within a $5 total budget.", "year_round", 5, [...creative, ...relaxed]),
  make("cooking", "Pizza making at home", "Make personal pizzas together at home using pantry ingredients, keeping the total ingredient budget to $8.", "year_round", 8, [...creative, ...relaxed], 60, true, "Indoor", "Italian"),
  make("gingerbread", "Gingerbread house building at home", "Build a mini gingerbread-style house at home with crackers and icing on hand. Keep optional ingredients within an $8 total budget.", "winter", 8, creative),
  make("ornaments", "Painting ornaments at home", "Paint paper or cardboard ornaments at home using supplies you already own.", "winter", 0, creative),
  make("pajamas", "Pajama movie night at home", "Enjoy an age-appropriate winter movie at home in your favorite pajamas, with snacks already in the pantry.", "winter", 0, relaxed, 120),
  make("snowflakes", "Paper snowflakes at home", "Make a winter paper-snowflake garland together at home using spare paper.", "winter", 0, creative),
  make("wintercocoa", "Winter hot chocolate tasting at home", "Mix small cups of hot chocolate at home with pantry ingredients and compare your favorites. Keep optional ingredients within $5 total.", "winter", 5, [...creative, ...relaxed]),
  make("winterpuzzle", "Winter puzzle afternoon at home", "Work on a puzzle you already own at home while listening to winter music.", "winter", 0, relaxed, 120),
  make("wintercards", "Winter greeting cards at home", "Design winter greeting cards at home with scrap paper and drawing supplies you already own.", "winter", 0, creative),
  make("wintersoup", "Winter soup cooking at home", "Make a warming winter soup together at home using pantry ingredients, with an $8 total ingredient budget.", "winter", 8, [...creative, ...relaxed]),
  make("wintertrivia", "Winter trivia night at home", "Write winter-themed trivia questions at home and take turns hosting a friendly quiz.", "winter", 0, [...creative, ...relaxed]),
  make("winterstory", "Winter story writing at home", "Take turns adding sentences to a snowy adventure story at home and illustrate your favorite scene.", "winter", 0, [...creative, ...relaxed]),
  make("wintermusic", "Winter playlist night at home", "Choose winter songs from music you already have access to at home and create a shared playlist.", "winter", 0, relaxed),
  make("wintercookies", "Winter cookie decorating at home", "Decorate winter-shaped cookies at home with ingredients on hand, keeping optional extras within $5 total.", "winter", 5, [...creative, ...relaxed]),
  make("lights", "Christmas lights drive", "With a licensed driver and permission, drive through public streets in your own city to see neighborhood Christmas lights. No tickets; budget up to $8 total for fuel.", "winter", 8, [...relaxed, "Adventurous & thrilling"], 60, false, "Outdoor"),
  make("pumpkin", "Pumpkin carving at home", "Decorate or carve a pumpkin at home with appropriate adult supervision and supplies on hand; budget up to $8 total for materials.", "fall", 8, creative),
  make("leaves", "Autumn leaf art at home", "Create autumn leaf patterns at home using paper, crayons, and supplies you already have.", "fall", 0, creative),
  make("fallmovie", "Autumn movie night at home", "Choose an age-appropriate autumn movie and enjoy homemade snacks at home.", "fall", 0, relaxed, 120),
  make("fallapples", "Autumn apple tasting at home", "Compare apple slices with homemade dips at home using ingredients on hand, within $5 total.", "fall", 5, [...creative, ...relaxed]),
  make("fallstory", "Autumn story writing at home", "Write and illustrate a cozy autumn adventure together at home with paper you already own.", "fall", 0, [...creative, ...relaxed]),
  make("fallcookies", "Autumn spice cookies at home", "Bake autumn spice cookies at home using pantry ingredients, within a $5 total budget.", "fall", 5, [...creative, ...relaxed]),
  make("fallpuzzle", "Autumn puzzle afternoon at home", "Complete a puzzle you already own at home with an autumn playlist in the background.", "fall", 0, relaxed, 120),
  make("fallcards", "Autumn gratitude cards at home", "Make autumn gratitude cards at home using spare paper and drawing supplies.", "fall", 0, creative),
  make("falltrivia", "Autumn trivia at home", "Create a friendly autumn-themed quiz at home and take turns answering each other's questions.", "fall", 0, [...creative, ...relaxed]),
  make("fallmusic", "Autumn playlist at home", "Build an autumn playlist together at home from music you already have access to.", "fall", 0, relaxed),
  make("fallsoup", "Autumn soup cooking at home", "Prepare an autumn soup together at home with ingredients on hand, within an $8 total budget.", "fall", 8, [...creative, ...relaxed]),
  make("fallcollage", "Autumn paper collage at home", "Make an autumn landscape collage at home from scrap paper you already have.", "fall", 0, creative),
  make("pumpkinbuy", "Pumpkin buying", "Look for a pumpkin stand in your own city and choose a small pumpkin within a $10 total budget. Check availability before leaving.", "fall", 10, [...creative, ...relaxed], 60, false, "Outdoor"),
  make("springcraft", "Spring blossom crafts at home", "Make colorful paper blossoms at home with supplies you already own.", "spring", 0, creative),
  make("seeds", "Spring seed planting at home", "Plant seeds in reused containers at home, budgeting up to $5 total for supplies.", "spring", 5, [...creative, ...relaxed]),
  make("springpicnic", "Spring backyard picnic at home", "Enjoy a spring picnic in your own backyard with food already at home.", "spring", 0, relaxed, 60, true, "Outdoor"),
  make("springpaint", "Spring watercolor afternoon at home", "Paint spring landscapes at home using art supplies you already own.", "spring", 0, creative),
  make("springfruit", "Spring fruit salad at home", "Prepare a spring fruit salad together at home with ingredients on hand, within $5 total.", "spring", 5, [...creative, ...relaxed]),
  make("springcards", "Spring greeting cards at home", "Draw spring-themed greeting cards at home with spare paper and pencils.", "spring", 0, creative),
  make("springstory", "Spring story writing at home", "Write a spring garden adventure together at home and illustrate the characters.", "spring", 0, [...creative, ...relaxed]),
  make("springmusic", "Spring playlist at home", "Create a spring playlist at home using music you already have access to.", "spring", 0, relaxed),
  make("springtrivia", "Spring nature trivia at home", "Make a spring nature quiz at home and take turns testing each other's knowledge.", "spring", 0, [...creative, ...relaxed]),
  make("springcookies", "Spring cookie decorating at home", "Decorate spring flower cookies at home with ingredients on hand, within $5 total.", "spring", 5, [...creative, ...relaxed]),
  make("springpuzzle", "Spring puzzle afternoon at home", "Complete a puzzle you already own at home while listening to spring music.", "spring", 0, relaxed, 120),
  make("springcollage", "Spring garden collage at home", "Create an imaginary spring garden at home from scrap paper and drawings.", "spring", 0, creative),
  make("springwalk", "Spring blossom walk", "Take a free walk along public paths in your own city to look for spring blossoms.", "spring", 0, [...relaxed, "Adventurous & thrilling"], 60, false, "Outdoor"),
  make("summercraft", "Summer postcard crafts at home", "Draw sunny summer postcards at home with paper and art supplies you already own.", "summer", 0, creative),
  make("summerpicnic", "Summer backyard picnic at home", "Share a summer picnic in your own backyard using food already in the pantry.", "summer", 0, relaxed, 60, true, "Outdoor"),
  make("popsicles", "Summer popsicle making at home", "Make fruit popsicles at home with ingredients on hand, budgeting up to $5 total for extras. Allow extra freezing time.", "summer", 5, [...creative, ...relaxed]),
  make("summerlemonade", "Summer lemonade tasting at home", "Mix small batches of lemonade together at home with ingredients on hand, within $5 total.", "summer", 5, [...creative, ...relaxed]),
  make("summerpaint", "Summer landscape painting at home", "Paint sunny summer scenes at home using art supplies you already own.", "summer", 0, creative),
  make("summerstory", "Summer adventure writing at home", "Write and illustrate an imaginary summer adventure together at home.", "summer", 0, [...creative, ...relaxed]),
  make("summermusic", "Summer playlist at home", "Create a summer playlist at home from music you already have access to.", "summer", 0, relaxed),
  make("summertrivia", "Summer trivia at home", "Write summer-themed trivia questions at home and host a friendly quiz together.", "summer", 0, [...creative, ...relaxed]),
  make("summerfruit", "Summer fruit salad at home", "Make a summer fruit salad together at home with ingredients on hand, within $5 total.", "summer", 5, [...creative, ...relaxed]),
  make("summercollage", "Summer memory collage at home", "Create a summer memory collage at home using drawings and paper you already own.", "summer", 0, creative),
  make("summerpuzzle", "Summer puzzle afternoon at home", "Work on a puzzle you already own at home with a summer playlist in the background.", "summer", 0, relaxed, 120),
  make("summercookies", "Summer cookie decorating at home", "Decorate sunshine-shaped cookies at home using ingredients on hand, within $5 total.", "summer", 5, [...creative, ...relaxed]),
  make("summerwalk", "Summer evening walk", "Take a free early-evening walk along public paths in your own city, with permission and weather-appropriate plans.", "summer", 0, [...relaxed, "Adventurous & thrilling"], 60, false, "Outdoor"),
];

export interface OptionFilters {
  dateOptions?: string[] | null; cost?: string[] | null; location?: string[] | null;
  activity?: string[] | null; funActivity?: string[] | null; mood?: string[] | null;
  cuisine?: string[] | null; timeRange?: string | null;
}
const list = (v: unknown): string[] => Array.isArray(v) ? v.filter((s): s is string => typeof s === "string") : [];

export function matchingActivities(filters: OptionFilters, season: Season): ActivityOption[] {
  const options = list(filters.dateOptions);
  return DATE_ACTIVITIES.filter(idea => {
    if (options.includes("at_home") && !idea.at_home) return false;
    if (options.includes("seasonal") && idea.season !== season) return false;
    const costs = list(filters.cost);
    if (costs.length && !costs.some(c => c === "Free" ? idea.cost === 0 : c === "Under $10" ? idea.cost < 10 : c === "$25 or less" ? idea.cost <= 25 : c === "$25-$50" ? idea.cost >= 25 && idea.cost <= 50 : c === "$50+" ? idea.cost >= 50 : false)) return false;
    const settings = list(filters.location);
    if (settings.length && !settings.includes(idea.setting) && !settings.includes("Both indoor and outdoor")) return false;
    const styles = list(filters.activity);
    if (styles.length && !styles.some(s => idea.styles.includes(s))) return false;
    if (list(filters.funActivity).length && !list(filters.funActivity).some(s => `${idea.title} ${idea.description}`.toLowerCase().includes(s.toLowerCase()))) return false;
    if (list(filters.cuisine).length && !list(filters.cuisine).includes(idea.cuisine || "")) return false;
    const moods = list(filters.mood);
    if (moods.length && !moods.some(m => /cozy|relaxed|romantic|calm/i.test(m) ? idea.styles.some(s => relaxed.includes(s)) : /creative|playful|fun|social|passionate/i.test(m) ? idea.styles.some(s => creative.includes(s)) : /fancy/i.test(m) ? /pizza|painting|postcard|blossom/i.test(idea.title) : /adventur|active|energetic/i.test(m) ? idea.styles.includes("Adventurous & thrilling") : false)) return false;
    const time = filters.timeRange;
    if (time) {
      const hours = time === "Half day (4-6 hours)" ? 6 : time === "Full day" ? 12 : Number(time.match(/(\d+)\s*(?:hours?|hrs?)/i)?.[1]);
      if (!hours || idea.minutes > hours * 60) return false;
    }
    return true;
  });
}

/** Most recent first; bounded independently from venue history. */
export function recentActivityIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const known = new Set(DATE_ACTIVITIES.map(option => option.id));
  return [...new Set(value.filter((id): id is string => typeof id === "string" && known.has(id)))].slice(0, DATE_ACTIVITIES.length);
}

/** Choose the set before AI: fresh first, then only the least recently shown. */
export function selectVariedActivities(eligible: ActivityOption[], recentValue: unknown, random = Math.random): ActivityOption[] {
  const recent = recentActivityIds(recentValue);
  const unique = [...new Map(eligible.map(option => [option.id, option])).values()];
  const fresh = shuffleVenues(unique.filter(option => !recent.includes(option.id)), random);
  const repeats = unique.filter(option => recent.includes(option.id))
    .sort((a, b) => recent.indexOf(b.id) - recent.indexOf(a.id));
  return [...fresh.slice(0, 3), ...repeats.slice(0, Math.max(0, 3 - fresh.length))];
}

export function materializeActivity(idea: ActivityOption, city: string) {
  const title = idea.at_home ? idea.title : `${idea.title} in ${city}`;
  return { title, description: idea.at_home ? idea.description : `${idea.description} Location: ${city}.`,
    estimated_cost: idea.cost === 0 ? "Free (supplies on hand)" : `Up to $${idea.cost} total`,
    duration: `${idea.minutes / 60} ${idea.minutes === 60 ? "hour" : "hours"}`, vibe: idea.styles.includes("Creative & artistic") ? "Creative" : "Relaxed",
    activity_id: idea.id, at_home: idea.at_home, season: idea.season, venue_name: null,
    distance_miles: idea.at_home ? "0 miles" : "", fallback: !idea.at_home,
  };
}