-- A photo links to a given trip or visit at most once (destinations already had this, photo_links_dest).
-- Stops a double click or a race from creating duplicate links.
create unique index photo_links_trip on public.photo_links (photo_id, trip_id) where trip_id is not null;
create unique index photo_links_visit on public.photo_links (photo_id, visit_id) where visit_id is not null;
