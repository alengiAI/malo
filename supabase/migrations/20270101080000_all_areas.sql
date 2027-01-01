-- Every numbered area of Lilongwe. Area 19 is already there as City Centre.
insert into public.areas (id, name)
select 'area-' || number, 'Area ' || number
from generate_series(1, 58) as number
where number <> 19
on conflict do nothing;
