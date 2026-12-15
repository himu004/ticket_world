import { pool } from "../../config/db";
import AppError from "../../utils/AppError";
import { IEvent } from "../events/event.interface";
import { IBooking, ICreateBookingPayload } from "./booking.interface";

const createBooking = async (
  payload: ICreateBookingPayload,
  userId: number,
) => {
  const { event_id, tickets_booked } = payload;

  const eventResult = await pool.query<IEvent>(
    "SELECT * FROM events WHERE id = $1",
    [event_id],
  );
  const event = eventResult.rows[0];
  if (!event) {
    throw new AppError(404, "Event not found");
  }

  if (event.organizer_id === userId) {
    throw new AppError(
      403,
      "Organizers cannot book tickets for their own events",
    );
  }

  if (new Date(event.date).getTime() < Date.now()) {
    throw new AppError(
      400,
      "Cannot book tickets for an event that has already passed",
    );
  }

  if (event.available_seats < tickets_booked) {
    throw new AppError(400, "Insufficient available seats for this event");
  }

  const totalPrice = (Number(event.price) * tickets_booked).toFixed(2);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const seatResult = await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1, updated_at = NOW()
       WHERE id = $2 AND available_seats >= $1
       RETURNING id`,
      [tickets_booked, event_id],
    );
    if (seatResult.rows.length === 0) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    const bookingResult = await client.query<IBooking>(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING *`,
      [event_id, userId, tickets_booked, totalPrice],
    );

    await client.query("COMMIT");
    return bookingResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const bookingService = {
  createBooking,
};
