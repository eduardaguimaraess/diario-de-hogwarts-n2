# Diário de Hogwarts

Aplicação web acadêmica para a comunidade de Hogwarts, desenvolvida originalmente em Programação para Sistemas Web e ampliada para a atividade N2 de Modelo Relacional de Banco de Dados.

## Tecnologias

- **Frontend:** React, TypeScript e Vite.
- **Backend:** Node.js, TypeScript e Fastify.
- **Banco relacional:** MySQL, usado para contas, grade, feitiços, poções, favoritos e pontuação das casas.
- **Banco NoSQL:** MongoDB, usado para o histórico de alterações da grade.

O MySQL mantém os dados estruturados e seus relacionamentos, com chaves estrangeiras e transações. O MongoDB armazena documentos de histórico com uma cópia dos dados da aula em cada operação, preservando o estado registrado naquele momento.

## Funcionalidades

- Login por sessão e controle de acesso por perfil de aluno ou professor.
- Cadastro de alunos e professores, com senha armazenada usando hash Argon2.
- Consulta da grade, com paginação e busca.
- Cadastro, edição e exclusão de aulas por professores; validação de conflito de professor ou sala no mesmo dia e horário.
- Histórico de criação, edição e exclusão de aulas no MongoDB.
- Cadastro de feitiços e poções no MySQL; cada cadastro feito na aplicação registra o usuário responsável em `created_by`.
- Favoritos de feitiços locais ou de uma API externa.
- Consulta e alteração dos pontos das casas por professores. Cada alteração atualiza a pontuação e registra um evento na mesma transação MySQL.

## Modelo de dados SQL

O arquivo `diario-de-hogwarts-backend/src/database/schema.sql` cria o banco `diario_hogwarts` e sete tabelas:

| Tabela | Responsabilidade e relações |
| --- | --- |
| `houses` | Casas e pontuação atual. Relaciona-se com usuários e eventos de pontuação. |
| `users` | Contas, perfil e casa do usuário. O e-mail é único. |
| `schedule` | Aulas; `teacher_id` pode relacionar a aula a um professor cadastrado. |
| `spells` | Feitiços cadastrados; `created_by` referencia quem os cadastrou. |
| `potions` | Poções cadastradas; `created_by` referencia quem as cadastrou. |
| `spell_favorites` | Favoritos associados a um usuário e a um feitiço local ou externo. |
| `house_point_events` | Histórico de pontos, com referências à casa e ao professor responsável. |

Os vínculos de autoria em `spells` e `potions` aceitam `NULL` para os registros iniciais do seed. Se uma conta for removida, `ON DELETE SET NULL` preserva o feitiço ou a poção. Para favoritos, a remoção do usuário remove os favoritos associados. As demais regras de integridade estão definidas nas chaves estrangeiras do schema.

O `schema.sql` descreve a estrutura completa para uma instalação nova. O `seed.sql` insere as quatro casas e dados de demonstração da grade, dos feitiços e das poções. Contas não são inseridas pelo seed: a primeira conta de professor deve ser criada pelo script interativo, que gera o hash da senha.

## Modelo NoSQL

O backend usa o banco configurado por `MONGODB_DB_NAME` e a coleção `schedule_history`. Cada documento guarda:

- `scheduleId`: identificador da aula;
- `action`: `created`, `updated` ou `deleted`;
- `snapshot`: cópia dos dados da aula no momento da operação;
- `occurredAt`: data e hora do registro.

O histórico é gravado e consultado pelo backend. A rota de leitura retorna os 50 registros mais recentes e exige perfil de professor.

## Transação de pontos das casas

Ao alterar a pontuação, o backend inicia uma transação MySQL, bloqueia a linha da casa, atualiza `houses.points` e insere o registro em `house_point_events`. Se alguma etapa falhar ou a pontuação ficar negativa, executa `ROLLBACK`; se tudo der certo, executa `COMMIT`. Não há transação distribuída entre MySQL e MongoDB.

## Consultas e índices

O schema inclui índices para chaves estrangeiras e consultas do domínio, incluindo `idx_users_role_name (role, name)`, usado pela consulta que filtra professores e os ordena pelo nome. A análise das consultas e seus planos está em `documentacao/consultas-explain.sql`; as capturas antes e depois estão na mesma pasta.

A busca paginada da grade usa `schedule` e `users`. No conjunto pequeno de demonstração, o plano pode percorrer as linhas e usar ordenação temporária; esse resultado é registrado e interpretado nas evidências, sem afirmar que a consulta seja lenta nesse volume.

## Requisitos

- Node.js e npm.
- MySQL 8 ou compatível, em execução.
- MongoDB Atlas ou uma instância MongoDB local.

## Configuração local

