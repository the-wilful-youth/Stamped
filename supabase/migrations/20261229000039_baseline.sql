-- Baseline: the whole schema as of migration 20261229000039, squashed from 39 migrations with
-- `supabase migration squash` (pg_dump of a database built from them). Keeps version 20261229000039, which production
-- already records as applied. The Hot Lists catalogue isn't here: it lives in supabase/catalog/*.json (npm run catalog:apply).
-- Don't edit: change supabase/schemas/ and run `npx supabase db diff -f <name>` to generate the next migration.




-- A fresh Supabase project grants ALL on new public objects to anon, authenticated and service_role automatically, while
-- pg_dump writes each object's grants as if it started with none. Switch the automatic grants off while creating the
-- objects, so the explicit GRANTs below reproduce production's privileges exactly; the end of the dump switches them back on.
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON TABLES FROM "anon", "authenticated", "service_role";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON SEQUENCES FROM "anon", "authenticated", "service_role";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON FUNCTIONS FROM "anon", "authenticated", "service_role";

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";






CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";






CREATE TYPE "public"."association_source" AS ENUM (
    'manual',
    'exif_confirmed',
    'exif_auto'
);


ALTER TYPE "public"."association_source" OWNER TO "postgres";


CREATE TYPE "public"."date_precision" AS ENUM (
    'day',
    'month',
    'year',
    'unknown'
);


ALTER TYPE "public"."date_precision" OWNER TO "postgres";


CREATE TYPE "public"."map_view_pref" AS ENUM (
    'india',
    'world',
    'auto'
);


ALTER TYPE "public"."map_view_pref" OWNER TO "postgres";


CREATE TYPE "public"."trip_status" AS ENUM (
    'planned',
    'ongoing',
    'completed'
);


ALTER TYPE "public"."trip_status" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."add_catalog_place"("p_place_id" "uuid", "p_status" "text", "p_visit_date" "date" DEFAULT NULL::"date") RETURNS "uuid"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
declare
  dest uuid;
begin
  if p_status not in ('visited', 'wishlist') then
    raise exception 'status must be visited or wishlist';
  end if;
  select id into dest from public.destinations
  where user_id = auth.uid() and place_id = p_place_id and archived_at is null;
  if dest is null then
    insert into public.destinations (name, region, country_code, lat, lon, place_id)
    select p.name, p.region, p.country_code, p.lat, p.lon, p.id from public.places p where p.id = p_place_id
    returning id into dest;
    if dest is null then
      raise exception 'place not found';
    end if;
  end if;
  if p_status = 'visited' then
    insert into public.visits (destination_id, start_date, end_date, date_precision)
    values (dest, p_visit_date, p_visit_date, case when p_visit_date is null then 'unknown' else 'day' end::public.date_precision);
  else
    insert into public.wishlist_entries (destination_id) values (dest)
    on conflict (user_id, destination_id) do nothing;
  end if;
  return dest;
end $$;


ALTER FUNCTION "public"."add_catalog_place"("p_place_id" "uuid", "p_status" "text", "p_visit_date" "date") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."add_place"("p_name" "text", "p_region" "text", "p_country_code" "text", "p_lat" double precision, "p_lon" double precision, "p_osm_ref" "text", "p_status" "text", "p_visit_date" "date" DEFAULT NULL::"date") RETURNS "uuid"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
declare
  dest uuid;
begin
  if p_status not in ('visited', 'wishlist') then
    raise exception 'status must be visited or wishlist';
  end if;
  if p_osm_ref is not null then
    select id into dest from public.destinations
    where user_id = auth.uid() and osm_ref = p_osm_ref and archived_at is null;
  end if;
  if dest is null then
    insert into public.destinations (name, region, country_code, lat, lon, osm_ref)
    values (btrim(p_name), p_region, upper(p_country_code), p_lat, p_lon, p_osm_ref)
    returning id into dest;
  end if;
  if p_status = 'visited' then
    insert into public.visits (destination_id, start_date, end_date, date_precision)
    values (dest, p_visit_date, p_visit_date, case when p_visit_date is null then 'unknown' else 'day' end::public.date_precision);
  else
    insert into public.wishlist_entries (destination_id) values (dest)
    on conflict (user_id, destination_id) do nothing;
  end if;
  return dest;
end $$;


ALTER FUNCTION "public"."add_place"("p_name" "text", "p_region" "text", "p_country_code" "text", "p_lat" double precision, "p_lon" double precision, "p_osm_ref" "text", "p_status" "text", "p_visit_date" "date") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."add_trip_catalog_stop"("p_trip_id" "uuid", "p_place_id" "uuid") RETURNS "uuid"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
declare
  dest uuid;
begin
  if not exists (select 1 from public.trips where id = p_trip_id and archived_at is null) then
    raise exception 'trip not found'; -- RLS hides other users' trips, so this also covers them
  end if;
  select id into dest from public.destinations
  where user_id = auth.uid() and place_id = p_place_id and archived_at is null;
  if dest is null then
    insert into public.destinations (name, region, country_code, lat, lon, place_id)
    select p.name, p.region, p.country_code, p.lat, p.lon, p.id from public.places p where p.id = p_place_id
    returning id into dest;
    if dest is null then
      raise exception 'place not found';
    end if;
  end if;
  insert into public.trip_destinations (trip_id, destination_id, position)
  values (p_trip_id, dest, coalesce((select max(position) + 1 from public.trip_destinations where trip_id = p_trip_id), 0))
  on conflict (trip_id, destination_id) do nothing;
  return dest;
end $$;


