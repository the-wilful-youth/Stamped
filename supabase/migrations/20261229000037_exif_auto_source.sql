-- Photos linked automatically from GPS at upload were recorded as 'exif_confirmed', which claims the user confirmed them.
-- New uploads use 'exif_auto'. Old rows stay as they are: confirmed and auto links can't be told apart after the fact.
alter type public.association_source add value if not exists 'exif_auto';
