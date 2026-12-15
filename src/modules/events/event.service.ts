import { pool } from "../../config/db";
import AppError from "../../utils/AppError";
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


const getEventById = async (id: number) => {
  const result = await pool.query(
    `SELECT e.*,
            u.name AS organizer_name,
            u.email AS organizer_email
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id],
  );
  const row = result.rows[0];

  if (!row) {
    throw new AppError(404, "Event not found");
  }

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    organizer: {
      id: row.organizer_id,
      name: row.organizer_name,
      email: row.organizer_email,
    },
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
};


export const eventService = {
  createEvent,
  getAllEvents,
  getEventById
};