1. Abra a pasta `diario-de-hogwarts-n2`.
2. No MySQL Workbench, execute `diario-de-hogwarts-backend/src/database/schema.sql` e depois `diario-de-hogwarts-backend/src/database/seed.sql`.
3. Copie `diario-de-hogwarts-backend/.env.example` para `diario-de-hogwarts-backend/.env`.
4. Configure no `.env` as credenciais do MySQL, a URI MongoDB e uma chave de sessão. Não inclua o `.env` real na entrega.

Gere uma chave hexadecimal de sessão com 64 caracteres no terminal:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Use a saída como valor de `SESSION_KEY`. Na URI do MongoDB, configure usuário, senha e endereço do cluster. Caracteres especiais da senha devem ser codificados para URL.

## Criar a primeira conta de professor

No terminal, dentro de `diario-de-hogwarts-backend`, execute:

```bash
npx tsx src/scripts/createUser.ts
```

O script solicita nome, e-mail, perfil, casa e senha. Depois, um professor pode cadastrar outras contas pela interface. As casas aceitas são Grifinória, Sonserina, Corvinal e Lufa-Lufa.

## Executar localmente

Abra dois terminais na pasta `diario-de-hogwarts-n2`.

No primeiro, inicie o backend:

```bash
cd diario-de-hogwarts-backend
npm install
npm run dev
```

No segundo, inicie o frontend:

```bash
npm install
npm run dev
```

O backend fica disponível em `http://localhost:3333` e o frontend em `http://localhost:5173`.

O backend verifica a chave de sessão e tenta conectar ao MySQL e ao MongoDB antes de iniciar. Se a configuração estiver inválida ou um dos bancos estiver indisponível na inicialização, o servidor registra o erro e encerra.

Nas operações da grade, a alteração SQL é concluída antes da gravação do histórico MongoDB. Se o MongoDB falhar depois da gravação SQL, não há transação distribuída para desfazer a mudança SQL; a requisição pode falhar e o histórico daquela alteração pode não ser registrado. A leitura do histórico também depende do MongoDB estar disponível.

## Endpoints principais

| Método e rota | Uso e acesso |
| --- | --- |
| `GET /health` | Verifica se o servidor está ativo. |
| `POST /auth/login` | Inicia sessão. |
| `GET /auth/me` | Retorna o usuário da sessão. |
| `POST /auth/logout` | Encerra a sessão. |
| `POST /auth/users` | Cadastra usuário; somente professores. |
| `GET /schedule` | Lista aulas; exige autenticação. |
| `GET /schedule/paginated` | Busca paginada; exige autenticação. |
| `GET /schedule/teachers` | Lista professores para a grade; somente professores. |
| `POST /schedule` | Cadastra aula; somente professores. |
| `PUT /schedule/:id` | Atualiza aula; somente professores. |
| `DELETE /schedule/:id` | Exclui aula; somente professores. |
| `GET /schedule/history` | Lê histórico MongoDB; somente professores. |
| `GET /spells` e `POST /spells` | Consulta e cadastra feitiços; exige autenticação. |
| `GET /potions` e `POST /potions` | Consulta e cadastra poções; exige autenticação. |
| `GET /spells/favorites` | Lista favoritos do usuário autenticado. |
| `POST /spells/favorites` | Adiciona favorito local ou externo. |
| `DELETE /spells/favorites/:id` | Remove favorito do próprio usuário. |
| `GET /houses/points` | Consulta pontuação das casas; exige autenticação. |
| `POST /houses/points` | Altera pontuação e registra evento; somente professores. |

Conflitos de professor ou sala no mesmo dia e horário retornam HTTP `409`. O vínculo de uma aula a um professor inválido retorna HTTP `400`.

## Evidências e documentação

- `evidencias/`: capturas dos fluxos da aplicação, persistência, histórico MongoDB, busca e conflitos.
- `documentacao/modelo-relacional.png`: diagrama EER atualizado.
- `documentacao/consultas-explain.sql`: consultas analisadas e comando de melhoria documentado.
- `documentacao/consulta-transacao-pontos.sql`: consulta de conferência dos eventos de pontuação.
- `documentacao/consultas-alteracao-pocoes-feiticos.sql`: consultas de conferência da autoria.
- `output/pdf/relatorio-tecnico-n2-diario-de-hogwarts.pdf`: relatório técnico da atividade N2.
- As capturas dos planos `EXPLAIN` e dos resultados de autoria/transação ficam em `documentacao/`.

## Estrutura principal

```text
src/
├── components/       # Componentes React reutilizáveis
├── contexts/         # Estado da sessão autenticada
├── pages/            # Páginas da aplicação
└── services/         # Comunicação com o backend

diario-de-hogwarts-backend/src/
├── database/         # Conexões, schema, seed e migrações
├── modules/
│   ├── auth/          # Autenticação e autorização
│   ├── schedule/      # Grade, conflitos e consultas paginadas
│   └── scheduleHistory/ # Histórico armazenado no MongoDB
└── routes/           # Rotas de feitiços, poções, favoritos e casas
```
