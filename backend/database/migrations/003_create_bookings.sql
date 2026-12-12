-- 003: ticket bookings made by users for events.

CREATE TABLE bookings (
  id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id      INTEGER        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  -- Deleting an event removes its bookings along with it.
  event_id     INTEGER        NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  tickets      INTEGER        NOT NULL
               CONSTRAINT bookings_tickets_check CHECK (tickets >= 1),
  -- Ticket price at the time of booking multiplied by tickets; stored so later
  -- price changes do not alter what the user paid.
  total_price  NUMERIC(12, 2) NOT NULL
               CONSTRAINT bookings_total_price_check CHECK (total_price >= 0),
  status       VARCHAR(10)    NOT NULL DEFAULT 'confirmed'
               CONSTRAINT bookings_status_check CHECK (status IN ('confirmed', 'cancelled')),
  booked_at    TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  cancelled_at TIMESTAMPTZ,
  -- cancelled_at is set exactly when the booking is cancelled.
  CONSTRAINT bookings_cancelled_at_check
    CHECK ((status = 'cancelled') = (cancelled_at IS NOT NULL))
);

-- "My bookings" looks bookings up by user.
CREATE INDEX bookings_user_id_idx ON bookings (user_id);
CREATE INDEX bookings_event_id_idx ON bookings (event_id);
