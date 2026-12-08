-- Logos from each university's own site (UNILUS: a Google image thumbnail, which can change).
-- Only fills blank logos, so uploads made in Admin > Universities are kept.
update public.universities u set logo = v.logo
from (values
  ('cbu','https://www.cbu.ac.zm/images/cbu.webp'),
  ('unilus','https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR6hoak0oL9VYRey17B3FMitsrcG1LZBPySEucJzfSAqA&s=10'),
  ('cavendish','https://www.cavendishza.org/wp-content/themes/CUU_wp_2024-child/img/logo.png'),
  ('zcas','https://zcasu.edu.zm/images/zcasu/logo-shield-transparent.png'),
  ('lamu','https://lamu.edu.zm/assets/img/apexlogo.jpeg'),
  ('texila','https://tau.edu.zm/wp-content/uploads/2017/07/zm-logo-1.png'),
  ('zaou','https://zaou.ac.zm/apple-touch-icon.png')
) as v(id, logo)
where u.id = v.id and u.logo = '';
