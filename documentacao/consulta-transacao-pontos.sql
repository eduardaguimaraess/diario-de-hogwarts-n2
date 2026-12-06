-- Consulta evidencial da transação de pontos das casas.
-- Exibe os pontos atuais, os eventos registrados e o professor
-- responsável por cada alteração.

USE diario_hogwarts;

SELECT
  h.name AS casa,
  h.points AS pontos_atuais,
  e.points_delta AS pontos_do_evento,
  e.reason AS motivo,
  e.created_at AS data_evento,
  u.name AS concedido_por
FROM house_point_events e
JOIN houses h ON h.id = e.house_id
JOIN users u ON u.id = e.awarded_by
ORDER BY e.created_at DESC
LIMIT 10;