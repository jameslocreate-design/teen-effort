CREATE FUNCTION public.infer_date_tags(_title text, _description text, _url text DEFAULT NULL) RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path = public AS $$
 SELECT jsonb_build_object('at_home', COALESCE(_url,'') = '' AND lower(COALESCE(_title,'') || ' ' || COALESCE(_description,'')) ~ '(at home|at-home|backyard|residence)' AND lower(COALESCE(_title,'') || ' ' || COALESCE(_description,'')) !~ '(drive|driving|ticket|visit|buying|shop|travel)', 'season', CASE WHEN lower(COALESCE(_title,'') || ' ' || COALESCE(_description,'')) ~ '(gingerbread|christmas|ornament|winter|holiday lights|pajama)' THEN 'winter' WHEN lower(COALESCE(_title,'') || ' ' || COALESCE(_description,'')) ~ '(pumpkin|autumn|fall leaves)' THEN 'fall' WHEN lower(COALESCE(_title,'') || ' ' || COALESCE(_description,'')) ~ '(spring|blossom|seed planting)' THEN 'spring' WHEN lower(COALESCE(_title,'') || ' ' || COALESCE(_description,'')) ~ '(summer|sunflower|water balloon)' THEN 'summer' ELSE 'year_round' END);
$$;
ALTER TABLE public.saved_date_ideas ADD COLUMN at_home boolean NOT NULL DEFAULT false, ADD COLUMN season text NOT NULL DEFAULT 'year_round' CHECK (season IN ('fall','winter','spring','summer','year_round'));
ALTER TABLE public.roulette_date_ideas ADD COLUMN at_home boolean NOT NULL DEFAULT false, ADD COLUMN season text NOT NULL DEFAULT 'year_round' CHECK (season IN ('fall','winter','spring','summer','year_round'));
ALTER TABLE public.calendar_entries ADD COLUMN at_home boolean NOT NULL DEFAULT false, ADD COLUMN season text NOT NULL DEFAULT 'year_round' CHECK (season IN ('fall','winter','spring','summer','year_round'));
ALTER TABLE public.date_votes ADD COLUMN at_home boolean NOT NULL DEFAULT false, ADD COLUMN season text NOT NULL DEFAULT 'year_round' CHECK (season IN ('fall','winter','spring','summer','year_round'));
UPDATE public.saved_date_ideas SET at_home = (public.infer_date_tags(title, description, yelp_url)->>'at_home')::boolean, season = public.infer_date_tags(title, description, yelp_url)->>'season';
UPDATE public.roulette_date_ideas SET at_home = (public.infer_date_tags(title, description, yelp_url)->>'at_home')::boolean, season = public.infer_date_tags(title, description, yelp_url)->>'season';
UPDATE public.calendar_entries SET at_home = (public.infer_date_tags(title, description, yelp_url)->>'at_home')::boolean, season = public.infer_date_tags(title, description, yelp_url)->>'season';
UPDATE public.date_votes SET at_home = (public.infer_date_tags(idea_data->>'title', idea_data->>'description', idea_data->>'url')->>'at_home')::boolean, season = public.infer_date_tags(idea_data->>'title', idea_data->>'description', idea_data->>'url')->>'season';
UPDATE public.date_votes SET idea_data = idea_data || jsonb_build_object('at_home', at_home, 'season', season);
CREATE FUNCTION public.fill_date_tags() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE tags jsonb;
BEGIN
 tags := public.infer_date_tags(NEW.title, NEW.description, NEW.yelp_url);
 IF NOT NEW.at_home THEN NEW.at_home := (tags->>'at_home')::boolean; END IF;
 IF NEW.season = 'year_round' THEN NEW.season := tags->>'season'; END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER fill_saved_date_tags BEFORE INSERT ON public.saved_date_ideas FOR EACH ROW EXECUTE FUNCTION public.fill_date_tags();
CREATE TRIGGER fill_roulette_date_tags BEFORE INSERT ON public.roulette_date_ideas FOR EACH ROW EXECUTE FUNCTION public.fill_date_tags();
CREATE TRIGGER fill_calendar_date_tags BEFORE INSERT ON public.calendar_entries FOR EACH ROW EXECUTE FUNCTION public.fill_date_tags();