ALTER FUNCTION "public"."add_trip_catalog_stop"("p_trip_id" "uuid", "p_place_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."add_trip_place"("p_trip_id" "uuid", "p_name" "text", "p_region" "text", "p_country_code" "text", "p_lat" double precision, "p_lon" double precision, "p_osm_ref" "text") RETURNS "uuid"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
declare
  dest uuid;
begin
  if p_osm_ref is not null then
    select id into dest from public.destinations
    where user_id = auth.uid() and osm_ref = p_osm_ref and archived_at is null;
  end if;
  if dest is null then
    insert into public.destinations (name, region, country_code, lat, lon, osm_ref)
    values (btrim(p_name), p_region, upper(p_country_code), p_lat, p_lon, p_osm_ref)
    returning id into dest;
  end if;
  insert into public.trip_destinations (trip_id, destination_id, position)
  values (p_trip_id, dest, coalesce((select max(position) + 1 from public.trip_destinations where trip_id = p_trip_id), 0))
  on conflict (trip_id, destination_id) do nothing;
  return dest;
end $$;


ALTER FUNCTION "public"."add_trip_place"("p_trip_id" "uuid", "p_name" "text", "p_region" "text", "p_country_code" "text", "p_lat" double precision, "p_lon" double precision, "p_osm_ref" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."check_site_choice"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  if new.chosen_id <> new.place_id and not exists (
    select 1 from public.places where id = new.chosen_id and alternative_of = new.place_id
  ) then
    raise exception 'chosen site is not an alternative of this site';
  end if;
  return new;
end $$;


ALTER FUNCTION "public"."check_site_choice"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."delete_my_account"() RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end $$;


ALTER FUNCTION "public"."delete_my_account"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_public_atlas"("p_handle" "text") RETURNS json
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select public.shared_atlas_for(user_id) from public.atlas_shares
  where length(p_handle) <= 30 and handle = lower(p_handle) and revoked_at is null
$$;


ALTER FUNCTION "public"."get_public_atlas"("p_handle" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_shared_atlas"("p_token" "text") RETURNS json
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select public.shared_atlas_for(user_id) from public.atlas_shares
  where length(p_token) between 16 and 100
    and token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
    and revoked_at is null
$$;


ALTER FUNCTION "public"."get_shared_atlas"("p_token" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_shared_trip"("p_token" "text") RETURNS json
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select json_build_object(
    'name', t.name,
    'status', t.status,
    'start_date', t.start_date,
    'end_date', t.end_date,
    'stops', coalesce((
      select json_agg(json_build_object(
        'name', d.name, 'region', d.region, 'country_code', d.country_code, 'lat', d.lat, 'lon', d.lon, 'planned_date', td.planned_date
      ) order by td.position, td.id)
      from public.trip_destinations td join public.destinations d on d.id = td.destination_id
      where td.trip_id = t.id
    ), '[]'::json)
  )
  from public.trip_shares s join public.trips t on t.id = s.trip_id and t.user_id = s.user_id
  where length(p_token) between 16 and 100
    and s.token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
    and s.revoked_at is null
    and (s.expires_at is null or s.expires_at > now())
    and t.archived_at is null
$$;


ALTER FUNCTION "public"."get_shared_trip"("p_token" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."import_place"("p_name" "text", "p_region" "text", "p_country_code" "text", "p_lat" double precision, "p_lon" double precision, "p_status" "text", "p_visit_date" "date", "p_precision" "public"."date_precision") RETURNS "uuid"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
declare
  dest uuid;
begin
  if p_status not in ('visited', 'wishlist') then
    raise exception 'status must be visited or wishlist';
  end if;
  insert into public.destinations (name, region, country_code, lat, lon)
  values (btrim(p_name), nullif(btrim(p_region), ''), upper(p_country_code), p_lat, p_lon)
  returning id into dest;
  if p_status = 'visited' then
    insert into public.visits (destination_id, start_date, end_date, date_precision)
    values (dest, p_visit_date, p_visit_date, case when p_visit_date is null then 'unknown' else p_precision end);
  else
    insert into public.wishlist_entries (destination_id) values (dest);
  end if;
  return dest;
end $$;


ALTER FUNCTION "public"."import_place"("p_name" "text", "p_region" "text", "p_country_code" "text", "p_lat" double precision, "p_lon" double precision, "p_status" "text", "p_visit_date" "date", "p_precision" "public"."date_precision") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."link_destination_to_place"("p_destination_id" "uuid", "p_place_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  if exists (select 1 from public.destinations where user_id = auth.uid() and place_id = p_place_id and archived_at is null and id <> p_destination_id) then
    raise exception 'another of your places is already counted for this site';
  end if;
  update public.destinations set place_id = p_place_id
  where id = p_destination_id and user_id = auth.uid() and archived_at is null;
  if not found then
    raise exception 'destination not found';
  end if;
end $$;


ALTER FUNCTION "public"."link_destination_to_place"("p_destination_id" "uuid", "p_place_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."reorder_trip_stops"("p_trip_id" "uuid", "p_stop_ids" "uuid"[]) RETURNS "void"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  if (select count(*) from public.trip_destinations where trip_id = p_trip_id) <> cardinality(p_stop_ids)
    or cardinality(p_stop_ids) <> (select count(distinct x) from unnest(p_stop_ids) x) then
    raise exception 'stop list is out of date; reload the trip';
  end if;
  update public.trip_destinations td set position = o.ord
  from unnest(p_stop_ids) with ordinality as o(id, ord)
  where td.id = o.id and td.trip_id = p_trip_id;
  if not found then raise exception 'trip not found'; end if;
end $$;


ALTER FUNCTION "public"."reorder_trip_stops"("p_trip_id" "uuid", "p_stop_ids" "uuid"[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."shared_atlas_for"("p_user" "uuid") RETURNS json
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  with s as (select p_user as user_id), v as (
    select d.name, d.region, d.country_code, d.place_id,
      case when d.place_id is null then round(d.lat::numeric, 2)::float8 else d.lat end as lat,
      case when d.place_id is null then round(d.lon::numeric, 2)::float8 else d.lon end as lon
    from public.destinations d join s on s.user_id = d.user_id
    where d.archived_at is null and exists (select 1 from public.visits x where x.destination_id = d.id)
  )
  select json_build_object(
    'pins', coalesce((
      select json_agg(json_build_object('name', name, 'region', region, 'country_code', country_code, 'lat', lat, 'lon', lon) order by name, lat, lon)
      from v
    ), '[]'::json),
    'lists', coalesce((
      select json_agg(json_build_object(
        'name', c.name,
        'total', (select count(*) from public.collection_places cp where cp.collection_id = c.id),
        'visited', (
          select count(*) from public.collection_places cp
          left join public.site_choices sc on sc.user_id = s.user_id and sc.place_id = cp.place_id
          where cp.collection_id = c.id and coalesce(sc.chosen_id, cp.place_id) in (select place_id from v where place_id is not null)
        )
      ) order by c.name)
      from public.collection_follows f join public.collections c on c.id = f.collection_id
      where f.user_id = s.user_id
    ), '[]'::json)
  )
  from s
$$;


ALTER FUNCTION "public"."shared_atlas_for"("p_user" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."valid_visit_tags"("t" "text"[]) RETURNS boolean
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO ''
    AS $$
  select cardinality(t) <= 10
    and not exists (select 1 from unnest(t) x where x is null or length(x) not between 1 and 30 or x <> lower(btrim(x)))
    and cardinality(t) = (select count(distinct x) from unnest(t) x)
$$;


ALTER FUNCTION "public"."valid_visit_tags"("t" "text"[]) OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."atlas_shares" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "token_hash" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "revoked_at" timestamp with time zone,
    "handle" "text",
    CONSTRAINT "atlas_shares_handle_check" CHECK ((("handle" ~ '^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$'::"text") AND ("handle" !~ '--'::"text") AND ("handle" <> ALL (ARRAY['admin'::"text", 'api'::"text", 'help'::"text", 'official'::"text", 'root'::"text", 'settings'::"text", 'stamped'::"text", 'staff'::"text", 'support'::"text", 'team'::"text"])))),
    CONSTRAINT "atlas_shares_token_hash_check" CHECK (("token_hash" ~ '^[0-9a-f]{64}$'::"text"))
);


ALTER TABLE "public"."atlas_shares" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."collection_follows" (
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "collection_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."collection_follows" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."collection_places" (
    "collection_id" "uuid" NOT NULL,
    "place_id" "uuid" NOT NULL,
    "position" integer DEFAULT 0 NOT NULL
);


ALTER TABLE "public"."collection_places" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."collections" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "slug" "text" NOT NULL,
    "name" "text" NOT NULL,
    "description" "text",
    "source_reference" "text" NOT NULL,
    "kind" "text" DEFAULT 'sacred'::"text" NOT NULL,
    "sort" integer DEFAULT 0 NOT NULL,
    CONSTRAINT "collections_kind_check" CHECK (("kind" = ANY (ARRAY['sacred'::"text", 'other'::"text"]))),
    CONSTRAINT "collections_slug_check" CHECK (("slug" ~ '^[a-z0-9-]{1,80}$'::"text"))
);


ALTER TABLE "public"."collections" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."destinations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "name" "text" NOT NULL,
    "region" "text",
    "country_code" character(2) NOT NULL,
    "lat" double precision NOT NULL,
    "lon" double precision NOT NULL,
    "osm_ref" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "archived_at" timestamp with time zone,
    "place_id" "uuid",
    "best_time_notes" "text",
    CONSTRAINT "destinations_best_time_notes_check" CHECK (("length"("best_time_notes") <= 1000)),
    CONSTRAINT "destinations_country_code_check" CHECK (("country_code" ~ '^[A-Z]{2}$'::"text")),
    CONSTRAINT "destinations_lat_check" CHECK ((("lat" >= ('-90'::integer)::double precision) AND ("lat" <= (90)::double precision))),
    CONSTRAINT "destinations_lon_check" CHECK ((("lon" >= ('-180'::integer)::double precision) AND ("lon" <= (180)::double precision))),
    CONSTRAINT "destinations_name_check" CHECK ((("length"("btrim"("name")) >= 1) AND ("length"("btrim"("name")) <= 200))),
    CONSTRAINT "destinations_osm_ref_check" CHECK (("osm_ref" ~ '^[NWR][0-9]{1,20}$'::"text")),
    CONSTRAINT "destinations_region_check" CHECK (("length"("region") <= 200))
);


ALTER TABLE "public"."destinations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."trip_destinations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "trip_id" "uuid" NOT NULL,
    "destination_id" "uuid" NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    "planned_date" "date"
);


ALTER TABLE "public"."trip_destinations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."trips" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "name" "text" NOT NULL,
    "status" "public"."trip_status" DEFAULT 'planned'::"public"."trip_status" NOT NULL,
    "start_date" "date",
    "end_date" "date",
    "notes" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "archived_at" timestamp with time zone,
    CONSTRAINT "trips_check" CHECK (("end_date" >= "start_date")),
    CONSTRAINT "trips_name_check" CHECK ((("length"("btrim"("name")) >= 1) AND ("length"("btrim"("name")) <= 200))),
    CONSTRAINT "trips_notes_check" CHECK (("length"("notes") <= 2000))
);


ALTER TABLE "public"."trips" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."visits" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "destination_id" "uuid" NOT NULL,
    "start_date" "date",
    "end_date" "date",
    "date_precision" "public"."date_precision" DEFAULT 'unknown'::"public"."date_precision" NOT NULL,
    "note" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "trip_id" "uuid",
    "tags" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    "companions" "text",
    CONSTRAINT "visits_check" CHECK (("end_date" >= "start_date")),
    CONSTRAINT "visits_check1" CHECK ((("date_precision" = 'unknown'::"public"."date_precision") = ("start_date" IS NULL))),
    CONSTRAINT "visits_companions_len" CHECK (("length"("companions") <= 200)),
    CONSTRAINT "visits_note_check" CHECK (("length"("note") <= 2000)),
    CONSTRAINT "visits_tags_valid" CHECK ("public"."valid_visit_tags"("tags"))
);


ALTER TABLE "public"."visits" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."wishlist_entries" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "destination_id" "uuid" NOT NULL,
    "priority" smallint,
    "reason" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "wishlist_entries_priority_check" CHECK ((("priority" >= 1) AND ("priority" <= 3))),
    CONSTRAINT "wishlist_entries_reason_check" CHECK (("length"("reason") <= 500))
);


ALTER TABLE "public"."wishlist_entries" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."destination_status" WITH ("security_invoker"='true') AS
 WITH "flags" AS (
         SELECT "d"."id",
            "d"."user_id",
            "d"."name",
            "d"."region",
            "d"."country_code",
            "d"."lat",
            "d"."lon",
            "d"."osm_ref",
            "d"."created_at",
            "d"."archived_at",
            "d"."place_id",
            (EXISTS ( SELECT 1
                   FROM "public"."visits" "v"
                  WHERE ("v"."destination_id" = "d"."id"))) AS "has_visit",
            (EXISTS ( SELECT 1
                   FROM ("public"."trip_destinations" "td"
                     JOIN "public"."trips" "t" ON (("t"."id" = "td"."trip_id")))
                  WHERE (("td"."destination_id" = "d"."id") AND ("t"."status" = ANY (ARRAY['planned'::"public"."trip_status", 'ongoing'::"public"."trip_status"])) AND ("t"."archived_at" IS NULL)))) AS "has_plan",
            (EXISTS ( SELECT 1
                   FROM "public"."wishlist_entries" "w"
                  WHERE ("w"."destination_id" = "d"."id"))) AS "has_wish"
           FROM "public"."destinations" "d"
          WHERE ("d"."archived_at" IS NULL)
        )
 SELECT "id",
    "name",
    "region",
    "country_code",
    "lat",
    "lon",
        CASE
            WHEN "has_visit" THEN 'visited'::"text"
            WHEN "has_plan" THEN 'planned'::"text"
            ELSE 'wishlist'::"text"
        END AS "status",
    COALESCE((("place_id" IS NOT NULL) AND (EXISTS ( SELECT 1
           FROM ("public"."collection_places" "cp"
             JOIN "public"."collections" "c" ON (("c"."id" = "cp"."collection_id")))
          WHERE (("cp"."place_id" = "f"."place_id") AND ("c"."kind" = 'sacred'::"text"))))), false) AS "sacred",
    "place_id"
   FROM "flags" "f"
  WHERE ("has_visit" OR "has_plan" OR "has_wish");


ALTER VIEW "public"."destination_status" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."memories" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "title" "text",
    "body" "text",
    "memory_date" "date",
    "destination_id" "uuid",
    "trip_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "memories_body_check" CHECK (("length"("body") <= 10000)),
    CONSTRAINT "memories_check" CHECK (("num_nonnulls"(NULLIF("btrim"("title"), ''::"text"), NULLIF("btrim"("body"), ''::"text")) >= 1)),
    CONSTRAINT "memories_title_check" CHECK (("length"("title") <= 200))
);


ALTER TABLE "public"."memories" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."memory_photos" (
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "memory_id" "uuid" NOT NULL,
    "photo_id" "uuid" NOT NULL
);


ALTER TABLE "public"."memory_photos" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."photo_links" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "photo_id" "uuid" NOT NULL,
    "destination_id" "uuid",
    "visit_id" "uuid",
    "trip_id" "uuid",
    "source" "public"."association_source" DEFAULT 'manual'::"public"."association_source" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "photo_links_check" CHECK (("num_nonnulls"("destination_id", "visit_id", "trip_id") = 1))
);


ALTER TABLE "public"."photo_links" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."photos" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "original_name" "text",
    "original_ext" "text" DEFAULT 'jpg'::"text" NOT NULL,
    "mime_type" "text",
    "size_bytes" bigint,
    "width" integer,
    "height" integer,
    "taken_at" timestamp with time zone,
    "lat" double precision,
    "lon" double precision,
    "sha256" "text",
    "caption" "text",
    "favourite" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "storage_provider" "text" DEFAULT 'supabase'::"text" NOT NULL,
    "drive_file_id" "text",
    CONSTRAINT "photos_caption_check" CHECK (("length"("caption") <= 2000)),
    CONSTRAINT "photos_check" CHECK ((("lat" IS NULL) = ("lon" IS NULL))),
    CONSTRAINT "photos_drive_file_id_check" CHECK (("length"("drive_file_id") <= 200)),
    CONSTRAINT "photos_height_check" CHECK (("height" > 0)),
    CONSTRAINT "photos_lat_check" CHECK ((("lat" >= ('-90'::integer)::double precision) AND ("lat" <= (90)::double precision))),
    CONSTRAINT "photos_lon_check" CHECK ((("lon" >= ('-180'::integer)::double precision) AND ("lon" <= (180)::double precision))),
    CONSTRAINT "photos_mime_type_check" CHECK (("length"("mime_type") <= 100)),
    CONSTRAINT "photos_original_ext_check" CHECK (("original_ext" ~ '^[a-z0-9]{1,5}$'::"text")),
    CONSTRAINT "photos_original_name_check" CHECK (("length"("original_name") <= 300)),
    CONSTRAINT "photos_sha256_check" CHECK (("sha256" ~ '^[0-9a-f]{64}$'::"text")),
    CONSTRAINT "photos_size_bytes_check" CHECK (("size_bytes" >= 0)),
    CONSTRAINT "photos_storage_provider_check" CHECK (("storage_provider" = ANY (ARRAY['supabase'::"text", 'gdrive'::"text"]))),
    CONSTRAINT "photos_width_check" CHECK (("width" > 0))
);


