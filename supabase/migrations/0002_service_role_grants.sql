-- "Grant API access to new tables automatically" staat uit (bewust): ook de
-- server-rol (alleen gebruikt in sync/AI/seed) krijgt expliciet rechten.
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
