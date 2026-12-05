import type { FastifyInstance } from 'fastify';
import type { RowDataPacket } from 'mysql2';
import { database } from '../database/connection.js';
import { requireAuthentication, requireTeacher } from '../modules/auth/authGuards.js';

interface HouseRow extends RowDataPacket {
  id: number;
  name: string;
  points: number;
}

export async function housePointsRoutes(server: FastifyInstance) {
  server.get(
    '/houses/points',
    { preHandler: requireAuthentication },
    async (_request, reply) => {
      const [rows] = await database.query<HouseRow[]>(
        `SELECT id, name, points
         FROM houses
         ORDER BY points DESC, name`
      );

      return reply.status(200).send(
        rows.map((house) => ({
          id: String(house.id),
          name: house.name,
          points: house.points
        }))
      );
    }
  );

  server.post(
    '/houses/points',
    { preHandler: requireTeacher },
    async (request, reply) => {
      const body = request.body as Record<string, unknown>;
      const houseName =
        typeof body.houseName === 'string' ? body.houseName.trim() : '';
      const pointsDelta = body.pointsDelta;
      const reason =
        typeof body.reason === 'string' && body.reason.trim()
          ? body.reason.trim()
          : null;

      if (
        !houseName ||
        typeof pointsDelta !== 'number' ||
        !Number.isInteger(pointsDelta) ||
        pointsDelta === 0
      ) {
        return reply.status(400).send({
          error: 'Informe a casa e uma alteração de pontos diferente de zero.'
        });
      }

      if (reason && reason.length > 255) {
        return reply.status(400).send({
          error: 'O motivo pode ter no máximo 255 caracteres.'
        });
      }

      const user = request.session.get('user');

      if (!user) {
        return reply.status(401).send({ error: 'Sessão não autenticada.' });
      }

      const connection = await database.getConnection();
      let transactionStarted = false;

      try {
        await connection.beginTransaction();
        transactionStarted = true;

        const [rows] = await connection.execute<HouseRow[]>(
          `SELECT id, name, points
           FROM houses
           WHERE name = ?
           FOR UPDATE`,
          [houseName]
        );

        const house = rows[0];

        if (!house) {
          await connection.rollback();
          transactionStarted = false;

          return reply.status(404).send({
            error: 'Casa não encontrada.'
          });
        }

        const updatedPoints = house.points + pointsDelta;

        if (updatedPoints < 0) {
          await connection.rollback();
          transactionStarted = false;

          return reply.status(400).send({
            error: 'A pontuação da casa não pode ficar negativa.'
          });
        }

        await connection.execute(
          `UPDATE houses
           SET points = ?
           WHERE id = ?`,
          [updatedPoints, house.id]
        );

        await connection.execute(
          `INSERT INTO house_point_events
             (house_id, awarded_by, points_delta, reason)
           VALUES (?, ?, ?, ?)`,
          [house.id, user.id, pointsDelta, reason]
        );

        await connection.commit();
        transactionStarted = false;

        return reply.status(200).send({
          houseName: house.name,
          points: updatedPoints,
          pointsDelta,
          reason
        });
      } catch (error) {
        if (transactionStarted) {
          await connection.rollback();
        }

        throw error;
      } finally {
        connection.release();
      }
    }
  );
}