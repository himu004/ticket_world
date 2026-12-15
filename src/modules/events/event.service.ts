import { pool } from "../../config/db";
import { ICreateEventPayload, IEvent } from "./event.interface";

const createEvent = async (
  payload: ICreateEventPayload,
  organizerId: number,
) => {
  const { title, description, category, date, location, total_seats, price } =
    payload;

  const result = await pool.query<IEvent>(
    `INSERT INTO events
       (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING *`,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
      organizerId,
    ],
  );

  return result.rows[0];
};

const getAllEvents = async (search?: string) => {
  let sql = `SELECT * FROM events ORDER BY created_at DESC, id DESC`;
  let params: string[] = [];

  if (search) {
    sql = `SELECT * FROM events
           WHERE title ILIKE $1 OR description ILIKE $1
           ORDER BY created_at DESC, id DESC`;
    params = [`%${search}%`];
  }

  const result = await pool.query<IEvent>(sql, params);
  return result.rows;
};


export const eventService = {
  createEvent,
  getAllEvents
};