ALTER TABLE "public"."photos" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."places" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "slug" "text" NOT NULL,
    "name" "text" NOT NULL,
    "alternate_names" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    "region" "text",
    "country_code" character(2) NOT NULL,
    "lat" double precision NOT NULL,
    "lon" double precision NOT NULL,
    "verification_status" "text" NOT NULL,
    "source_reference" "text" NOT NULL,
    "notes" "text",
    "alternative_of" "uuid",
    "elevation_m" integer,
    "city" "text",
    CONSTRAINT "places_city_check" CHECK ((("city" IS NULL) OR (("length"("btrim"("city")) >= 1) AND ("length"("btrim"("city")) <= 120)))),
    CONSTRAINT "places_country_code_check" CHECK (("country_code" ~ '^[A-Z]{2}$'::"text")),
    CONSTRAINT "places_elevation_m_check" CHECK ((("elevation_m" >= '-500'::integer) AND ("elevation_m" <= 9000))),
    CONSTRAINT "places_lat_check" CHECK ((("lat" >= ('-90'::integer)::double precision) AND ("lat" <= (90)::double precision))),
    CONSTRAINT "places_lon_check" CHECK ((("lon" >= ('-180'::integer)::double precision) AND ("lon" <= (180)::double precision))),
    CONSTRAINT "places_name_check" CHECK ((("length"("btrim"("name")) >= 1) AND ("length"("btrim"("name")) <= 200))),
    CONSTRAINT "places_slug_check" CHECK (("slug" ~ '^[a-z0-9-]{1,80}$'::"text")),
    CONSTRAINT "places_source_reference_check" CHECK (("length"("btrim"("source_reference")) > 0)),
    CONSTRAINT "places_verification_status_check" CHECK (("verification_status" = ANY (ARRAY['verified'::"text", 'contested'::"text", 'unverified'::"text"])))
);


