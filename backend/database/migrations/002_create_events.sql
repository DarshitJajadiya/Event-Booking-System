-- 002: events that users can book tickets for.

CREATE TABLE events (
  id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_code      VARCHAR(32)   NOT NULL,
  name            VARCHAR(150)  NOT NULL,
  venue           VARCHAR(150)  NOT NULL,
  category        VARCHAR(20)   NOT NULL
                  CONSTRAINT events_category_check
                  CHECK (category IN ('concert', 'conference', 'sports', 'theatre', 'comedy', 'workshop', 'other')),
  starts_at       TIMESTAMPTZ   NOT NULL,
  ticket_price    NUMERIC(10, 2) NOT NULL
                  CONSTRAINT events_ticket_price_check CHECK (ticket_price >= 0),
  -- Seats still available to book: decreases on booking, increases on
  -- cancellation or when an admin adds seats. Never negative.
  seats_available INTEGER       NOT NULL
                  CONSTRAINT events_seats_available_check CHECK (seats_available >= 0),
  created_by      INTEGER       REFERENCES users (id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- Business rule: no two events may share an event code (case-insensitive).
CREATE UNIQUE INDEX events_event_code_unique ON events (LOWER(event_code));

-- Listing upcoming events and date-range search filter on starts_at.
CREATE INDEX events_starts_at_idx ON events (starts_at);
CREATE INDEX events_category_idx ON events (category);

CREATE TRIGGER events_set_updated_at
  BEFORE UPDATE ON events
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
