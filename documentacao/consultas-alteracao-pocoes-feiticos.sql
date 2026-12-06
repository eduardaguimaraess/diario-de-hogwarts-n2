SELECT
  s.id,
  s.name AS feitico,
  s.created_by AS usuario_id,
  u.name AS cadastrado_por
FROM spells s
LEFT JOIN users u ON u.id = s.created_by
ORDER BY s.id DESC
LIMIT 10;

SELECT
  p.id,
  p.name AS pocao,
  p.created_by AS usuario_id,
  u.name AS cadastrado_por
FROM potions p
LEFT JOIN users u ON u.id = p.created_by
ORDER BY p.id DESC
LIMIT 10;