ALTER TABLE "public"."places" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "preferred_map_view" "public"."map_view_pref" DEFAULT 'auto'::"public"."map_view_pref" NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "last_export_at" timestamp with time zone,
    "home_name" "text",
    "home_lat" double precision,
    "home_lon" double precision,
    CONSTRAINT "profiles_home_all_or_none" CHECK (((("home_name" IS NULL) = ("home_lat" IS NULL)) AND (("home_lat" IS NULL) = ("home_lon" IS NULL)))),
    CONSTRAINT "profiles_home_lat_check" CHECK ((("home_lat" >= ('-90'::integer)::double precision) AND ("home_lat" <= (90)::double precision))),
    CONSTRAINT "profiles_home_lon_check" CHECK ((("home_lon" >= ('-180'::integer)::double precision) AND ("home_lon" <= (180)::double precision))),
    CONSTRAINT "profiles_home_name_check" CHECK ((("length"("btrim"("home_name")) >= 1) AND ("length"("btrim"("home_name")) <= 200)))
);


ALTER TABLE "public"."profiles" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."site_choices" (
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "place_id" "uuid" NOT NULL,
    "chosen_id" "uuid" NOT NULL
);


ALTER TABLE "public"."site_choices" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."trip_checklist_items" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "trip_id" "uuid" NOT NULL,
    "text" "text" NOT NULL,
    "done" boolean DEFAULT false NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "trip_checklist_items_text_check" CHECK ((("length"("btrim"("text")) >= 1) AND ("length"("btrim"("text")) <= 200)))
);


