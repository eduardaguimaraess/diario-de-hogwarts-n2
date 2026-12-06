USE diario_hogwarts;

INSERT IGNORE INTO houses (name, points)
VALUES
  ('Grifinória', 180),
  ('Sonserina', 165),
  ('Corvinal', 150),
  ('Lufa-Lufa', 140);

INSERT IGNORE INTO schedule
  (id, subject, professor, classroom, `time`, dayOfWeek)
VALUES
  ('1', 'Defesa Contra as Artes das Trevas', 'Prof. Severo Snape', 'SLA-101 (Masmorra 3)', '08:00 - 09:40', 'Segunda-feira'),
  ('2', 'Poções Avançadas', 'Prof. Horace Slughorn', 'Masp-02 (Masmorra Principal)', '10:00 - 11:40', 'Segunda-feira'),
  ('3', 'Adivinhação', 'Profa. Sybill Trelawney', 'Torre Norte - Sala 102', '14:00 - 15:40', 'Segunda-feira'),
  ('4', 'Transfiguração', 'Profa. Minerva McGonagall', 'Torre Ocidental - Sala 1B', '08:00 - 09:40', 'Terça-feira'),
  ('5', 'História da Magia', 'Prof. Cuthbert Binns', 'Aula 4F (Primeiro Andar)', '10:00 - 11:40', 'Terça-feira'),
  ('6', 'Trato das Criaturas Mágicas', 'Rubeus Hagrid', 'Arredores da Floresta Proibida', '13:30 - 15:10', 'Terça-feira'),
  ('7', 'Herbologia', 'Profa. Pomona Sprout', 'Estufa 3', '08:00 - 09:40', 'Quarta-feira'),
  ('8', 'Feitiços', 'Prof. Filius Flitwick', 'Aula 2E (Segundo Andar)', '10:00 - 11:40', 'Quarta-feira'),
  ('9', 'Astronomia', 'Profa. Aurora Sinistra', 'Torre de Astronomia', '20:00 - 21:40', 'Quarta-feira'),
  ('10', 'Estudo dos Trouxas', 'Profa. Charity Burbage', 'Aula 1C (Térreo)', '08:00 - 09:40', 'Quinta-feira'),
  ('11', 'Runas Antigas', 'Profa. Bathsheda Babbling', 'Torre Leste - Sala 6A', '10:00 - 11:40', 'Quinta-feira'),
  ('12', 'Voo e Táticas de Quadribol', 'Profa. Rolanda Hooch', 'Campo de Quadribol', '14:00 - 15:40', 'Sexta-feira');

INSERT IGNORE INTO spells
  (id, name, category, effect)
VALUES
  (1, 'Lumifors', 'Encantamento', 'Emite uma luz suave e cintilante na ponta da varinha por alguns minutos.'),
  (2, 'Protego Maxima', 'Defesa', 'Cria um escudo mágico expansivo que protege contra feitiços de grande porte.');

INSERT IGNORE INTO potions
  (id, name, difficulty, effect, ingredients)
VALUES
  (1, 'Elixir da Paz', 'Avançado', 'Acalma a ansiedade e abranda a agitação mental do bruxo.', 'Pó de pedra da lua, xarope de heléboro e espinha de porco-espinho.'),
  (2, 'Essência de Torta de Abóbora', 'Iniciante', 'Restaura a energia mágica e produz sensação imediata de aconchego.', 'Sementes de abóbora mágica, canela de Ceilão e soro de leite.');
  
SELECT COUNT(*) AS total_aulas FROM diario_hogwarts.schedule;
SELECT COUNT(*) AS total_feiticos FROM diario_hogwarts.spells;
SELECT COUNT(*) AS total_pocoes FROM diario_hogwarts.potions;