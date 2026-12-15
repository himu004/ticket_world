import { pool } from "../../config/db";
import AppError from "../../utils/AppError";
import {
  ICreateEventPayload,
  IEvent,
  IUpdateEventPayload,
} from "./event.interface";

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


const findOwnEvent = async (id: number, userId: number) => {
  const result = await pool.query<IEvent>(
    "SELECT * FROM events WHERE id = $1",
    [id],
  );
  const event = result.rows[0];

  if (!event) {
    throw new AppError(404, "Event not found");
  }
  if (event.organizer_id !== userId) {
    throw new AppError(
      403,
      "Forbidden: you are not the organizer of this event",
    );
  }

  return event;
};


const countSoldTickets = async (eventId: number) => {
 
  const result = await pool.query(
    `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
     FROM bookings
     WHERE event_id = $1 AND status = 'confirmed'`,
    [eventId],
  );
  return Number(result.rows[0].sold);
};

const updateEvent = async (
  id: number,
  userId: number,
  payload: IUpdateEventPayload,
) => {
  await findOwnEvent(id, userId);

  const setParts: string[] = [];
  const values: unknown[] = [];

  const fields: (keyof IUpdateEventPayload)[] = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price",
  ];

  for (const field of fields) {
    if (payload[field] !== undefined) {
      values.push(payload[field]);
      setParts.push(`${field} = $${values.length}`);
    }
  }

  if (payload.total_seats !== undefined) {
    const sold = await countSoldTickets(id);
    const newAvailableSeats = payload.total_seats - sold;

    if (newAvailableSeats < 0) {
      throw new AppError(
        400,
        `total_seats cannot be lower than tickets already sold (${sold})`,
      );
    }

    values.push(newAvailableSeats);
    setParts.push(`available_seats = $${values.length}`);
  }

  setParts.push("updated_at = NOW()");

  values.push(id);

  const result = await pool.query<IEvent>(
    `UPDATE events SET ${setParts.join(", ")} WHERE id = $${values.length} RETURNING *`,
    values,
  );

  return result.rows[0];
};

const deleteEvent = async (id: number, userId: number) => {
  await findOwnEvent(id, userId);

  const result = await pool.query(
    `SELECT COUNT(*) AS total
     FROM bookings
     WHERE event_id = $1 AND status = 'confirmed'`,
    [id],
  );
  if (Number(result.rows[0].total) > 0) {
    throw new AppError(
      400,
      "Cannot delete an event that has confirmed bookings",
    );
  }

  await pool.query("DELETE FROM events WHERE id = $1", [id]);

  return null;
};

export const eventService = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