ALTER TABLE "public"."trip_checklist_items" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."trip_shares" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "trip_id" "uuid" NOT NULL,
    "token_hash" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "revoked_at" timestamp with time zone,
    "expires_at" timestamp with time zone,
    CONSTRAINT "trip_shares_token_hash_check" CHECK (("token_hash" ~ '^[0-9a-f]{64}$'::"text"))
);


ALTER TABLE "public"."trip_shares" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."user_list_items" (
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "list_id" "uuid" NOT NULL,
    "destination_id" "uuid" NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."user_list_items" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."user_lists" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "name" "text" NOT NULL,
    "description" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "user_lists_description_check" CHECK (("length"("description") <= 500)),
    CONSTRAINT "user_lists_name_check" CHECK ((("length"("btrim"("name")) >= 1) AND ("length"("btrim"("name")) <= 80)))
);


ALTER TABLE "public"."user_lists" OWNER TO "postgres";


ALTER TABLE ONLY "public"."atlas_shares"
    ADD CONSTRAINT "atlas_shares_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."atlas_shares"
    ADD CONSTRAINT "atlas_shares_token_hash_key" UNIQUE ("token_hash");



ALTER TABLE ONLY "public"."collection_follows"
    ADD CONSTRAINT "collection_follows_pkey" PRIMARY KEY ("user_id", "collection_id");



ALTER TABLE ONLY "public"."collection_places"
    ADD CONSTRAINT "collection_places_pkey" PRIMARY KEY ("collection_id", "place_id");



ALTER TABLE ONLY "public"."collections"
    ADD CONSTRAINT "collections_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."collections"
    ADD CONSTRAINT "collections_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."destinations"
    ADD CONSTRAINT "destinations_id_user_id_key" UNIQUE ("id", "user_id");



ALTER TABLE ONLY "public"."destinations"
    ADD CONSTRAINT "destinations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."memories"
    ADD CONSTRAINT "memories_id_user_id_key" UNIQUE ("id", "user_id");



ALTER TABLE ONLY "public"."memories"
    ADD CONSTRAINT "memories_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."memory_photos"
    ADD CONSTRAINT "memory_photos_pkey" PRIMARY KEY ("memory_id", "photo_id");



ALTER TABLE ONLY "public"."photo_links"
    ADD CONSTRAINT "photo_links_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."photos"
    ADD CONSTRAINT "photos_id_user_id_key" UNIQUE ("id", "user_id");



ALTER TABLE ONLY "public"."photos"
    ADD CONSTRAINT "photos_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."places"
    ADD CONSTRAINT "places_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."places"
    ADD CONSTRAINT "places_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("user_id");



ALTER TABLE ONLY "public"."site_choices"
    ADD CONSTRAINT "site_choices_pkey" PRIMARY KEY ("user_id", "place_id");



ALTER TABLE ONLY "public"."trip_checklist_items"
    ADD CONSTRAINT "trip_checklist_items_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."trip_destinations"
    ADD CONSTRAINT "trip_destinations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."trip_destinations"
    ADD CONSTRAINT "trip_destinations_trip_id_destination_id_key" UNIQUE ("trip_id", "destination_id");



ALTER TABLE ONLY "public"."trip_shares"
    ADD CONSTRAINT "trip_shares_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."trip_shares"
    ADD CONSTRAINT "trip_shares_token_hash_key" UNIQUE ("token_hash");



ALTER TABLE ONLY "public"."trips"
    ADD CONSTRAINT "trips_id_user_id_key" UNIQUE ("id", "user_id");



ALTER TABLE ONLY "public"."trips"
    ADD CONSTRAINT "trips_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."user_list_items"
    ADD CONSTRAINT "user_list_items_pkey" PRIMARY KEY ("list_id", "destination_id");



ALTER TABLE ONLY "public"."user_lists"
    ADD CONSTRAINT "user_lists_id_user_id_key" UNIQUE ("id", "user_id");



ALTER TABLE ONLY "public"."user_lists"
    ADD CONSTRAINT "user_lists_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."visits"
    ADD CONSTRAINT "visits_id_user" UNIQUE ("id", "user_id");



ALTER TABLE ONLY "public"."visits"
    ADD CONSTRAINT "visits_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."wishlist_entries"
    ADD CONSTRAINT "wishlist_entries_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."wishlist_entries"
    ADD CONSTRAINT "wishlist_entries_user_id_destination_id_key" UNIQUE ("user_id", "destination_id");



CREATE UNIQUE INDEX "atlas_shares_live_handle" ON "public"."atlas_shares" USING "btree" ("handle") WHERE ("revoked_at" IS NULL);



CREATE UNIQUE INDEX "atlas_shares_one_live" ON "public"."atlas_shares" USING "btree" ("user_id") WHERE ("revoked_at" IS NULL);



CREATE INDEX "collection_places_place_id_idx" ON "public"."collection_places" USING "btree" ("place_id");



CREATE INDEX "destinations_user_id_idx" ON "public"."destinations" USING "btree" ("user_id");



CREATE UNIQUE INDEX "destinations_user_osm" ON "public"."destinations" USING "btree" ("user_id", "osm_ref") WHERE ("archived_at" IS NULL);



CREATE UNIQUE INDEX "destinations_user_place" ON "public"."destinations" USING "btree" ("user_id", "place_id") WHERE (("archived_at" IS NULL) AND ("place_id" IS NOT NULL));



