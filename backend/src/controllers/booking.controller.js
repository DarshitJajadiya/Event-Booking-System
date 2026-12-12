/**
 * HTTP layer for bookings: reads the request, calls the service, shapes the response.
 */
const bookingService = require('../services/booking.service');

async function book(req, res) {
  const booking = await bookingService.bookTickets(req.params.id, req.user.id, req.body);
  res.status(201).json({ booking });
}

async function listMine(req, res) {
  const bookings = await bookingService.listUserBookings(req.user.id);
  res.json({ bookings });
}

async function cancel(req, res) {
  const booking = await bookingService.cancelBooking(req.params.id, req.user.id);
  res.json({ booking });
}

module.exports = { book, listMine, cancel };
