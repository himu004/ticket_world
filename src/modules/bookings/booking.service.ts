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

const getMyBookings = async (userId: number) => {

  const result = await pool.query(
    `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
            e.id AS event_id, e.title AS event_title,
            e.date AS event_date, e.location AS event_location
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC, b.id DESC`,
    [userId],
  );

  
  const bookings = [];
  for (const row of result.rows) {
    bookings.push({
      id: row.id,
      event: {
        id: row.event_id,
        title: row.event_title,
        date: row.event_date,
        location: row.event_location,
      },
      tickets_booked: row.tickets_booked,
      total_price: row.total_price,
      status: row.status,
      created_at: row.created_at,
    });
  }

  return bookings;
};

const cancelBooking = async (bookingId: number, userId: number) => {
  
  const bookingResult = await pool.query<IBooking>(
    "SELECT * FROM bookings WHERE id = $1",
    [bookingId],
  );
  const booking = bookingResult.rows[0];
  if (!booking) {
    throw new AppError(404, "Booking not found");
  }
  if (booking.attendee_id !== userId) {
    throw new AppError(403, "Forbidden: this booking belongs to another user");
  }

  if (booking.status === "cancelled") {
    throw new AppError(409, "Booking is already cancelled");
  }

  const eventResult = await pool.query<IEvent>(
    "SELECT date FROM events WHERE id = $1",
    [booking.event_id],
  );
  const event = eventResult.rows[0];
  if (event && new Date(event.date).getTime() < Date.now()) {
    throw new AppError(
      400,
      "Cannot cancel a booking after the event has started",
    );
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const updated = await client.query<IBooking>(
      `UPDATE bookings
       SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1 AND status = 'confirmed'
       RETURNING *`,
      [bookingId],
    );
    const cancelledBooking = updated.rows[0];
    if (!cancelledBooking) {
      throw new AppError(409, "Booking is already cancelled");
    }


    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1, updated_at = NOW()
       WHERE id = $2`,
      [cancelledBooking.tickets_booked, cancelledBooking.event_id],
    );

    await client.query("COMMIT");
    return cancelledBooking;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const bookingService = {
  createBooking,
  getMyBookings,
  cancelBooking,
};