CREATE INDEX "memories_destination_id_idx" ON "public"."memories" USING "btree" ("destination_id") WHERE ("destination_id" IS NOT NULL);



CREATE INDEX "memories_trip_id_idx" ON "public"."memories" USING "btree" ("trip_id") WHERE ("trip_id" IS NOT NULL);



CREATE INDEX "memory_photos_photo_id_idx" ON "public"."memory_photos" USING "btree" ("photo_id");



CREATE UNIQUE INDEX "photo_links_dest" ON "public"."photo_links" USING "btree" ("photo_id", "destination_id") WHERE ("destination_id" IS NOT NULL);



CREATE INDEX "photo_links_destination_id_idx" ON "public"."photo_links" USING "btree" ("destination_id") WHERE ("destination_id" IS NOT NULL);



CREATE INDEX "photo_links_photo_id_idx" ON "public"."photo_links" USING "btree" ("photo_id");



CREATE UNIQUE INDEX "photo_links_trip" ON "public"."photo_links" USING "btree" ("photo_id", "trip_id") WHERE ("trip_id" IS NOT NULL);



CREATE INDEX "photo_links_trip_id_idx" ON "public"."photo_links" USING "btree" ("trip_id") WHERE ("trip_id" IS NOT NULL);



CREATE UNIQUE INDEX "photo_links_visit" ON "public"."photo_links" USING "btree" ("photo_id", "visit_id") WHERE ("visit_id" IS NOT NULL);



CREATE INDEX "photo_links_visit_id_idx" ON "public"."photo_links" USING "btree" ("visit_id") WHERE ("visit_id" IS NOT NULL);



CREATE INDEX "photos_user_id_sha256_idx" ON "public"."photos" USING "btree" ("user_id", "sha256");



CREATE INDEX "places_alternative_of_idx" ON "public"."places" USING "btree" ("alternative_of") WHERE ("alternative_of" IS NOT NULL);



CREATE INDEX "trip_checklist_items_trip_idx" ON "public"."trip_checklist_items" USING "btree" ("trip_id", "position");



CREATE INDEX "trip_destinations_destination_id_user_id_idx" ON "public"."trip_destinations" USING "btree" ("destination_id", "user_id");



CREATE INDEX "trip_shares_trip_id_user_id_idx" ON "public"."trip_shares" USING "btree" ("trip_id", "user_id");



CREATE INDEX "trips_user_id_idx" ON "public"."trips" USING "btree" ("user_id");



CREATE INDEX "user_list_items_destination_id_user_id_idx" ON "public"."user_list_items" USING "btree" ("destination_id", "user_id");



CREATE INDEX "user_lists_user_id_idx" ON "public"."user_lists" USING "btree" ("user_id");



CREATE INDEX "visits_destination_id_user_id_idx" ON "public"."visits" USING "btree" ("destination_id", "user_id");



CREATE INDEX "visits_trip_id_idx" ON "public"."visits" USING "btree" ("trip_id") WHERE ("trip_id" IS NOT NULL);



CREATE OR REPLACE TRIGGER "site_choices_valid" BEFORE INSERT OR UPDATE ON "public"."site_choices" FOR EACH ROW EXECUTE FUNCTION "public"."check_site_choice"();



ALTER TABLE ONLY "public"."atlas_shares"
    ADD CONSTRAINT "atlas_shares_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."collection_follows"
    ADD CONSTRAINT "collection_follows_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "public"."collections"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."collection_follows"
    ADD CONSTRAINT "collection_follows_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."collection_places"
    ADD CONSTRAINT "collection_places_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "public"."collections"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."collection_places"
    ADD CONSTRAINT "collection_places_place_id_fkey" FOREIGN KEY ("place_id") REFERENCES "public"."places"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."destinations"
    ADD CONSTRAINT "destinations_place_id_fkey" FOREIGN KEY ("place_id") REFERENCES "public"."places"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."destinations"
    ADD CONSTRAINT "destinations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."memories"
    ADD CONSTRAINT "memories_destination_id_user_id_fkey" FOREIGN KEY ("destination_id", "user_id") REFERENCES "public"."destinations"("id", "user_id") ON DELETE SET NULL ("destination_id");



ALTER TABLE ONLY "public"."memories"
    ADD CONSTRAINT "memories_trip_id_user_id_fkey" FOREIGN KEY ("trip_id", "user_id") REFERENCES "public"."trips"("id", "user_id") ON DELETE SET NULL ("trip_id");



