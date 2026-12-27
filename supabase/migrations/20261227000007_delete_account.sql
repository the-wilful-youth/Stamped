-- "Delete my account": removes the caller's login. Every user table references auth.users
-- on delete cascade, so all their rows go with it. Photo files are removed by the client first
-- (Storage objects can't be deleted from SQL).
-- security definer: auth.users isn't writable by the authenticated role. It only ever touches auth.uid().
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on function public.delete_my_account from anon, public;
grant execute on function public.delete_my_account to authenticated;