ALTER TABLE ONLY "public"."memories"
    ADD CONSTRAINT "memories_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."memory_photos"
    ADD CONSTRAINT "memory_photos_memory_id_user_id_fkey" FOREIGN KEY ("memory_id", "user_id") REFERENCES "public"."memories"("id", "user_id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."memory_photos"
    ADD CONSTRAINT "memory_photos_photo_id_user_id_fkey" FOREIGN KEY ("photo_id", "user_id") REFERENCES "public"."photos"("id", "user_id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."memory_photos"
    ADD CONSTRAINT "memory_photos_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."photo_links"
    ADD CONSTRAINT "photo_links_destination_id_user_id_fkey" FOREIGN KEY ("destination_id", "user_id") REFERENCES "public"."destinations"("id", "user_id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."photo_links"
    ADD CONSTRAINT "photo_links_photo_id_user_id_fkey" FOREIGN KEY ("photo_id", "user_id") REFERENCES "public"."photos"("id", "user_id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."photo_links"
    ADD CONSTRAINT "photo_links_trip_id_user_id_fkey" FOREIGN KEY ("trip_id", "user_id") REFERENCES "public"."trips"("id", "user_id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."photo_links"
    ADD CONSTRAINT "photo_links_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."photo_links"
    ADD CONSTRAINT "photo_links_visit_id_user_id_fkey" FOREIGN KEY ("visit_id", "user_id") REFERENCES "public"."visits"("id", "user_id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."photos"
    ADD CONSTRAINT "photos_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."places"
    ADD CONSTRAINT "places_alternative_of_fkey" FOREIGN KEY ("alternative_of") REFERENCES "public"."places"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."site_choices"
    ADD CONSTRAINT "site_choices_chosen_id_fkey" FOREIGN KEY ("chosen_id") REFERENCES "public"."places"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."site_choices"
    ADD CONSTRAINT "site_choices_place_id_fkey" FOREIGN KEY ("place_id") REFERENCES "public"."places"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."site_choices"
    ADD CONSTRAINT "site_choices_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."trip_checklist_items"
    ADD CONSTRAINT "trip_checklist_items_trip_id_user_id_fkey" FOREIGN KEY ("trip_id", "user_id") REFERENCES "public"."trips"("id", "user_id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."trip_checklist_items"
    ADD CONSTRAINT "trip_checklist_items_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."trip_destinations"
    ADD CONSTRAINT "trip_destinations_destination_id_user_id_fkey" FOREIGN KEY ("destination_id", "user_id") REFERENCES "public"."destinations"("id", "user_id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."trip_destinations"
    ADD CONSTRAINT "trip_destinations_trip_id_user_id_fkey" FOREIGN KEY ("trip_id", "user_id") REFERENCES "public"."trips"("id", "user_id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."trip_destinations"
    ADD CONSTRAINT "trip_destinations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."trip_shares"
    ADD CONSTRAINT "trip_shares_trip_id_user_id_fkey" FOREIGN KEY ("trip_id", "user_id") REFERENCES "public"."trips"("id", "user_id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."trip_shares"
    ADD CONSTRAINT "trip_shares_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."trips"
    ADD CONSTRAINT "trips_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."user_list_items"
    ADD CONSTRAINT "user_list_items_destination_id_user_id_fkey" FOREIGN KEY ("destination_id", "user_id") REFERENCES "public"."destinations"("id", "user_id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."user_list_items"
    ADD CONSTRAINT "user_list_items_list_id_user_id_fkey" FOREIGN KEY ("list_id", "user_id") REFERENCES "public"."user_lists"("id", "user_id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."user_list_items"
    ADD CONSTRAINT "user_list_items_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."user_lists"
    ADD CONSTRAINT "user_lists_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."visits"
    ADD CONSTRAINT "visits_destination_id_user_id_fkey" FOREIGN KEY ("destination_id", "user_id") REFERENCES "public"."destinations"("id", "user_id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."visits"
    ADD CONSTRAINT "visits_trip_id_user_id_fkey" FOREIGN KEY ("trip_id", "user_id") REFERENCES "public"."trips"("id", "user_id") ON DELETE SET NULL ("trip_id");



ALTER TABLE ONLY "public"."visits"
    ADD CONSTRAINT "visits_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."wishlist_entries"
    ADD CONSTRAINT "wishlist_entries_destination_id_user_id_fkey" FOREIGN KEY ("destination_id", "user_id") REFERENCES "public"."destinations"("id", "user_id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."wishlist_entries"
    ADD CONSTRAINT "wishlist_entries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE "public"."atlas_shares" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."collection_follows" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."collection_places" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."collections" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."destinations" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."memories" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."memory_photos" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "owner" ON "public"."atlas_shares" TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "owner" ON "public"."collection_follows" TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "owner" ON "public"."destinations" TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "owner" ON "public"."memories" TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "owner" ON "public"."memory_photos" TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "owner" ON "public"."photo_links" TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "owner" ON "public"."photos" TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "owner" ON "public"."profiles" TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "owner" ON "public"."site_choices" TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "owner" ON "public"."trip_checklist_items" TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "owner" ON "public"."trip_destinations" TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "owner" ON "public"."trip_shares" TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "owner" ON "public"."trips" TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "owner" ON "public"."user_list_items" TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "owner" ON "public"."user_lists" TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "owner" ON "public"."visits" TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "owner" ON "public"."wishlist_entries" TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



ALTER TABLE "public"."photo_links" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."photos" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."places" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "read_all" ON "public"."collection_places" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "read_all" ON "public"."collections" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "read_all" ON "public"."places" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "read_anon" ON "public"."collection_places" FOR SELECT TO "anon" USING (true);



CREATE POLICY "read_anon" ON "public"."collections" FOR SELECT TO "anon" USING (true);



CREATE POLICY "read_anon" ON "public"."places" FOR SELECT TO "anon" USING (true);



ALTER TABLE "public"."site_choices" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."trip_checklist_items" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."trip_destinations" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."trip_shares" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."trips" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."user_list_items" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."user_lists" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."visits" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."wishlist_entries" ENABLE ROW LEVEL SECURITY;




ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres";


GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";






















































































































































REVOKE ALL ON FUNCTION "public"."add_catalog_place"("p_place_id" "uuid", "p_status" "text", "p_visit_date" "date") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."add_catalog_place"("p_place_id" "uuid", "p_status" "text", "p_visit_date" "date") TO "authenticated";
GRANT ALL ON FUNCTION "public"."add_catalog_place"("p_place_id" "uuid", "p_status" "text", "p_visit_date" "date") TO "service_role";



REVOKE ALL ON FUNCTION "public"."add_place"("p_name" "text", "p_region" "text", "p_country_code" "text", "p_lat" double precision, "p_lon" double precision, "p_osm_ref" "text", "p_status" "text", "p_visit_date" "date") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."add_place"("p_name" "text", "p_region" "text", "p_country_code" "text", "p_lat" double precision, "p_lon" double precision, "p_osm_ref" "text", "p_status" "text", "p_visit_date" "date") TO "authenticated";
GRANT ALL ON FUNCTION "public"."add_place"("p_name" "text", "p_region" "text", "p_country_code" "text", "p_lat" double precision, "p_lon" double precision, "p_osm_ref" "text", "p_status" "text", "p_visit_date" "date") TO "service_role";



REVOKE ALL ON FUNCTION "public"."add_trip_catalog_stop"("p_trip_id" "uuid", "p_place_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."add_trip_catalog_stop"("p_trip_id" "uuid", "p_place_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."add_trip_catalog_stop"("p_trip_id" "uuid", "p_place_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."add_trip_place"("p_trip_id" "uuid", "p_name" "text", "p_region" "text", "p_country_code" "text", "p_lat" double precision, "p_lon" double precision, "p_osm_ref" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."add_trip_place"("p_trip_id" "uuid", "p_name" "text", "p_region" "text", "p_country_code" "text", "p_lat" double precision, "p_lon" double precision, "p_osm_ref" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."add_trip_place"("p_trip_id" "uuid", "p_name" "text", "p_region" "text", "p_country_code" "text", "p_lat" double precision, "p_lon" double precision, "p_osm_ref" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."check_site_choice"() TO "anon";
GRANT ALL ON FUNCTION "public"."check_site_choice"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."check_site_choice"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."delete_my_account"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."delete_my_account"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."delete_my_account"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_public_atlas"("p_handle" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_public_atlas"("p_handle" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."get_public_atlas"("p_handle" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_public_atlas"("p_handle" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_shared_atlas"("p_token" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_shared_atlas"("p_token" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."get_shared_atlas"("p_token" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_shared_atlas"("p_token" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_shared_trip"("p_token" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_shared_trip"("p_token" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."get_shared_trip"("p_token" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_shared_trip"("p_token" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."import_place"("p_name" "text", "p_region" "text", "p_country_code" "text", "p_lat" double precision, "p_lon" double precision, "p_status" "text", "p_visit_date" "date", "p_precision" "public"."date_precision") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."import_place"("p_name" "text", "p_region" "text", "p_country_code" "text", "p_lat" double precision, "p_lon" double precision, "p_status" "text", "p_visit_date" "date", "p_precision" "public"."date_precision") TO "authenticated";
GRANT ALL ON FUNCTION "public"."import_place"("p_name" "text", "p_region" "text", "p_country_code" "text", "p_lat" double precision, "p_lon" double precision, "p_status" "text", "p_visit_date" "date", "p_precision" "public"."date_precision") TO "service_role";



REVOKE ALL ON FUNCTION "public"."link_destination_to_place"("p_destination_id" "uuid", "p_place_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."link_destination_to_place"("p_destination_id" "uuid", "p_place_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."link_destination_to_place"("p_destination_id" "uuid", "p_place_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."reorder_trip_stops"("p_trip_id" "uuid", "p_stop_ids" "uuid"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."reorder_trip_stops"("p_trip_id" "uuid", "p_stop_ids" "uuid"[]) TO "authenticated";
GRANT ALL ON FUNCTION "public"."reorder_trip_stops"("p_trip_id" "uuid", "p_stop_ids" "uuid"[]) TO "service_role";



REVOKE ALL ON FUNCTION "public"."shared_atlas_for"("p_user" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."shared_atlas_for"("p_user" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."valid_visit_tags"("t" "text"[]) TO "anon";
GRANT ALL ON FUNCTION "public"."valid_visit_tags"("t" "text"[]) TO "authenticated";
GRANT ALL ON FUNCTION "public"."valid_visit_tags"("t" "text"[]) TO "service_role";


















GRANT ALL ON TABLE "public"."atlas_shares" TO "authenticated";
GRANT ALL ON TABLE "public"."atlas_shares" TO "service_role";



GRANT UPDATE("revoked_at") ON TABLE "public"."atlas_shares" TO "authenticated";



GRANT UPDATE("handle") ON TABLE "public"."atlas_shares" TO "authenticated";



GRANT ALL ON TABLE "public"."collection_follows" TO "authenticated";
GRANT ALL ON TABLE "public"."collection_follows" TO "service_role";



GRANT ALL ON TABLE "public"."collection_places" TO "authenticated";
GRANT ALL ON TABLE "public"."collection_places" TO "service_role";
GRANT SELECT ON TABLE "public"."collection_places" TO "anon";



GRANT ALL ON TABLE "public"."collections" TO "authenticated";
GRANT ALL ON TABLE "public"."collections" TO "service_role";
GRANT SELECT ON TABLE "public"."collections" TO "anon";



GRANT ALL ON TABLE "public"."destinations" TO "authenticated";
GRANT ALL ON TABLE "public"."destinations" TO "service_role";



GRANT ALL ON TABLE "public"."trip_destinations" TO "authenticated";
GRANT ALL ON TABLE "public"."trip_destinations" TO "service_role";



GRANT ALL ON TABLE "public"."trips" TO "authenticated";
GRANT ALL ON TABLE "public"."trips" TO "service_role";



GRANT ALL ON TABLE "public"."visits" TO "authenticated";
GRANT ALL ON TABLE "public"."visits" TO "service_role";



GRANT ALL ON TABLE "public"."wishlist_entries" TO "authenticated";
GRANT ALL ON TABLE "public"."wishlist_entries" TO "service_role";



GRANT ALL ON TABLE "public"."destination_status" TO "authenticated";
GRANT ALL ON TABLE "public"."destination_status" TO "service_role";



GRANT ALL ON TABLE "public"."memories" TO "authenticated";
GRANT ALL ON TABLE "public"."memories" TO "service_role";



GRANT ALL ON TABLE "public"."memory_photos" TO "authenticated";
GRANT ALL ON TABLE "public"."memory_photos" TO "service_role";



GRANT ALL ON TABLE "public"."photo_links" TO "authenticated";
GRANT ALL ON TABLE "public"."photo_links" TO "service_role";



GRANT ALL ON TABLE "public"."photos" TO "authenticated";
GRANT ALL ON TABLE "public"."photos" TO "service_role";



GRANT ALL ON TABLE "public"."places" TO "authenticated";
GRANT ALL ON TABLE "public"."places" TO "service_role";
GRANT SELECT ON TABLE "public"."places" TO "anon";



GRANT ALL ON TABLE "public"."profiles" TO "authenticated";
GRANT ALL ON TABLE "public"."profiles" TO "service_role";



GRANT ALL ON TABLE "public"."site_choices" TO "authenticated";
GRANT ALL ON TABLE "public"."site_choices" TO "service_role";



GRANT ALL ON TABLE "public"."trip_checklist_items" TO "authenticated";
GRANT ALL ON TABLE "public"."trip_checklist_items" TO "service_role";



GRANT ALL ON TABLE "public"."trip_shares" TO "authenticated";
GRANT ALL ON TABLE "public"."trip_shares" TO "service_role";



GRANT UPDATE("revoked_at") ON TABLE "public"."trip_shares" TO "authenticated";



GRANT ALL ON TABLE "public"."user_list_items" TO "authenticated";
GRANT ALL ON TABLE "public"."user_list_items" TO "service_role";



GRANT ALL ON TABLE "public"."user_lists" TO "authenticated";
GRANT ALL ON TABLE "public"."user_lists" TO "service_role";









ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";
































-- ── Storage: private photos bucket, first path segment must be the caller ─
-- pg_dump keeps the policy but not the bucket row (data), and writes the policy unguarded; this block replaces it,
-- guarded so PGlite (no storage schema) skips it, and idempotent because production already has both.
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public) values ('photos', 'photos', false) on conflict (id) do nothing;
    if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'photos_owner') then
      execute $p$create policy photos_owner on storage.objects for all to authenticated
        using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
        with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text)$p$;
    end if;
  end if;
end $$;
